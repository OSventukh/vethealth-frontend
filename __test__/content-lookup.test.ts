import { api } from "../src/api/index";
import { isEmptyTopic, postPath } from "@/lib/content-index";
import { lookupContentPath } from "@/lib/content-path";
import type { PostResponse } from "@/api/types/posts.type";
import type { TopicResponse } from "@/api/types/topics.type";

jest.mock("../src/api/index", () => ({
	__esModule: true,
	api: {
		posts: { getOne: jest.fn(), getMany: jest.fn() },
		topics: { getOne: jest.fn(), getMany: jest.fn() },
	},
}));

const topic = (slug: string, parent?: TopicResponse) =>
	({ slug, title: slug, contentType: "post", parent }) as TopicResponse;

const dogs = topic("dogs");
const cats = topic("cats");
const labs = topic("labs");
const drugs = topic("drugs");
const group = topic("antiparasitic-drugs", drugs);
const topics = [dogs, cats, drugs, labs, group];
const bySlug = new Map(topics.map((item) => [item.slug, item]));

const post = (slug: string, ...postTopics: TopicResponse[]) =>
	({ slug, title: slug, topics: postTopics }) as PostResponse;
const posts = [
	post("isoxazolines", drugs, group),
	post("wsava", cats, dogs),
	post("antiparasitic-drugs", drugs),
	post("orphan"),
];

// The DB collation is case-insensitive.
const find = <T extends { slug: string }>(items: T[], slug: string) =>
	items.find((item) => item.slug === slug.toLowerCase()) ?? null;

beforeEach(() => {
	(api.topics.getOne as jest.Mock).mockImplementation(async ({ slug }) =>
		find(topics, slug),
	);
	(api.topics.getMany as jest.Mock).mockResolvedValue({ items: topics });
	(api.posts.getOne as jest.Mock).mockImplementation(async ({ slug }) =>
		find(posts, slug),
	);
	(api.posts.getMany as jest.Mock).mockResolvedValue({
		items: [],
		totalPages: 2,
	});
});

describe("postPath", () => {
	it("picks the same main URL whatever the order of topics", () => {
		for (const order of [
			[drugs, group],
			[group, drugs],
		]) {
			expect(postPath(post("x", ...order), bySlug)).toEqual([
				"drugs",
				"antiparasitic-drugs",
				"x",
			]);
		}
		expect(postPath(post("x", cats, dogs), bySlug)).toEqual(["dogs", "x"]);
	});

	it("returns null for a post without topics", () => {
		expect(postPath(post("x"), bySlug)).toBeNull();
	});
});

describe("isEmptyTopic", () => {
	it("flags only topics with neither posts nor children", () => {
		expect(isEmptyTopic(labs, posts, topics)).toBe(true);
		expect(isEmptyTopic(dogs, posts, topics)).toBe(false);
		expect(isEmptyTopic(drugs, [post("a", dogs)], topics)).toBe(false);
	});

	it("does not flag anything when the post list failed to load", () => {
		expect(isEmptyTopic(labs, [], topics)).toBe(false);
	});
});

describe("lookupContentPath", () => {
	it.each([
		"/dogs",
		"/drugs/antiparasitic-drugs",
		"/drugs/antiparasitic-drugs/isoxazolines",
		"/dogs/wsava",
		"/cats/wsava",
		"/dogs/orphan",
	])("serves %s in place", async (path) => {
		expect(await lookupContentPath(path)).toEqual({ status: "ok" });
	});

	it.each([
		["/drugs/isoxazolines", "/drugs/antiparasitic-drugs/isoxazolines"],
		["/DOGS/Wsava", "/dogs/wsava"],
		["/Dogs", "/dogs"],
	])("moves %s to %s", async (from, pathname) => {
		expect(await lookupContentPath(from)).toEqual({
			status: "moved",
			pathname,
		});
	});

	it.each(["/nope", "/dogs/nope", "/dogs/isoxazolines"])(
		"reports %s as missing",
		async (path) => {
			expect(await lookupContentPath(path)).toEqual({ status: "missing" });
		},
	);

	it("reports pages past the last one as missing", async () => {
		expect(await lookupContentPath("/cats", 2)).toEqual({ status: "ok" });
		expect(await lookupContentPath("/cats", 3)).toEqual({ status: "missing" });
	});

	it("keeps the page alive when the backend fails", async () => {
		(api.topics.getOne as jest.Mock).mockRejectedValue(new Error("502"));
		expect(await lookupContentPath("/labs")).toEqual({ status: "ok" });
	});
});
