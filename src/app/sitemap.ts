import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/app/(public)/_lib/seo";
import {
	getAllPosts,
	getAllTopics,
	isEmptyTopic,
	postPath,
	topicPath,
} from "@/lib/content-index";
import { getModifiedDate } from "@/lib/post-dates";

// Сам роут рендериться на кожен запит, але всі фетчі всередині йдуть
// через Data Cache (force-cache + tags), тож sitemap дешевий і
// оновлюється одразу після updateTag з адмінки.
// `export const dynamic = "force-dynamic"` тут НЕ потрібен (і заборонений
// при cacheComponents): без "use cache" роут і так рендериться на запит.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const base = getBaseUrl();
	const [posts, topics] = await Promise.all([getAllPosts(), getAllTopics()]);

	const topicBySlug = new Map(topics.map((topic) => [topic.slug, topic]));
	const entryByUrl = new Map<string, MetadataRoute.Sitemap[number]>();

	for (const topic of topics) {
		if (isEmptyTopic(topic, posts, topics)) {
			continue;
		}
		const url = `${base}/${topicPath(topic, topicBySlug).join("/")}`;
		entryByUrl.set(url, {
			url,
			changeFrequency: "weekly",
			priority: 0.8,
		});
	}

	// Пости перекривають однойменні URL тем (hub-пости) — у постів є
	// достовірний lastModified.
	for (const post of posts) {
		const path = postPath(post, topicBySlug);
		if (!path) {
			continue;
		}
		const url = `${base}/${path.join("/")}`;
		entryByUrl.set(url, {
			url,
			lastModified: getModifiedDate(post),
			changeFrequency: "monthly",
			priority: 0.7,
		});
	}

	return [
		{
			url: base,
			changeFrequency: "daily",
			priority: 1,
		},
		...entryByUrl.values(),
		{
			url: `${base}/privacy-policy`,
			changeFrequency: "yearly",
			priority: 0.2,
		},
	];
}
