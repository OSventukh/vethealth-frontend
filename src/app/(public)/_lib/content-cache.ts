import { cacheTag } from "next/cache";
import { api } from "@/api";
import { TAGS } from "@/api/constants/tags";
import {
	getAllPosts,
	getAllTopics,
	isEmptyTopic,
	postPath,
} from "@/lib/content-index";

// Однаковий include у всіх викликах = один запит на рендер (кеш дедуплікує
// лише ідентичні аргументи). parent потрібен для валідації ланцюжка тем,
// metadata — для SEO-полів з адмінки.
// `cacheTag` обовʼязковий: без нього `updateTag` з адмінки не діставав
// би до цих записів і публікація не зʼявлялася б на сайті.
export async function getTopicBySlug(
	slug: string,
	include = "children,parent,metadata",
) {
	"use cache";
	cacheTag(TAGS.TOPICS);

	return api.topics.getOne({
		slug,
		query: { include },
		tags: [TAGS.TOPICS],
	});
}

export async function getPostBySlug(slug: string) {
	"use cache";
	cacheTag(TAGS.POSTS);

	return api.posts.getOne({
		slug,
		query: { include: "topics,metadata" },
		tags: [TAGS.POSTS],
	});
}

export async function getCategoriesByTopic(topic?: string) {
	"use cache";
	cacheTag(TAGS.CATEGORIES);

	return api.categories.getMany({
		query: { include: "children", topic },
		tags: [TAGS.CATEGORIES],
	});
}

/** Main URL of a post, or null when it has no known topic. */
export async function getPostMainPath(slug: string): Promise<string | null> {
	"use cache";
	cacheTag(TAGS.POSTS, TAGS.TOPICS);

	const [post, topics] = await Promise.all([
		getPostBySlug(slug),
		getAllTopics(),
	]);
	const path = post && postPath(post, new Map(topics.map((t) => [t.slug, t])));
	return path ? `/${path.join("/")}` : null;
}

export async function isTopicEmpty(slug: string): Promise<boolean> {
	"use cache";
	cacheTag(TAGS.POSTS, TAGS.TOPICS);

	const [posts, topics] = await Promise.all([getAllPosts(), getAllTopics()]);
	const topic = topics.find((item) => item.slug === slug);
	return topic ? isEmptyTopic(topic, posts, topics) : false;
}
