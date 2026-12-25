import { SITE_HOST } from "@/utils/constants/generals";

/**
 * Only the production host may be indexed. NODE_ENV cannot tell staging apart:
 * it is "production" in both. An unset or malformed CLIENT_URL counts as
 * production, so a config slip never drops the live site from search.
 */
export function isIndexableSite(): boolean {
	const url = process.env.CLIENT_URL;
	if (!url || !URL.canParse(url)) {
		return true;
	}
	return new URL(url).hostname.replace(/^www\./, "") === SITE_HOST;
}
