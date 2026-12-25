"use server";
import { updateTag } from "next/cache";
import { TAGS } from "@/api/constants/tags";
import { auth } from "@/lib/session/auth";
import logger from "@/logger";
import { ERROR_MESSAGE } from "@/utils/constants/messages";
import { SERVER_ERROR } from "@/utils/constants/server-error-responses";

type PostMetadataProps = {
	metaTitle?: string;
	metaDescription?: string;
	metaKeywords?: string;
	ogTitle?: string;
	ogDescription?: string;
	ogImage?: string;
	twitterCard?: string;
	canonicalUrl?: string;
	indexable?: boolean;
	followable?: boolean;
};

type Props = {
	id?: string;
	title: string;
	content: string;
	featuredImageFile: { id: string } | null;
	featuredImageUrl?: string | null;
	topics?: { id: string }[] | [];
	categories?: { id: string }[] | [];
	slug?: string;
	status: {
		id: number;
	};
	metadata?: PostMetadataProps;
	writtenBy?: { id: string } | null;
	reviewedBy?: { id: string } | null;
	reviewedAt?: string | null;
	contentUpdatedAt?: string | null;
};

type ReturnedData = {
	error: boolean;
	success: boolean;
	message: string;
	redirect?: string;
};

export async function savePostAction(
	data: Props,
	edit?: boolean,
): Promise<ReturnedData> {
	const session = await auth();
	try {
		const response = await fetch(`${process.env.API_SERVER}/posts`, {
			method: edit ? "PATCH" : "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${session?.token}`,
			},
			body: JSON.stringify(data),
		});
		const result = await response.json();

		if (!response.ok) {
			throw new Error(result.message);
		}

		updateTag(TAGS.POSTS);
		updateTag(TAGS.TOPICS);

		return {
			success: true,
			redirect: result.slug,
			error: false,
			message: "Success",
		};
	} catch (error: unknown) {
		let message = "Щось пішло не так";
		logger.error(
			error instanceof Error ? error.message : JSON.stringify(error),
		);
		if (error instanceof Error) {
			switch (error.message) {
				case SERVER_ERROR.TITLE_MUST_BE_UNIQUE:
					message = ERROR_MESSAGE.TITLE_MUST_BE_UNIQUE;
					break;
				case SERVER_ERROR.TITLE_SHOULD_BE_NOT_EMPTY:
					message = ERROR_MESSAGE.TITLE_SHOULD_BE_NOT_EMPTY;
					break;
				case SERVER_ERROR.SLUG_MUST_BE_UNIQUE:
					message = ERROR_MESSAGE.SLUG_SHOULD_BE_UNIQUE;
					break;
			}
		}

		return {
			error: true,
			success: false,
			message,
		};
	}
}
