import { notFound } from "next/navigation";
import { buildArticleJsonLd } from "@/app/(public)/_lib/article-json-ld";
import { ParsedContent } from "@/app/(dashboard)/admin/components/Editor/ParsedContent";
import {
	getPostBySlug,
	getPostMainPath,
	getTopicBySlug,
} from "@/app/(public)/_lib/content-cache";
import { JsonLd } from "@/components/seo/json-ld";
import CustomBreadcrumb from "@/components/ui/custom/custom-breadcrumb";
import { raleway } from "@/lib/fonts";
import { PostByline, PostContributors } from "./post-byline";

type Props = {
	parentTopicSlug: string;
	topicSlug?: string;
	slug: string;
};

export default async function Post({
	slug,
	parentTopicSlug,
	topicSlug,
}: Props) {
	const [post, parentTopic] = await Promise.all([
		getPostBySlug(slug),
		getTopicBySlug(parentTopicSlug),
	]);

	if (!post || typeof post === "string") {
		return notFound();
	}

	const topicTitle = parentTopic?.children?.find(
		(topic) => topic.slug === topicSlug,
	)?.title;

	const canonicalPath =
		(await getPostMainPath(post.slug)) ??
		`/${[parentTopicSlug, topicSlug, slug].filter(Boolean).join("/")}`;

	return (
		<>
			<JsonLd data={buildArticleJsonLd(post, canonicalPath)} />
			<CustomBreadcrumb
				prevPages={[
					{ href: "/", label: "Головна" },
					{
						href: `/${parentTopic?.slug || ""}`,
						label: parentTopic?.description || parentTopic?.title || "",
					},
					...(topicSlug
						? [
								{
									href: `/${parentTopic?.slug}/${topicSlug}`,
									label: topicTitle || "",
								},
							]
						: []),
				]}
				currentPage={{ label: post?.title || "" }}
			/>
			<div className="border-border mt-4 rounded-xl border-[1px] bg-white p-4 md:p-8">
				<h1
					className={`${raleway.className} my-4 text-center text-lg font-[600] uppercase`}
				>
					{post.title}
				</h1>
				<PostByline post={post} />
				<div className="prose prose-headings:text-lg max-w-none">
					{post?.content && (
						<ParsedContent content={JSON.parse(post.content)} />
					)}
				</div>
				<PostContributors post={post} />
			</div>
		</>
	);
}
