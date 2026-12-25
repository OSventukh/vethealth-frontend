import { render, screen } from "@testing-library/react";
import type { PostResponse } from "@/api/types/posts.type";
import { buildArticleJsonLd } from "@/app/(public)/_lib/article-json-ld";
import {
	PostByline,
	PostContributors,
} from "@/app/(public)/components/Post/post-byline";
import { getModifiedDate } from "@/lib/post-dates";
import "@testing-library/jest-dom";

const post: PostResponse = {
	id: "p1",
	title: "Стаття",
	content: "",
	slug: "stattia",
	featuredImage: null,
	createdAt: "2026-01-10T22:30:00.000Z",
	updatedAt: "2026-10-14T00:00:00.000Z",
};
const author = {
	id: "c1",
	name: "Олена Коваль",
	position: "ветеринарний лікар",
	bio: "10 років практики",
	profileUrl: "https://example.com/olena",
};
const reviewer = { id: "c2", name: "Іван Бойко" };

describe("post authorship", () => {
	it("ignores the technical updatedAt", () => {
		expect(getModifiedDate(post)).toBe(post.createdAt);
		expect(getModifiedDate({ ...post, contentUpdatedAt: "2026-05-01" })).toBe(
			"2026-05-01",
		);
	});

	it("never reports a modification earlier than publication", () => {
		expect(getModifiedDate({ ...post, contentUpdatedAt: "2025-05-01" })).toBe(
			post.createdAt,
		);
	});

	it("falls back to the organization when nobody is credited", () => {
		const jsonLd = buildArticleJsonLd(post, "/dogs/stattia");
		expect(jsonLd.author).toMatchObject({ "@type": "Organization" });
		expect(jsonLd.mainEntityOfPage).not.toHaveProperty("reviewedBy");
	});

	it("describes the author and the reviewer as people", () => {
		const jsonLd = buildArticleJsonLd(
			{
				...post,
				writtenBy: author,
				reviewedBy: reviewer,
				reviewedAt: "2026-06-02",
			},
			"/dogs/stattia",
		);
		expect(jsonLd.author).toMatchObject({
			"@type": "Person",
			name: "Олена Коваль",
			jobTitle: "ветеринарний лікар",
		});
		expect(jsonLd.mainEntityOfPage).toMatchObject({
			reviewedBy: { "@type": "Person", name: "Іван Бойко" },
			lastReviewed: "2026-06-02",
		});
	});

	it("shows names and dates in Kyiv time", () => {
		render(
			<PostByline
				post={{
					...post,
					writtenBy: author,
					reviewedBy: reviewer,
					reviewedAt: "2026-06-02",
					contentUpdatedAt: "2026-05-01",
				}}
			/>,
		);
		expect(screen.getByRole("link", { name: "Олена Коваль" })).toHaveAttribute(
			"href",
			"https://example.com/olena",
		);
		expect(screen.getByText("Іван Бойко")).toBeInTheDocument();
		expect(screen.getByText(/11 січня 2026/)).toBeInTheDocument();
		expect(screen.getByText(/1 травня 2026/)).toBeInTheDocument();
		expect(screen.getByText(/2 червня 2026/)).toBeInTheDocument();
	});

	it("hides the review date and bios when they do not apply", () => {
		render(<PostByline post={{ ...post, reviewedAt: "2026-06-02" }} />);
		expect(screen.queryByText(/Перевірено/)).not.toBeInTheDocument();

		const { container } = render(
			<PostContributors post={{ ...post, reviewedBy: reviewer }} />,
		);
		expect(container).toBeEmptyDOMElement();
	});
});
