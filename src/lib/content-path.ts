import { api } from "@/api";
import { TAGS } from "@/api/constants/tags";
import type { TopicResponse } from "@/api/types/topics.type";
import {
	type ContentFetchers,
	resolvePathWith,
} from "@/app/(public)/_lib/resolve-path";
import { getAllTopics, postPath } from "@/lib/content-index";

// Перевірка «чи існує публічний URL» для проксі. Правила беремо з
// `resolvePathWith` — саме їх застосовує рендер, тож проксі не може
// розійтися зі сторінкою і 404-ити те, що вона показує.

// Перші сегменти, які не є темами: власні роути, статика з public/.
const RESERVED_SEGMENTS = new Set([
	"search",
	"privacy-policy",
	"auth",
	"admin",
	"images",
	"logo",
	"social",
	"favicon",
	"js",
	"_next",
	"_not-found",
]);

// Проксі не має ні Data Cache, ні "use cache" (обидва — частина
// рендер-пайплайна), тож без власного кешу кожен перегляд статті додавав
// би 2-4 запити в бекенд. Негативні відповіді живуть менше: щойно
// опублікований пост не має 404-итись довго.
const POSITIVE_TTL_MS = 60_000;
const NEGATIVE_TTL_MS = 15_000;
const MAX_ENTRIES = 500;

export type ContentLookup =
	| { status: "ok" }
	| { status: "missing" }
	| { status: "moved"; pathname: string };

const resultCache = new Map<
	string,
	{ result: ContentLookup; expiresAt: number }
>();

let topicIndex: {
	bySlug: Map<string, TopicResponse>;
	expiresAt: number;
} | null = null;

async function getTopicIndex() {
	if (!topicIndex || topicIndex.expiresAt <= Date.now()) {
		const topics = await getAllTopics();
		topicIndex = {
			bySlug: new Map(topics.map((topic) => [topic.slug, topic])),
			expiresAt: Date.now() + POSITIVE_TTL_MS,
		};
	}
	return topicIndex.bySlug;
}

const fetchers: ContentFetchers = {
	getTopicBySlug: (slug) =>
		api.topics.getOne({
			slug,
			query: { include: "parent" },
			tags: [TAGS.TOPICS],
		}),
	getPostBySlug: (slug) =>
		api.posts.getOne({
			slug,
			query: { include: "topics" },
			tags: [TAGS.POSTS],
		}),
};

/** Чи схожий шлях на публічний контент (тема або тема/…/пост). */
export function isContentPath(pathname: string): boolean {
	const segments = pathname.split("/").filter(Boolean);

	return (
		segments.length > 0 &&
		!RESERVED_SEGMENTS.has(segments[0]) &&
		// robots.txt, sitemap.xml, llms.txt, ads.txt, favicon.ico — усе з крапкою
		!segments[segments.length - 1].includes(".")
	);
}

function toPathname(segments: string[]): string {
	return `/${segments.map(encodeURIComponent).join("/")}`;
}

function decodeSegments(segments: string[]): string[] {
	try {
		return segments.map(decodeURIComponent);
	} catch {
		return segments;
	}
}

const OK: ContentLookup = { status: "ok" };
const MISSING: ContentLookup = { status: "missing" };

async function lookupTopic(slug: string, page: number): Promise<ContentLookup> {
	const topic = await fetchers.getTopicBySlug(slug);
	if (!topic) {
		return MISSING;
	}
	// Slugs match case-insensitively in the DB, so /Dogs would be a duplicate.
	if (topic.slug !== decodeSegments([slug])[0]) {
		return { status: "moved", pathname: toPathname([topic.slug]) };
	}
	if (page > 1 && topic.contentType === "post") {
		const posts = await api.posts.getMany({
			query: { topic: topic.slug, page },
			tags: [TAGS.POSTS],
		});
		if (posts && page > posts.totalPages) {
			return MISSING;
		}
	}
	return OK;
}

async function lookupNested(segments: string[]): Promise<ContentLookup> {
	const [topicSlug, ...rest] = segments;
	const resolved = await resolvePathWith(fetchers, topicSlug, rest);
	if (!resolved) {
		return MISSING;
	}

	const requested = decodeSegments(segments);
	const chain = resolved.topicChain.map((topic) => topic.slug);
	const ownSlug =
		resolved.type === "post" ? resolved.post.slug : resolved.topic.slug;
	let target = [...chain, ownSlug];

	if (resolved.type === "post") {
		const main = postPath(resolved.post, await getTopicIndex());
		// Redirect only down the same branch (/drugs/x -> /drugs/group/x). A post
		// shared by sibling topics (/dogs/x, /cats/x) stays reachable in both, so
		// readers are not thrown into another section; its canonical handles that.
		if (main && chain.every((slug, i) => main[i] === slug)) {
			target = main;
		}
	}

	if (target.join("/") === requested.join("/")) {
		return OK;
	}
	// Never redirect a working page to one that would be a 404.
	const [targetTopic, ...targetRest] = target;
	const targetExists = await resolvePathWith(fetchers, targetTopic, targetRest);
	return targetExists ? { status: "moved", pathname: toPathname(target) } : OK;
}

/**
 * `missing` is returned only when the backend positively says there is no
 * content. Any failure counts as `ok`: a 404 caused by an outage would drop
 * live pages from search indexes.
 */
export async function lookupContentPath(
	pathname: string,
	page = 1,
): Promise<ContentLookup> {
	const segments = pathname.split("/").filter(Boolean);
	// `page` only matters on topic pages; elsewhere it must not split the cache.
	const isTopic = segments.length === 1;
	const key = isTopic && page > 1 ? `${pathname}?page=${page}` : pathname;

	const cached = resultCache.get(key);
	if (cached && cached.expiresAt > Date.now()) {
		return cached.result;
	}

	let result: ContentLookup;
	try {
		result = isTopic
			? await lookupTopic(segments[0], page)
			: await lookupNested(segments);
	} catch {
		return OK;
	}

	if (resultCache.size >= MAX_ENTRIES) {
		resultCache.clear();
	}
	resultCache.set(key, {
		result,
		expiresAt:
			Date.now() +
			(result.status === "missing" ? NEGATIVE_TTL_MS : POSITIVE_TTL_MS),
	});

	return result;
}
