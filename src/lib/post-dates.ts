import type { PostResponse } from "@/api/types/posts.type";

type DatedPost = Pick<PostResponse, "createdAt" | "contentUpdatedAt">;

const toDay = (iso: string) => iso.slice(0, 10);

/** Editor-confirmed revision date, or null when the content was never revised. */
export function getRevisionDate({
	createdAt,
	contentUpdatedAt,
}: DatedPost): string | null {
	return contentUpdatedAt && contentUpdatedAt > toDay(createdAt)
		? contentUpdatedAt
		: null;
}

export function getModifiedDate(post: DatedPost): string {
	return getRevisionDate(post) ?? post.createdAt;
}

export function formatDate(iso: string): string {
	return new Date(iso).toLocaleDateString("uk-UA", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "Europe/Kyiv",
	});
}

export function todayInKyiv(): string {
	return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
}
