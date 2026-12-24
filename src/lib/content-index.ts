import { api } from "@/api";
import { TAGS } from "@/api/constants/tags";
import type { PostResponse } from "@/api/types/posts.type";
import type { TopicResponse } from "@/api/types/topics.type";

// Повний перелік опублікованого контенту для sitemap.xml і llms.txt.
// Усі фетчі йдуть через Data Cache (force-cache + tags) — оновлюється
// одразу після updateTag з адмінки.

const PAGE_SIZE = 100;
const MAX_TOPIC_DEPTH = 5;

export async function getAllPosts(): Promise<PostResponse[]> {
	const first = await api.posts.getMany({
		query: { size: PAGE_SIZE, include: "topics" },
		tags: [TAGS.POSTS],
	});
	if (!first) {
		return [];
	}
	if (first.totalPages <= 1) {
		return first.items;
	}

	const rest = await Promise.all(
		Array.from({ length: first.totalPages - 1 }, (_, i) =>
			api.posts.getMany({
				query: { page: i + 2, size: PAGE_SIZE, include: "topics" },
				tags: [TAGS.POSTS],
			}),
		),
	);
	return [...first.items, ...rest.flatMap((page) => page?.items ?? [])];
}

export async function getAllTopics(): Promise<TopicResponse[]> {
	const topics = await api.topics.getMany({
		query: { size: 500, showAll: true, include: "parent" },
		tags: [TAGS.TOPICS],
	});
	return topics?.items ?? [];
}

// include=parent дає лише один рівень угору, тому повний шлях теми
// збирається по мапі всіх тем (з захистом від циклів у даних).
export function topicPath(
	topic: TopicResponse,
	bySlug: Map<string, TopicResponse>,
): string[] {
	const path = [topic.slug];
	let current = topic;
	for (let depth = 0; current.parent && depth < MAX_TOPIC_DEPTH; depth++) {
		const parent = bySlug.get(current.parent.slug) ?? current.parent;
		path.unshift(parent.slug);
		current = parent;
	}
	return path;
}

// The one main URL of a post. A post may belong to several topics, and the API
// does not guarantee their order, so the choice must not depend on it: the
// deepest topic wins, ties go to the topic listed first in the topics index.
// A hub post shares its slug with its topic, so the slug is not repeated.
// null means the post has no known topic and therefore no main URL.
export function postPath(
	post: Pick<PostResponse, "slug" | "topics">,
	bySlug: Map<string, TopicResponse>,
): string[] | null {
	const slugs = new Set(post.topics?.map((topic) => topic.slug));
	let best: string[] | null = null;
	for (const topic of bySlug.values()) {
		if (!slugs.has(topic.slug)) {
			continue;
		}
		const path = topicPath(topic, bySlug);
		if (!best || path.length > best.length) {
			best = path;
		}
	}
	if (!best) {
		return null;
	}
	return post.slug === best[best.length - 1] ? best : [...best, post.slug];
}

/** Topics that list posts but have none yet: too thin to be indexed. */
export function isEmptyTopic(
	topic: TopicResponse,
	posts: PostResponse[],
	topics: TopicResponse[],
): boolean {
	return (
		// No posts at all means a failed fetch, not a site full of empty topics.
		posts.length > 0 &&
		topic.contentType === "post" &&
		!topics.some((other) => other.parent?.slug === topic.slug) &&
		!posts.some((post) => post.topics?.some(({ slug }) => slug === topic.slug))
	);
}
