const withBundleAnalyzer = require("@next/bundle-analyzer")({
	enabled: process.env.ANALYZE === "true",
});

/** @type {import('next').NextConfig} */
const nextConfig = {
	output: "standalone",
	cacheComponents: true,
	partialPrefetching: true,
	// Bots matching this get title/description/canonical in <head> instead of
	// streamed into <body>, where Google ignores rel=canonical. The option
	// replaces Next's own list, so its defaults are repeated here first.
	htmlLimitedBots:
		/[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|Googlebot|GoogleOther|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|CCBot|meta-external|DuckAssistBot|MistralAI-User|Amazonbot|TelegramBot/,
	experimental: {
		// Inline the (small) global CSS into the HTML — removes a
		// render-blocking request on the mobile critical path.
		inlineCss: true,
		serverActions: {
			// Картинки вантажаться через server action (image-upload.action);
			// дефолтний ліміт 1 MB тихо ріже все більше за нього. Backend
			// приймає до 5 MB (FILE_MAX_SIZE) — тримаємо трохи вище, щоб
			// авторитетним лишався backend-ліміт.
			bodySizeLimit: "6mb",
		},
	},
	images: {
		formats: ["image/avif", "image/webp"],
		// All uploads get unique filenames now (topic images used to reuse the
		// slugified original name, so a replaced one could stay stale for this
		// TTL). Legacy topic files still have suffix-less names — keep days.
		minimumCacheTTL: 604800,
		remotePatterns: [
			{
				protocol: "https",
				hostname: "vethealth.com.ua",
			},
			{
				protocol: "https",
				hostname: "*.vethealth.com.ua",
			},
		],
	},
};

module.exports = withBundleAnalyzer(nextConfig);
