import robots from "@/app/robots";
import { isIndexableSite } from "@/lib/site";

const original = process.env;
afterEach(() => {
	process.env = original;
});

const withEnv = (CLIENT_URL?: string) => {
	process.env = { ...original, NODE_ENV: "production", CLIENT_URL };
};

describe("isIndexableSite", () => {
	it.each([
		["https://vethealth.com.ua", true],
		["https://www.vethealth.com.ua/", true],
		["https://staging.vethealth.com.ua", false],
		[undefined, true],
		["broken", true],
	])("%s -> %s", (url, expected) => {
		withEnv(url);
		expect(isIndexableSite()).toBe(expected);
	});
});

describe("robots", () => {
	it("advertises the sitemap only on the production host", () => {
		withEnv("https://vethealth.com.ua");
		expect(robots().sitemap).toBe("https://vethealth.com.ua/sitemap.xml");
		withEnv("https://staging.vethealth.com.ua");
		expect(robots().sitemap).toBeUndefined();
	});
});
