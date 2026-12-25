"use server";
import { updateTag } from "next/cache";
import { TAGS } from "@/api/constants/tags";
import type { ContributorResponse } from "@/api/types/contributors.type";
import { auth } from "@/lib/session/auth";
import logger from "@/logger";
import { ERROR_MESSAGE } from "@/utils/constants/messages";
import { SERVER_ERROR } from "@/utils/constants/server-error-responses";
import type { ContributorValues } from "@/utils/validators/form.validator";

interface ActionResult {
	error: boolean;
	success: boolean;
	message: string;
}

async function requestContributors(
	path: string,
	init: { method: "POST" | "PATCH" | "DELETE"; body?: string },
): Promise<ActionResult> {
	try {
		const session = await auth();
		const response = await fetch(
			`${process.env.API_SERVER}/contributors${path}`,
			{
				...init,
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${session?.token}`,
				},
			},
		);

		if (!response.ok) {
			const { message } = (await response.json()) as { message?: string };
			throw new Error(message);
		}

		// Posts embed their contributors, so cached articles must refresh too.
		updateTag(TAGS.POSTS);
		return { success: true, error: false, message: "Success" };
	} catch (error: unknown) {
		const reason = error instanceof Error ? error.message : String(error);
		logger.error(reason);
		return {
			success: false,
			error: true,
			message:
				reason === SERVER_ERROR.CONTRIBUTOR_IN_USE
					? ERROR_MESSAGE.CONTRIBUTOR_IN_USE
					: "Щось пішло не так",
		};
	}
}

export async function saveContributorAction(
	values: ContributorValues,
	id?: ContributorResponse["id"],
): Promise<ActionResult> {
	const body = JSON.stringify({
		name: values.name,
		position: values.position || null,
		bio: values.bio || null,
		profileUrl: values.profileUrl || null,
	});
	return id
		? requestContributors(`/${encodeURIComponent(id)}`, {
				method: "PATCH",
				body,
			})
		: requestContributors("", { method: "POST", body });
}

export async function deleteContributorAction(
	id: string,
): Promise<ActionResult> {
	return requestContributors(`/${encodeURIComponent(id)}`, {
		method: "DELETE",
	});
}
