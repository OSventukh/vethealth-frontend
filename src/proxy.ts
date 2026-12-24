import { getIronSession, sealData } from "iron-session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { api } from "@/api";
import { isContentPath, lookupContentPath } from "@/lib/content-path";
import { isIndexableSite } from "@/lib/site";
import { parsePage } from "@/lib/parse-page";
import {
	hasSessionData,
	type SessionData,
	sessionOptions,
} from "@/lib/session/session.config";

export const config = {
	matcher: [
		/*
		 * Match all request paths except for the ones starting with:
		 * - api (API routes)
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 */
		{
			source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
			missing: [
				{ type: "header", key: "next-router-prefetch" },
				{ type: "header", key: "purpose", value: "prefetch" },
			],
		},
	],
};

// Внутрішній роут Next для не знайдених сторінок — віддає HTTP 404.
const NOT_FOUND_PATH = "/_not-found";

// Environment-specific origins grouped together for clarity
const DEV_ORIGINS = ["http://localhost:*", "http://127.0.0.1:*"];

const PROD_ORIGINS = [
	"https://vethealth.com.ua",
	"https://www.vethealth.com.ua",
	"https://server.vethealth.com.ua",
	"https://stserver.vethealth.com.ua",
	"https://dev-cdn.vethealth.com.ua",
	"https://staging-cdn.vethealth.com.ua",
	"https://cdn.vethealth.com.ua",
];

function getAllowedOrigins(request: NextRequest) {
	const host = request.headers.get("host");
	// If in development, allow 'self' and explicit localhost origins
	if (host && (host.includes("localhost") || host.startsWith("127."))) {
		return `'self' ${DEV_ORIGINS.join(" ")} ${PROD_ORIGINS.join(" ")}`;
	}
	return PROD_ORIGINS.join(" ");
}
export async function proxy(request: NextRequest) {
	const allowedOrigins = getAllowedOrigins(request);

	// Без nonce: під `cacheComponents` статичний shell пререндериться на білді,
	// і React/Turbopack вписують у нього inline-скрипти ($RT, bootstrap `_R_`)
	// без nonce — Next прямо пише, що PPR несумісний з nonce-CSP. А якщо nonce
	// є в політиці, браузер ігнорує 'unsafe-inline' і блокує ці скрипти
	// (ламається гідратація). Хеші не підходять: вміст `_R_` змінюється з
	// кожним білдом. Тому 'unsafe-inline' + allowlist хостів.
	const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://optimizer.oskh.com.ua https://*.mida.so https://openfpcdn.io https://static.cloudflareinsights.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src 'self' data: ${allowedOrigins} https://*.google-analytics.com https://*.googletagmanager.com https://*.mida.so;
  font-src 'self' https://fonts.gstatic.com;
  connect-src 'self' ${allowedOrigins} https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googleapis.com https://optimizer.oskh.com.ua https://crsoptimizer.conversionrate.store https://*.mida.so https://cloudflareinsights.com;
  frame-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'self';
  block-all-mixed-content;
  upgrade-insecure-requests;
`;
	// Replace newline characters and spaces
	const contentSecurityPolicyHeaderValue = cspHeader
		.replace(/\s{2,}/g, " ")
		.trim();

	// Define Permissions-Policy header
	const permissionsPolicy = `
  accelerometer=(),
  ambient-light-sensor=(),
  autoplay=(),
  battery=(),
  camera=(),
  cross-origin-isolated=(),
  display-capture=(),
  document-domain=(),
  encrypted-media=(),
  execution-while-not-rendered=(),
  execution-while-out-of-viewport=(),
  fullscreen=(self),
  geolocation=(),
  gyroscope=(),
  keyboard-map=(),
  magnetometer=(),
  microphone=(),
  midi=(),
  navigation-override=(),
  payment=(),
  picture-in-picture=(),
  publickey-credentials-get=(),
  screen-wake-lock=(),
  sync-xhr=(self),
  usb=(),
  web-share=(),
  xr-spatial-tracking=()
`
		.replace(/\s{2,}/g, " ")
		.trim();

	const requestHeaders = new Headers(request.headers);
	requestHeaders.set(
		"Content-Security-Policy",
		contentSecurityPolicyHeaderValue,
	);

	// Справжній 404 для неіснуючого контенту. Під `cacheComponents` shell
	// пререндериться і флашиться до того, як сторінка викличе notFound(),
	// тож статус уже зафіксовано як 200 — виправити його можна лише до
	// рендера, тобто тут. `rewrite(..., { status: 404 })` не працює: Next
	// бере статус із того, що відрендерилось, а не з init. Тому переписуємо
	// на внутрішній `/_not-found` — цей роут сам віддає 404.
	// HEAD теж перевіряємо: ним ходять краулери й монітори, і 200 на
	// неіснуючий URL збрехав би їм так само, як і на GET.
	const { pathname, searchParams } = request.nextUrl;
	const lookup =
		(request.method === "GET" || request.method === "HEAD") &&
		isContentPath(pathname)
			? await lookupContentPath(
					pathname,
					// A category has its own page count, which the lookup does not know.
					searchParams.has("category")
						? 1
						: parsePage(searchParams.get("page") ?? undefined),
				)
			: null;

	let response: NextResponse;
	if (lookup?.status === "missing") {
		response = NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), {
			request: { headers: requestHeaders },
		});
	} else if (lookup?.status === "moved") {
		const target = request.nextUrl.clone();
		target.pathname = lookup.pathname;
		response = NextResponse.redirect(target, 301);
	} else {
		response = NextResponse.next({ request: { headers: requestHeaders } });
	}

	// A header, not robots.txt: a crawler barred by robots.txt never sees the
	// noindex, so staging pages already in the index would stay there.
	if (!isIndexableSite()) {
		response.headers.set("X-Robots-Tag", "noindex, nofollow");
	}

	response.headers.set(
		"Content-Security-Policy",
		contentSecurityPolicyHeaderValue,
	);

	response.headers.set(
		"Strict-Transport-Security",
		"max-age=31536000; includeSubDomains; preload",
	);
	response.headers.set("X-Frame-Options", "DENY");
	response.headers.set("X-Content-Type-Options", "nosniff");
	response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

	// Add the Permissions-Policy header
	response.headers.set("Permissions-Policy", permissionsPolicy);

	// Rotate the backend access token when it has expired. This runs here (in the
	// proxy) because cookies cannot be written during a Server Component render.
	// The proxy always runs on the Node.js runtime, so the server-only `api`
	// client (which dynamically imports winston) is safe to use.
	const session = await getIronSession<SessionData>(
		request,
		response,
		sessionOptions,
	);
	if (hasSessionData(session) && Date.now() >= session.tokenExpires) {
		// Write the cookie via response.cookies, NOT session.save()/destroy():
		// iron-session appends a raw Set-Cookie header, which Next.js does not
		// mirror into `x-middleware-set-cookie`, so `cookies()` during THIS
		// request's render would still see the old (expired) tokens.
		// response.cookies.set()/delete() updates both the browser and the render.
		try {
			const tokens = await api.auth.refresh(session.refreshToken);
			const sealed = await sealData(
				{
					user: session.user,
					token: tokens.token,
					refreshToken: tokens.refreshToken,
					tokenExpires: tokens.tokenExpires,
				} satisfies SessionData,
				{ password: sessionOptions.password, ttl: sessionOptions.ttl },
			);
			response.cookies.set(
				sessionOptions.cookieName,
				sealed,
				sessionOptions.cookieOptions,
			);
		} catch {
			response.cookies.delete(sessionOptions.cookieName);
		}
	}

	return response;
}
