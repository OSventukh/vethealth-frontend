import { SITE_HOST } from "@/utils/constants/generals";

const SITE_ORIGIN = `https://${SITE_HOST}`;
const OWN_HOSTS = new Set([
	SITE_HOST,
	`www.${SITE_HOST}`,
	`staging.${SITE_HOST}`,
]);

export function toInternalHref(raw: string | null | undefined): string | null {
	const href = raw?.trim();
	if (!href) {
		return null;
	}
	let url: URL;
	try {
		url = new URL(href, SITE_ORIGIN);
	} catch {
		return null;
	}
	if (
		(url.protocol !== "https:" && url.protocol !== "http:") ||
		!OWN_HOSTS.has(url.hostname)
	) {
		return null;
	}
	// A leading "//" would turn the path into a protocol-relative URL
	const path = url.pathname.replace(/^\/+/, "/");
	return `${path}${url.search}${url.hash}`;
}
