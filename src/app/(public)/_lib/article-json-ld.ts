import type { ContributorResponse } from "@/api/types/contributors.type";
import type { PostResponse } from "@/api/types/posts.type";
import { getModifiedDate } from "@/lib/post-dates";
import { SITE_NAME } from "@/utils/constants/generals";
import { absoluteUrl, extractDescription, getBaseUrl } from "./seo";

const toPerson = ({
	name,
	position,
	bio,
	profileUrl,
}: ContributorResponse) => ({
	"@type": "Person",
	name,
	...(position ? { jobTitle: position } : {}),
	...(bio ? { description: bio } : {}),
	...(profileUrl ? { url: profileUrl, sameAs: [profileUrl] } : {}),
});

export function buildArticleJsonLd(post: PostResponse, canonicalPath: string) {
	const description = extractDescription(post.content);

	return {
		"@context": "https://schema.org",
		"@type": "Article",
		headline: post.title,
		...(description ? { description } : {}),
		...(post.featuredImage ? { image: absoluteUrl(post.featuredImage) } : {}),
		datePublished: post.createdAt,
		dateModified: getModifiedDate(post),
		inLanguage: "uk",
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": absoluteUrl(canonicalPath),
			...(post.reviewedBy ? { reviewedBy: toPerson(post.reviewedBy) } : {}),
			...(post.reviewedBy && post.reviewedAt
				? { lastReviewed: post.reviewedAt }
				: {}),
		},
		author: post.writtenBy
			? toPerson(post.writtenBy)
			: { "@type": "Organization", name: SITE_NAME, url: getBaseUrl() },
		publisher: {
			"@type": "Organization",
			name: SITE_NAME,
			logo: {
				"@type": "ImageObject",
				url: absoluteUrl("/favicon/android-chrome-512x512.png"),
			},
		},
	};
}
