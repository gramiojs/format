// Conformance with https://core.telegram.org/bots/api#rich-messages (Rich Markdown style).
// Each assertion mirrors a documented syntax line so the rendered output matches the dialect.
import { describe, expect, test } from "bun:test";
import {
	bold,
	code,
	customEmoji,
	dateTime,
	format,
	italic,
	link,
	mention,
	spoiler,
	strikethrough,
	underline,
} from "../src/index.ts";
import {
	codeBlock,
	button,
	buttonRow,
	blocks,
	cell,
	collage,
	details,
	divider,
	document,
	footnote,
	heading,
	list,
	marked,
	math,
	mathBlock,
	media,
	orderedList,
	paragraph,
	quote,
	reference,
	rich,
	slideshow,
	subscript,
	superscript,
	markdownTable,
	table,
	taskList,
	thinking,
} from "../src/rich/index.ts";

const md = (r: { markdown: string }) => r.markdown;

describe("inline text (reused format entities → rich-md tokens)", () => {
	test("bold / italic / strikethrough / code / marked / spoiler", () => {
		expect(md(rich`${bold("bold text")}`)).toBe("**bold text**");
		expect(md(rich`${italic("italic text")}`)).toBe("_italic text_");
		expect(md(rich`${strikethrough("strikethrough text")}`)).toBe("~~strikethrough text~~");
		expect(md(rich`${code("inline fixed-width code")}`)).toBe("`inline fixed-width code`");
		expect(md(rich`${marked("marked text")}`)).toBe("==marked text==");
		expect(md(rich`${spoiler("spoiler")}`)).toBe("||spoiler||");
	});

	test("underline / superscript / subscript HTML inlines", () => {
		expect(md(rich`${underline("underlined text")}`)).toBe("<u>underlined text</u>");
		expect(md(rich`${superscript("ms")}`)).toBe("<sup>ms</sup>");
		expect(md(rich`${subscript("2")}`)).toBe("<sub>2</sub>");
	});

	test("links: URL / email / phone / mention", () => {
		expect(md(rich`${link("inline URL", "https://t.me/")}`)).toBe("[inline URL](https://t.me/)");
		expect(md(rich`${link("inline e-mail", "mailto:user@example.com")}`)).toBe(
			"[inline e-mail](mailto:user@example.com)",
		);
		expect(md(rich`${link("inline phone number", "tel:+123456789")}`)).toBe(
			"[inline phone number](tel:+123456789)",
		);
		expect(md(rich`${mention("u", { id: 123456789, is_bot: false, first_name: "U" })}`)).toBe(
			"[u](tg://user?id=123456789)",
		);
	});

	test("custom emoji / date-time", () => {
		expect(md(rich`${customEmoji("👍", "5368324170671202286")}`)).toBe(
			"![👍](tg://emoji?id=5368324170671202286)",
		);
		expect(md(rich`${dateTime("22:45 tomorrow", 1647531900, "wDT")}`)).toBe(
			"![22:45 tomorrow](tg://time?unix=1647531900&format=wDT)",
		);
	});

	test("inline formula (raw LaTeX)", () => {
		expect(md(rich`${math("x^2 + y^2")}`)).toBe("$x^2 + y^2$");
	});

	test("footnote reference", () => {
		expect(md(rich`${reference("id1")}`)).toBe("[^id1]");
	});
});

describe("blocks", () => {
	test("headings 1–6", () => {
		expect(md(heading(1, "Heading 1"))).toBe("# Heading 1");
		expect(md(heading(6, "Heading 6"))).toBe("###### Heading 6");
	});

	test("paragraph", () => {
		expect(md(paragraph("Paragraph text"))).toBe("Paragraph text");
	});

	test("pre-formatted code block with language", () => {
		expect(md(codeBlock("print('x')", "python"))).toBe("```python\nprint('x')\n```");
	});

	test("divider", () => {
		expect(md(divider())).toBe("---");
	});

	test("unordered / ordered / task lists", () => {
		expect(md(list(["unordered list item"]))).toBe("- unordered list item");
		expect(md(orderedList(["ordered list item", "ordered list item"]))).toBe(
			"1. ordered list item\n2. ordered list item",
		);
		expect(md(taskList([{ text: "task list item" }, { text: "completed", done: true }]))).toBe(
			"- [ ] task list item\n- [x] completed",
		);
	});

	test("block quotation prefixes every line", () => {
		expect(md(quote("Block quotation started\n\nThe last line"))).toBe(
			">Block quotation started\n>\n>The last line",
		);
	});

	test("expandable quotation and credit use the official 10.3 HTML shape", () => {
		expect(
			md(
				quote("Expandable <details>", {
					expandable: true,
					credit: "The Author",
				}),
			),
		).toBe(
			"<blockquote expandable>Expandable &#60;details&#62;<cite>The Author</cite></blockquote>",
		);
	});

	test("media block, single + caption", () => {
		expect(md(media({ url: "https://telegram.org/example/photo.jpg" }))).toBe(
			"![](https://telegram.org/example/photo.jpg)",
		);
		expect(
			md(media({ url: "https://telegram.org/example/photo.jpg", caption: "Photo caption" })),
		).toBe('![](https://telegram.org/example/photo.jpg "Photo caption")');
	});

	test("document block with caption", () => {
		expect(md(document({ url: "https://example.com/a.zip" }))).toBe(
			'<tg-document src="https://example.com/a.zip"></tg-document>',
		);
		expect(
			md(
				document({
					url: 'https://example.com/a.zip?x="unsafe"',
					caption: "Archive <ready>",
				}),
			),
		).toBe(
			'<figure><tg-document src="https://example.com/a.zip?x=&#34;unsafe&#34;"></tg-document><figcaption>Archive &#60;ready&#62;</figcaption></figure>',
		);
	});

	test("rich buttons and rows serialize one explicit action", () => {
		const open = button(
			"Open <GramIO>",
			{ type: "url", url: "https://gramio.dev?a=1&b=2" },
			{ style: "success" },
		);
		const callback = button("Refresh", {
			type: "callback_data",
			data: 'refresh"now',
		});
		expect(md(open)).toBe(
			'<tg-button type="url" style="success" url="https://gramio.dev?a=1&#38;b=2">Open &#60;GramIO&#62;</tg-button>',
		);
		expect(md(buttonRow([open, callback], { align: "right" }))).toBe(
			'<tg-button-row align="right"><tg-button type="url" style="success" url="https://gramio.dev?a=1&#38;b=2">Open &#60;GramIO&#62;</tg-button><tg-button type="callback_data" data="refresh&#34;now">Refresh</tg-button></tg-button-row>',
		);
		expect(md(button("Soon", { type: "disabled" }))).toBe(
			'<tg-button type="disabled">Soon</tg-button>',
		);
	});

	test("collage / slideshow", () => {
		expect(md(collage([{ url: "a.jpg" }, { url: "b.mp4" }]))).toBe(
			"<tg-collage>\n\n![](a.jpg)\n![](b.mp4)\n\n</tg-collage>",
		);
		expect(md(slideshow([{ url: "a.jpg" }]))).toBe("<tg-slideshow>\n\n![](a.jpg)\n\n</tg-slideshow>");
	});

	test("Markdown/GFM table with alignment, inline cells, escaped pipes", () => {
		expect(
			md(
				markdownTable([["Header 1", "Header 2"], ["left", "center"]], {
					align: ["left", "center"],
				}),
			),
		).toBe("| Header 1 | Header 2 |\n| :--- | :---: |\n| left | center |");
		// cells may hold inline formatting; a literal | is escaped
		expect(md(markdownTable([["Speed"], [format`${bold("42")} ms`]]))).toBe(
			"| Speed |\n| --- |\n| **42** ms |",
		);
	});

	test("compact table uses the Bot API 10.3 compact attribute", () => {
		expect(
			md(
				markdownTable(
					[
						["Name", "Value"],
						["A < B", "42"],
					],
					{ compact: true, align: ["left", "right"] },
				),
			),
		).toBe(
			'<table compact><tr><th align="left">Name</th><th align="right">Value</th></tr><tr><td align="left">A &#60; B</td><td align="right">42</td></tr></table>',
		);
	});

	test("native structured table has Telegram defaults and flags", () => {
		const message = blocks([
			table(
				[
					["Package", "Version"],
					["gramio", "0.14.0"],
				],
				{ bordered: true, striped: true, compact: true, align: ["left", "right"] },
			),
		]);
		expect(message.toInputRichMessage() as unknown).toEqual({
			blocks: [
				{
					type: "table",
					cells: [
						[
							{ text: "Package", is_header: true, align: "left", valign: "top" },
							{ text: "Version", is_header: true, align: "right", valign: "top" },
						],
						[
							{ text: "gramio", align: "left", valign: "top" },
							{ text: "0.14.0", align: "right", valign: "top" },
						],
					],
					is_bordered: true,
					is_striped: true,
					is_compact: true,
				},
			],
		});
	});

	test("native table supports cell spans, caption, and FormattableString", () => {
		const message = table({
			rows: [[cell(format`${bold("Total")}`, { colSpan: 2, align: "center" })]],
			caption: "Summary",
			header: false,
		});
		expect(message.toInputRichMessage() as unknown).toEqual({
			blocks: [
				{
					type: "table",
					cells: [
						[
							{
								text: { type: "bold", text: "Total" },
								colspan: 2,
								align: "center",
								valign: "top",
							},
						],
					],
					caption: "Summary",
				},
			],
		});
	});

	test("native table supports row spans and the blocks namespace shortcuts", () => {
		const message = blocks([
			blocks.table(
				[
					[blocks.cell("Group", { rowSpan: 2 }), "Value"],
					["continued", "42"],
				],
				{ header: false, align: ["center", "right"] },
			),
			blocks.paragraph("Done"),
		]);
		expect(message.toInputRichMessage() as unknown).toEqual({
			blocks: [
				{
					type: "table",
					cells: [
						[
							{ text: "Group", rowspan: 2, align: "center", valign: "top" },
							{ text: "Value", align: "right", valign: "top" },
						],
						[
							{ text: "continued", align: "right", valign: "top" },
							{ text: "42", align: "left", valign: "top" },
						],
					],
				},
				{ type: "paragraph", text: "Done" },
			],
		});
	});

	test("native table alignment follows row-spanning cells", () => {
		const message = table(
			[
				[cell("Group", { rowSpan: 2 }), "Value"],
				["42"],
			],
			{ header: false, align: ["left", "right"] },
		);

		expect(message.toInputRichMessage() as unknown).toEqual({
			blocks: [
				{
					type: "table",
					cells: [
						[
							{ text: "Group", rowspan: 2, align: "left", valign: "top" },
							{ text: "Value", align: "right", valign: "top" },
						],
						[{ text: "42", align: "right", valign: "top" }],
					],
				},
			],
		});
	});

	test("native table rejects empty rows and invalid spans", () => {
		expect(() => table([[]])).toThrow("every row to contain at least one cell");
		expect(() => table([[cell("bad", { colSpan: 0 })]])).toThrow(
			"colSpan must be a positive integer",
		);
		expect(() => table([[cell("bad", { rowSpan: 1.5 })]])).toThrow(
			"rowSpan must be a positive integer",
		);
	});

	test("collapsible details (open)", () => {
		expect(md(details(format`Summary with ${bold("bold")}`, paragraph("body"), { open: true }))).toBe(
			"<details open><summary>Summary with **bold**</summary>\n\nbody\n\n</details>",
		);
	});

	test("footnote definition", () => {
		expect(md(footnote("id1", "Definition of the first footnote."))).toBe(
			"[^id1]: Definition of the first footnote.",
		);
	});

	test("block formula", () => {
		expect(md(mathBlock("E = mc^2"))).toBe("$$E = mc^2$$");
	});

	test("thinking placeholder block (draft-only)", () => {
		expect(md(thinking("Searching the docs…"))).toBe(
			"<tg-thinking>Searching the docs…</tg-thinking>",
		);
		// composes inside rich`` with inline formatting
		expect(md(rich`${thinking(format`Reading ${bold("3")} files`)}`)).toBe(
			"<tg-thinking>Reading **3** files</tg-thinking>",
		);
	});
});

describe("escaping & safety", () => {
	test("literal markdown specials are escaped (no accidental structure)", () => {
		expect(md(rich`# not heading`)).toBe("\\# not heading");
		expect(md(rich`- not a list`)).toBe("\\- not a list");
		expect(md(rich`a*b_c~d|e`)).toBe("a\\*b\\_c\\~d\\|e");
	});

	test("angle brackets & ampersand → numeric entities", () => {
		expect(md(rich`<b> & </b>`)).toBe("&#60;b&#62; &#38; &#60;/b&#62;");
	});

	test("interpolated user input cannot inject formatting or HTML", () => {
		expect(md(rich`${"**x** <u>y</u> [l](u)"}`)).toBe(
			"\\*\\*x\\*\\* &#60;u&#62;y&#60;/u&#62; \\[l\\]\\(u\\)",
		);
	});

	test("code content is verbatim (only backticks escaped)", () => {
		expect(md(rich`${code("a*b_c")}`)).toBe("`a*b_c`");
	});

	test("nested entities keep correct order", () => {
		expect(md(rich`${format`${bold(italic(underline("x")))}`}`)).toBe("**_<u>x</u>_**");
	});
});

describe("blockquote entity is no longer silently dropped", () => {
	test("format blockquote reused inside rich → '>' prefixed lines", () => {
		// regression: previously rendered the text without the quote marker
		expect(md(rich`${format`${bold("hi")}`}`)).toBe("**hi**");
		expect(md(quote(format`Quote with ${bold("bold")} and ${spoiler("s")}.`))).toBe(
			">Quote with **bold** and ||s||.",
		);
	});
});
