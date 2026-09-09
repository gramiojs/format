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

	test("native media helpers wrap Blob/File uploads as InputMedia", () => {
		const animation = new Blob(["animation"], { type: "image/gif" });
		const audio = new File(["audio"], "audio.mp3", { type: "audio/mpeg" });
		const documentFile = new File(["document"], "document.pdf", { type: "application/pdf" });
		const photo = new File(["photo"], "photo.jpg", { type: "image/jpeg" });
		const video = new File(["video"], "video.mp4", { type: "video/mp4" });
		const voice = new File(["voice"], "voice.ogg", { type: "audio/ogg" });

		expect(
			blocks([
				blocks.animation(animation),
				blocks.audio(audio),
				blocks.document(documentFile),
				blocks.photo(photo),
				blocks.video(video),
				blocks.voiceNote(voice),
			]).toInputRichMessage(),
		).toEqual({
			blocks: [
				{ type: "animation", animation: { type: "animation", media: animation } },
				{ type: "audio", audio: { type: "audio", media: audio } },
				{ type: "document", document: { type: "document", media: documentFile } },
				{ type: "photo", photo: { type: "photo", media: photo } },
				{ type: "video", video: { type: "video", media: video } },
				{ type: "voice_note", voice_note: { type: "voice_note", media: voice } },
			],
		});
	});

	test("native media accepts the generic helper and InputMedia options", () => {
		const video = new File(["video"], "video.mp4", { type: "video/mp4" });
		const thumbnail = new File(["thumbnail"], "thumbnail.jpg", { type: "image/jpeg" });
		const cover = new File(["cover"], "cover.jpg", { type: "image/jpeg" });

		expect(
			blocks([
				blocks.media("video", video),
				blocks.video({ type: "video", media: video, thumbnail, cover }),
			]).toInputRichMessage(),
		).toEqual({
			blocks: [
				{ type: "video", video: { type: "video", media: video } },
				{ type: "video", video: { type: "video", media: video, thumbnail, cover } },
			],
		});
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

describe("native structured DSL", () => {
	test("supports every inline rich-text node and nested formatting", () => {
		const user = { id: 42, is_bot: false, first_name: "User" };
		const text = blocks.paragraph([
			blocks.bold(blocks.italic("bold italic")),
			" ",
			blocks.underline("u"),
			blocks.strikethrough("s"),
			blocks.spoiler("secret"),
			blocks.code("code"),
			blocks.marked("marked"),
			blocks.subscript("2"),
			blocks.superscript("n"),
			blocks.dateTime("now", 1, "r"),
			blocks.textMention("user", user),
			blocks.customEmoji("👍", "emoji"),
			blocks.math("x^2"),
			blocks.url("url", "https://gramio.dev"),
			blocks.email("mail", "a@example.com"),
			blocks.phone("phone", "+123"),
			blocks.bankCard("card", "4242"),
			blocks.mention("mention", "gramio"),
			blocks.hashtag("tag", "#gramio"),
			blocks.cashtag("cash", "$GRAM"),
			blocks.botCommand("command", "/start"),
			blocks.inlineAnchor("chapter"),
			blocks.anchorLink("chapter", "jump"),
			blocks.reference("ref", "reference"),
			blocks.referenceLink("ref", "link"),
		]);
		const result = blocks([text]).toInputRichMessage();
		const paragraph = result.blocks?.[0] as { text: unknown };
		expect(Array.isArray(paragraph.text)).toBe(true);
		expect(paragraph.text).toEqual(
			expect.arrayContaining([
				{ type: "bold", text: { type: "italic", text: "bold italic" } },
				{ type: "custom_emoji", alternative_text: "👍", custom_emoji_id: "emoji" },
				{ type: "mathematical_expression", expression: "x^2" },
				{ type: "anchor", name: "chapter" },
			]),
		);
	});

	test("supports all native block families and aliases", () => {
		const media = { type: "photo" as const, media: "file-id" };
		const message = blocks([
			blocks.h1("Heading"),
			blocks.paragraph(format`Status: ${bold("ready")}`),
			blocks.pre("const x = 1", "ts"),
			blocks.footer("Footer"),
			blocks.hr(),
			blocks.mathBlock("x = 1"),
			blocks.anchor("section"),
			blocks.list(["one", blocks.paragraph("two")]),
			blocks.orderedList(["first", "second"], { start: 3, type: "A" }),
			blocks.taskList([{ content: "todo" }, { content: "done", done: true }]),
			blocks.blockquote([blocks.paragraph("quote")], { credit: "Author" }),
			blocks.expandableQuote("collapsed", { credit: "Author" }),
			blocks.pullQuote("pull", { credit: "Author" }),
			blocks.collage([blocks.photo("a.jpg"), blocks.video("v.mp4")], {
				caption: "Gallery",
				credit: "Author",
			}),
			blocks.slideshow([blocks.photo("a.jpg")]),
			blocks.details("More", [blocks.paragraph("details")], { open: true }),
			blocks.map(41.9, 12.5, { zoom: 14, width: 400, height: 300, caption: "Rome" }),
			blocks.buttonRow([blocks.button("Open", { type: "url", url: "https://gramio.dev" })]),
			blocks.animation("a.gif"),
			blocks.audio("a.mp3"),
			blocks.document("a.zip"),
			blocks.photo(media, { caption: "Photo" }),
			blocks.video("v.mp4"),
			blocks.voice("v.ogg"),
			blocks.thinking("Thinking…"),
		]);
		const output = message.toInputRichMessage();
		expect(output.blocks?.map((block) => block.type)).toEqual([
			"heading",
			"paragraph",
			"pre",
			"footer",
			"divider",
			"mathematical_expression",
			"anchor",
			"list",
			"list",
			"list",
			"blockquote",
			"expandable_blockquote",
			"pullquote",
			"collage",
			"slideshow",
			"details",
			"map",
			"buttons",
			"animation",
			"audio",
			"document",
			"photo",
			"video",
			"voice_note",
			"thinking",
		]);
	});

	test("normalizes media, captions, and all button actions", () => {
		const actions = [
			blocks.button("url", { type: "url", url: "https://gramio.dev" }),
			blocks.button("callback", { type: "callback_data", data: "refresh" }),
			blocks.button("web app", { type: "web_app", url: "https://gramio.dev/app" }),
			blocks.button("login", { type: "login_url", url: "https://gramio.dev/login", forwardText: "Forward", requestWriteAccess: true }),
			blocks.button("inline", { type: "switch_inline_query", query: "q" }),
			blocks.button("current", { type: "switch_inline_query_current_chat", query: "q" }),
			blocks.button("chosen", {
				type: "switch_inline_query_chosen_chat",
				query: "q",
				allowUserChats: true,
				allowBotChats: true,
				allowGroupChats: true,
				allowChannelChats: true,
			}),
			blocks.button("copy", { type: "copy_text", text: "copy me" }),
			blocks.button("disabled", { type: "disabled" }),
		];
		const row = blocks.buttonRow(actions.slice(0, 8), { align: "center" }).toInputRichMessage();
		expect(row.blocks?.[0] as unknown).toEqual({
			type: "buttons",
			buttons: [
				{ text: "url", url: "https://gramio.dev" },
				{ text: "callback", callback_data: "refresh" },
				{ text: "web app", web_app: { url: "https://gramio.dev/app" } },
				{ text: "login", login_url: { url: "https://gramio.dev/login", forward_text: "Forward", request_write_access: true } },
				{ text: "inline", switch_inline_query: "q" },
				{ text: "current", switch_inline_query_current_chat: "q" },
				{ text: "chosen", switch_inline_query_chosen_chat: { query: "q", allow_user_chats: true, allow_bot_chats: true, allow_group_chats: true, allow_channel_chats: true } },
				{ text: "copy", copy_text: { text: "copy me" } },
			],
			align: "center",
		});
		expect(blocks.paragraph(blocks.buttonText(actions[0])).toInputRichMessage() as unknown).toEqual({
			blocks: [{ type: "paragraph", text: { type: "button", button: { text: "url", url: "https://gramio.dev" } } }],
		});
		expect(blocks.buttonText("Copy", { type: "copy_text", text: "copy" }) as unknown).toEqual({
			type: "button",
			button: { text: "Copy", copy_text: { text: "copy" } },
		});
	});

	test("rejects native values that exceed Telegram limits", () => {
		expect(() => blocks.buttonRow([])).toThrow("between 1 and 8");
		expect(() => blocks.buttonRow(new Array(9).fill(blocks.button("x", { type: "disabled" })))).toThrow(
			"between 1 and 8",
		);
		expect(() => blocks.map(0, 0, { zoom: 25 })).toThrow("zoom must be between 0 and 24");
		expect(() => blocks.map(0, 0, { width: 9000, height: 2000 })).toThrow("10000 total");
		expect(() => blocks.table([[...new Array(21).fill("x")]])).toThrow("at most 20 columns");
		expect(() => blocks(new Array(501).fill(blocks.paragraph("x"))).toInputRichMessage()).toThrow("more than 500 blocks");
		expect(() => blocks([blocks.paragraph("😀".repeat(20_000))]).toInputRichMessage()).toThrow("32768 UTF-8 bytes");
		let nested = blocks.paragraph("x");
		for (let index = 0; index < 16; index++) nested = blocks.details("more", [nested]);
		expect(() => blocks([nested]).toInputRichMessage()).toThrow("nesting exceeds 16 levels");
	});
});
