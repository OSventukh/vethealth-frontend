import { api } from "@/api";
import { TAGS } from "@/api/constants/tags";
import { getAllTopics, postPath } from "@/lib/content-index";
import { raleway } from "@/lib/fonts";
import { LatestArticleCard } from "./LatestArticleCard";

// Бекенд за замовчуванням віддає лише опубліковані пости, найновіші першими
// (status=published, orderBy=createdAt, sort=DESC).
export default async function LatestArticles() {
	const [posts, topics] = await Promise.all([
		api.posts.getMany({
			query: { size: 6, include: "topics" },
			tags: [TAGS.POSTS, TAGS.TOPICS],
		}),
		getAllTopics(),
	]);

	const bySlug = new Map(topics.map((topic) => [topic.slug, topic]));
	const cards = (posts?.items ?? []).flatMap((post) => {
		const path = postPath(post, bySlug);
		return path
			? [
					<LatestArticleCard
						key={post.id}
						post={post}
						href={`/${path.join("/")}`}
					/>,
				]
			: [];
	});

	if (!cards.length) return null;

	return (
		<section aria-labelledby="latest-articles" className="mt-12">
			<h2
				id="latest-articles"
				className={`${raleway.className} mb-6 text-center text-lg font-normal uppercase`}
			>
				Останні статті
			</h2>
			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{cards}</div>
		</section>
	);
}
