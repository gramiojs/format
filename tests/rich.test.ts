import { describe, expect, test } from "bun:test";
import { bold, code, customEmoji, format, italic, link, spoiler } from "../src/index.ts";
import {
	codeBlock,
	divider,
	heading,
	list,
	orderedList,
	paragraph,
	quote,
	rich,
	RichString,
} from "../src/rich/index.ts";

describe("RichString", () => {
	test("toInputRichMessage maps to the markdown field", () => {
		const r = rich`hello`;
		expect(r).toBeInstanceOf(RichString);
		expect(r.toInputRichMessage()).toEqual({ markdown: "hello" });
	});

	test("options flow through", () => {
		const r = rich({ isRtl: true, skipEntityDetection: true })`שלום`;
		expect(r.toInputRichMessage()).toEqual({
			markdown: "שלום",
			is_rtl: true,
			skip_entity_detection: true,
		});
	});

	test("brand: instanceof + Symbol.for detection works", () => {
		const r = rich`x`;
		expect(r instanceof RichString).toBe(true);
		// external duck-typing (how @gramio/contexts detects it without importing format)
		const brand = Symbol.for("@gramio/format/rich.RichString");
		expect((r as unknown as Record<symbol, unknown>)[brand]).toBe(true);
	});
});

describe("rich`` — escaping & reuse of format", () => {
	test("literal template text is escaped (structure comes from helpers)", () => {
		expect(rich`# not a heading *literal*`.markdown).toBe("\\# not a heading \\*literal\\*");
	});

	test("interpolated plain strings are escaped (injection-safe)", () => {
		const userInput = "**evil** [x](y)";
		expect(rich`${userInput}`.markdown).toBe("\\*\\*evil\\*\\* \\[x\\]\\(y\\)");
	});

	test("reuses format inline helpers → rich-md tokens", () => {
		expect(rich`${bold("hi")}`.markdown).toBe("**hi**");
		expect(rich`${italic("hi")}`.markdown).toBe("_hi_");
		expect(rich`${spoiler("s")}`.markdown).toBe("||s||");
		expect(rich`${code("c")}`.markdown).toBe("`c`");
		expect(rich`${link("g", "https://gramio.dev")}`.markdown).toBe("[g](https://gramio.dev)");
	});

	test("custom emoji → tg://emoji link", () => {
		expect(rich`${customEmoji("⚔️", "5222106016283378623")}`.markdown).toBe(
			"![⚔️](tg://emoji?id=5222106016283378623)",
		);
	});

	test("nested format entities serialize with correct nesting", () => {
		expect(rich`${format`${bold(italic("x"))}`}`.markdown).toBe("**_x_**");
	});

	test("code content is not escaped", () => {
		expect(rich`${code("a*b_c")}`.markdown).toBe("`a*b_c`");
	});
});

describe("block helpers", () => {
	test("heading", () => {
		expect(heading(1, "Title").markdown).toBe("# Title");
		expect(heading(3, format`${bold("B")}`).markdown).toBe("### **B**");
	});

	test("paragraph", () => {
		expect(paragraph("text").markdown).toBe("text");
	});

	test("list / orderedList", () => {
		expect(list(["a", "b"]).markdown).toBe("- a\n- b");
		expect(orderedList(["a", "b"]).markdown).toBe("1. a\n2. b");
		expect(list([format`${bold("x")}`]).markdown).toBe("- **x**");
	});

	test("quote prefixes every line", () => {
		expect(quote("line1\nline2").markdown).toBe(">line1\n>line2");
	});

	test("codeBlock is verbatim with language", () => {
		expect(codeBlock("a*b", "ts").markdown).toBe("```ts\na*b\n```");
		expect(codeBlock("x").markdown).toBe("```\nx\n```");
	});

	test("divider", () => {
		expect(divider().markdown).toBe("---");
	});
});

describe("rich`` composition", () => {
	test("blocks separated by blank lines + dedent", () => {
		const r = rich`
			${heading(1, "Report")}

			${list(["one", "two"])}
		`;
		expect(r.markdown).toBe("# Report\n\n- one\n- two");
	});

	test("block-array form joins with blank lines", () => {
		expect(rich([heading(1, "T"), paragraph("body")]).markdown).toBe("# T\n\nbody");
	});
});
