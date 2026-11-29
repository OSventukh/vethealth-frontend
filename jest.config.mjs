import nextJest from "next/jest.js";

const createJestConfig = nextJest({
	// Provide the path to your Next.js app to load next.config.js and .env files in your test environment
	dir: "./",
});

// Add any custom config to be passed to Jest
/** @type {import('jest').Config} */
const config = {
	moduleNameMapper: {
		"^next/cache$": "<rootDir>/__mocks__/next-cache.js",
	},

	testEnvironment: "jest-environment-jsdom",
};

// ESM-only packages that must be compiled to CJS for Jest: Lexical publishes
// ESM-only since 0.51, and so does its dependency @preact/signals-core;
// TanStack Table 9 (+ table-core, store) is ESM-only too.
// Matches both the pnpm store path (node_modules/.pnpm/<pkg>@x/node_modules/<pkg>/…)
// and the hoisted path.
const ESM_PACKAGES = [
	"lexical",
	"@lexical/",
	"@preact/signals-core",
	"@tanstack/",
];

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async.
// next/jest sets its own transformIgnorePatterns (`/node_modules/`), so it is replaced after resolving.
export default async () => {
	const resolved = await createJestConfig(config)();
	const allowed = ESM_PACKAGES.map((p) =>
		p.replace(/[.+/]/g, (c) => `\\${c}`),
	).join("|");
	return {
		...resolved,
		transformIgnorePatterns: [
			`/node_modules/(?!\\.pnpm/|(?:${allowed}))`,
			...resolved.transformIgnorePatterns.filter(
				(p) => !p.includes("node_modules"),
			),
		],
	};
};
