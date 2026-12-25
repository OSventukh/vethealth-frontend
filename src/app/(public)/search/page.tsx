import type { Metadata } from "next";
import React from "react";
import { api } from "@/api";
import CustomBreadcrumb from "@/components/ui/custom/custom-breadcrumb";
import { getAllTopics, postPath } from "@/lib/content-index";
import { SITE_TITLE } from "@/utils/constants/generals";
import Description from "../components/Description";
import Footer from "../components/Footer";
import Header from "../components/Header";
import PostItem from "../components/Post/PostItem";

export const metadata: Metadata = {
	title: `Пошук | ${SITE_TITLE}`,
	// Сторінки пошуку з довільним ?query= не мають потрапляти в індекс.
	robots: {
		index: false,
		follow: true,
	},
};

type Props = {
	searchParams: Promise<{
		query: string;
	}>;
};
export default async function SearchPage(props: Props) {
	const searchParams = await props.searchParams;
	const query = (searchParams.query || "").trim();

	const [posts, topics] =
		query.length >= 3
			? await Promise.all([api.search({ query }), getAllTopics()])
			: [null, []];
	const bySlug = new Map(topics.map((topic) => [topic.slug, topic]));

	return (
		<>
			<Header />
			<main>
				<div className="container">
					<CustomBreadcrumb
						prevPages={[{ href: "/", label: "Головна" }]}
						currentPage={{ label: "Пошук" }}
					/>
					<Description title={`Пошук по запиту: "${query}"`} />
					<div className="grid grid-cols-1 justify-center justify-items-center gap-8 md:grid-cols-2">
						{posts &&
							posts?.count > 0 &&
							posts.items.flatMap((post) => {
								const path = postPath(post, bySlug);
								return path
									? [
											<PostItem
												key={post.id}
												post={post}
												href={`/${path.join("/")}`}
											/>,
										]
									: [];
							})}
					</div>
				</div>
			</main>
			<Footer />
		</>
	);
}
