import { render, screen } from "@testing-library/react";
import { api } from "../src/api/index";
import { LatestArticles } from "@/app/(public)/components/LatestArticles";

jest.mock("../src/api/index", () => ({
	__esModule: true,
	api: { posts: { getMany: jest.fn() }, topics: { getMany: jest.fn() } },
}));

const dogs = { slug: "dogs", title: "Собаки" };
const food = { slug: "food", title: "Харчування", parent: dogs };
const post = {
	id: "1",
	slug: "wsava",
	title: "Рекомендації WSAVA",
	status: "Published",
	topics: [food, dogs],
};

describe("LatestArticles", () => {
	beforeEach(() => {
		(api.topics.getMany as jest.Mock).mockResolvedValue({
			items: [dogs, food],
		});
	});

	it("links each article by its full public path, skipping posts without a topic", async () => {
		(api.posts.getMany as jest.Mock).mockResolvedValue({
			items: [
				post,
				{ ...post, id: "2", topics: [] },
				{ ...post, id: "3", slug: "food", title: "Харчування собак" },
			],
		});

		render(await LatestArticles());
		expect(api.posts.getMany).toHaveBeenCalledWith({
			query: { size: 6, include: "topics" },
			tags: expect.arrayContaining(["posts", "topics"]),
		});
		expect(
			screen.getAllByRole("link").map((link) => link.getAttribute("href")),
		).toEqual(["/dogs/food/wsava", "/dogs/food"]);
	});

	it("hides the section instead of throwing when the backend fails", async () => {
		(api.posts.getMany as jest.Mock).mockRejectedValue(new Error("502"));
		expect(await LatestArticles()).toBeNull();
	});

	it("hides the section when there are no articles", async () => {
		(api.posts.getMany as jest.Mock).mockResolvedValue({ items: [] });
		expect(await LatestArticles()).toBeNull();
	});
});
