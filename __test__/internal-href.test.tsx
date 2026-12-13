import { render, screen } from "@testing-library/react";
import { ParsedContent } from "@/app/(dashboard)/admin/components/Editor/ParsedContent";
import { BlockLink } from "@/components/page-blocks/block-link";
import { toInternalHref } from "@/lib/internal-href";

describe("toInternalHref", () => {
	it.each([
		["/dogs/food", "/dogs/food"],
		["https://vethealth.com.ua/drugs/amidines", "/drugs/amidines"],
		["https://www.vethealth.com.ua/drugs?page=2#top", "/drugs?page=2#top"],
		["http://staging.vethealth.com.ua/cats", "/cats"],
		["https://vethealth.com.ua/drugs/neonicotinoids ", "/drugs/neonicotinoids"],
		["https://vethealth.com.ua", "/"],
		["https://vethealth.com.ua//evil.com", "/evil.com"],
	])("%s → %s", (input, expected) => {
		expect(toInternalHref(input)).toBe(expected);
	});

	it.each([
		"https://example.com/drugs",
		"https://cdn.vethealth.com.ua/image.png",
		"https://vethealth.com.ua.evil.com/x",
		"//evil.com/x",
		"/\\evil.com",
		"\\\\evil.com",
		"/\t/evil.com",
		"#dosage",
		"?page=2",
		"drugs/amidines",
		"www.vethealth.com.ua/drugs",
		"https://vethealth.com.ua:8443/drugs",
		"mailto:info@vethealth.com.ua",
		"javascript:alert(1)",
		"",
		undefined,
	])("%s → null", (input) => {
		expect(toInternalHref(input)).toBeNull();
	});
});

const linkContent = (url: string) => ({
	children: [
		{
			type: "paragraph",
			children: [
				{ type: "link", url, children: [{ type: "text", text: "Амідини" }] },
			],
		},
	],
});

describe("internal links in rendered content", () => {
	it("ParsedContent renders own-domain absolute URLs as relative internal links", () => {
		render(
			<ParsedContent
				content={linkContent("https://vethealth.com.ua/drugs/amidines ")}
			/>,
		);
		const link = screen.getByRole("link", { name: "Амідини" });
		expect(link.getAttribute("href")).toBe("/drugs/amidines");
		expect(link.getAttribute("rel")).toBeNull();
	});

	it("ParsedContent keeps external links external", () => {
		render(<ParsedContent content={linkContent("https://example.com/a")} />);
		expect(
			screen.getByRole("link", { name: "Амідини" }).getAttribute("rel"),
		).toBe("noopener noreferrer");
	});

	it("BlockLink normalizes own-domain URLs", () => {
		render(
			<BlockLink href="https://www.vethealth.com.ua/privacy-policy">
				Політика
			</BlockLink>,
		);
		const link = screen.getByRole("link", { name: "Політика" });
		expect(link.getAttribute("href")).toBe("/privacy-policy");
		expect(link.getAttribute("rel")).toBeNull();
	});
});
