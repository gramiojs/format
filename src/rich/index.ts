/**
 * @module
 *
 * Rich Messages authoring for the Telegram Bot API ([rich messages](https://core.telegram.org/bots/api#rich-message-formatting-options)).
 *
 * Native to `@gramio/format`: the {@link rich} tag mirrors `format`, inline runs are reused
 * `format` {@link https://gramio.dev/formatting/ | helpers} (their entities render 1:1 to the
 * rich-markdown dialect), and only **block** helpers are new. The result is a {@link RichString}
 * — pass it to `ctx.send` / `ctx.reply` / `editText` and the context method routes it to
 * `sendRichMessage`.
 *
 * Unlike a normal message (`text` + `entities`), a rich message is sent as a server-parsed
 * **Markdown string** (`InputRichMessage.markdown`); the structured `RichBlock`/`RichText` tree is
 * the *received* shape (`Message.richMessage`).
 */
import type { TelegramInputRichMessage, TelegramMessageEntity } from "@gramio/types";
import { FormattableString, type Stringable } from "../formattable-string.js";

/** Brand key — lets consumers (e.g. `@gramio/contexts`) detect a {@link RichString} without importing this package. */
export const RICH_STRING = Symbol.for("@gramio/format/rich.RichString");

export interface RichOptions {
	/** Render the message right-to-left. */
	isRtl?: boolean;
	/** Skip automatic detection of URLs, mentions, hashtags, phone numbers, etc. */
	skipEntityDetection?: boolean;
}

/**
 * A composed rich message, ready to send. Carries the rendered rich-markdown string.
 *
 * Distinct from `FormattableString` — its send target is `rich_message`, not `text` + `entities`.
 * Pass it straight to `ctx.send(...)` / `ctx.reply(...)` / `ctx.editText(...)`.
 */
export class RichString {
	/** The rendered rich-markdown string (the `InputRichMessage.markdown` field). */
	markdown: string;
	/** Extra send options. */
	options: RichOptions;

	constructor(markdown: string, options: RichOptions = {}) {
		this.markdown = markdown;
		this.options = options;
	}

	/** Brand so `value instanceof RichString` and external duck-typing both work across module instances. */
	get [RICH_STRING](): true {
		return true;
	}

	/** Map onto the `rich_message` send param. */
	toInputRichMessage(): TelegramInputRichMessage {
		return {
			markdown: this.markdown,
			...(this.options.isRtl ? { is_rtl: true } : {}),
			...(this.options.skipEntityDetection ? { skip_entity_detection: true } : {}),
		};
	}

	toString(): string {
		return this.markdown;
	}

	toJSON(): string {
		return this.markdown;
	}

	static [Symbol.hasInstance](value: unknown): value is RichString {
		return (
			!!value &&
			typeof value === "object" &&
			(value as Record<symbol, unknown>)[RICH_STRING] === true
		);
	}
}

/** Inline content accepted by block helpers — a string, a `format` `FormattableString`, or a rich inline node. */
export type RichInline = Stringable | FormattableString | RichString | null | undefined | false;
/** Anything interpolable in a `rich\`\`` template. */
export type RichValue = RichInline | RichString | RichValue[];

// Inline specials — always escaped. `& < >` → numeric entities (safe everywhere); the rest backslash-escaped.
// `!` is NOT here: image syntax is `![](…)`, and we always escape `[`, so images can't be injected.
const INLINE_ESCAPE = /[\\`*_~=|[\]()<>&]/g;
function escapeInline(text: string): string {
	return text.replace(INLINE_ESCAPE, (char) => {
		if (char === "&") return "&#38;";
		if (char === "<") return "&#60;";
		if (char === ">") return "&#62;";
		return `\\${char}`;
	});
}

// Block starters (`#`, `-`, `+`) are only structural at the start of a line — escape them there only,
// so `e-mail` / `C++` stay clean mid-text while a user's literal "# hi" line can't become a heading.
function escapeRichText(text: string): string {
	return text
		.split("\n")
		.map((line) => {
			const m = /^(\s*)([#\-+])([\s\S]*)$/.exec(line);
			return m ? `${m[1]}\\${m[2]}${escapeInline(m[3])}` : escapeInline(line);
		})
		.join("\n");
}

// Telegram entity → rich-markdown open/close markers.
// `raw` = content is verbatim (code/pre), not escaped. `lineQuote` = prefix every line with `>`.
type Marker = { open: string; close: string; raw?: boolean; lineQuote?: boolean };
function markersFor(entity: TelegramMessageEntity): Marker | null {
	// biome-ignore lint/suspicious/noExplicitAny: entity is a union; the field exists on the matching variant.
	const e = entity as any;
	switch (entity.type) {
		case "bold":
			return { open: "**", close: "**" };
		case "italic":
			return { open: "_", close: "_" };
		case "underline":
			return { open: "<u>", close: "</u>" };
		case "strikethrough":
			return { open: "~~", close: "~~" };
		case "spoiler":
			return { open: "||", close: "||" };
		case "code":
			return { open: "`", close: "`", raw: true };
		case "pre":
			return { open: `\n\`\`\`${e.language ?? ""}\n`, close: "\n```\n", raw: true };
		case "text_link":
			return { open: "[", close: `](${e.url})` };
		case "text_mention":
			return { open: "[", close: `](tg://user?id=${e.user.id})` };
		case "custom_emoji":
			return { open: "![", close: `](tg://emoji?id=${e.custom_emoji_id})` };
		case "date_time":
			return {
				open: "![",
				close: `](tg://time?unix=${e.unix_time}${e.date_time_format ? `&format=${e.date_time_format}` : ""})`,
			};
		case "blockquote":
		case "expandable_blockquote":
			return { open: ">", close: "", lineQuote: true };
		default:
			return null;
	}
}

/** Serialize a `FormattableString` (text + entities) into the rich-markdown dialect. */
function entitiesToRichMarkdown(text: string, entities: TelegramMessageEntity[]): string {
	const real = entities.filter((e) => e.length > 0);
	if (real.length === 0) return escapeRichText(text);

	const opensAt = new Map<number, TelegramMessageEntity[]>();
	const closesAt = new Map<number, TelegramMessageEntity[]>();
	for (const e of real) {
		(opensAt.get(e.offset) ?? opensAt.set(e.offset, []).get(e.offset)!).push(e);
		const end = e.offset + e.length;
		(closesAt.get(end) ?? closesAt.set(end, []).get(end)!).push(e);
	}

	let out = "";
	let rawDepth = 0;
	let lineQuoteDepth = 0;
	const openStack: TelegramMessageEntity[] = [];

	for (let i = 0; i <= text.length; i++) {
		if (closesAt.has(i)) {
			// close innermost-first (entities ending here, top of stack down)
			for (let s = openStack.length - 1; s >= 0; s--) {
				const e = openStack[s];
				if (e.offset + e.length === i) {
					const m = markersFor(e);
					if (m) {
						out += m.close;
						if (m.raw) rawDepth--;
						if (m.lineQuote) lineQuoteDepth--;
					}
					openStack.splice(s, 1);
				}
			}
		}
		const opening = opensAt.get(i);
		if (opening) {
			// open outermost-first (longer length first)
			for (const e of [...opening].sort((a, b) => b.length - a.length)) {
				const m = markersFor(e);
				if (m) {
					out += m.open;
					if (m.raw) rawDepth++;
					if (m.lineQuote) lineQuoteDepth++;
				}
				openStack.push(e);
			}
		}
		if (i < text.length) {
			const char = text[i];
			if (char === "\n" && lineQuoteDepth > 0 && rawDepth === 0) out += "\n>";
			else if (rawDepth > 0) out += char === "`" ? "\\`" : char;
			else if ((char === "#" || char === "-" || char === "+") && /(?:^|\n)[ \t]*$/.test(out))
				out += `\\${char}`;
			else out += escapeInline(char);
		}
	}

	return out;
}

/** Render any interpolable value to a rich-markdown fragment. */
function renderValue(value: RichValue): string {
	if (value == null || value === false) return "";
	if (Array.isArray(value)) return value.map(renderValue).join("");
	if (value instanceof RichString) return value.markdown;
	if (value instanceof FormattableString) return entitiesToRichMarkdown(value.text, value.entities);
	if (typeof value === "string") return escapeRichText(value);
	return escapeRichText(String(value));
}

function renderInline(content: RichInline): string {
	return renderValue(content as RichValue);
}

const escapeHtml = (text: string) =>
	text
		.replaceAll("&", "&#38;")
		.replaceAll("<", "&#60;")
		.replaceAll(">", "&#62;")
		.replaceAll('"', "&#34;");

function renderHtmlInline(content: RichInline): string {
	if (content == null || content === false) return "";
	if (content instanceof RichString) return content.markdown;
	if (content instanceof FormattableString) {
		// Convert through the already validated rich-markdown serializer, then map
		// the common inline tokens used by format helpers to their HTML equivalents.
		// Raw RichString helpers are kept intact, which allows nested tg-* elements.
		return entitiesToRichMarkdown(content.text, content.entities)
			.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
			.replace(/_([^_]+)_/g, "<i>$1</i>")
			.replace(/~~([^~]+)~~/g, "<s>$1</s>")
			.replace(/\|\|([^|]+)\|\|/g, "<tg-spoiler>$1</tg-spoiler>")
			.replace(/`([^`]+)`/g, "<code>$1</code>");
	}
	return escapeHtml(String(content));
}

// strip leading indentation, same rule as `format`
const dedent = (s: string) => s.replace(/(?!\n\s+\n)\n(?!\n)\s+/g, "\n");

function richTemplate(
	strings: TemplateStringsArray,
	values: RichValue[],
	options: RichOptions,
): RichString {
	let md = "";
	const length = Math.max(strings.length, values.length);
	for (let i = 0; i < length; i++) {
		if (i < strings.length) md += escapeRichText(dedent(strings[i]));
		if (i < values.length) md += renderValue(values[i]);
	}
	return new RichString(md.trim(), options);
}

/**
 * Compose a rich message. Mirrors `format`: literal template text and interpolated strings are
 * **escaped** (shown verbatim — `#`/`*` are literal); structure comes from the block helpers
 * ({@link heading}, {@link list}, {@link table}, …) and inline runs from reused `format` helpers.
 *
 * @example
 * ```ts
 * import { rich, heading, list, codeBlock } from "@gramio/format/rich";
 * import { bold, format } from "@gramio/format";
 *
 * ctx.send(rich`
 *   ${heading(1, "Q1 Report")}
 *
 *   ${format`Status: ${bold("shipped")}`}
 *
 *   ${list([format`Revenue: ${bold("$1.2M")}`, "42k users"])}
 *
 *   ${codeBlock("bun run build", "sh")}
 * `);
 * ```
 *
 * Also callable with a block array — `rich([heading(1, t), list(items)])` — or with options:
 * `rich({ skipEntityDetection: true })\`…\``.
 */
export function rich(strings: TemplateStringsArray, ...values: RichValue[]): RichString;
export function rich(blocks: RichValue[]): RichString;
export function rich(
	options: RichOptions,
): (strings: TemplateStringsArray, ...values: RichValue[]) => RichString;
export function rich(
	first: TemplateStringsArray | RichValue[] | RichOptions,
	...values: RichValue[]
): RichString | ((strings: TemplateStringsArray, ...values: RichValue[]) => RichString) {
	if (Array.isArray(first)) {
		if (Object.hasOwn(first, "raw"))
			return richTemplate(first as unknown as TemplateStringsArray, values, {});
		// block array form — join with blank lines
		return new RichString((first as RichValue[]).map(renderValue).filter(Boolean).join("\n\n"));
	}
	// options form — return a tag bound to those options
	const options = first as RichOptions;
	return (strings, ...vals) => richTemplate(strings, vals, options);
}

// --- block helpers (the only rich-specific surface; inline runs reuse `@gramio/format`) ---

/** A heading, `# ` … `###### ` (levels 1–6). */
export function heading(level: 1 | 2 | 3 | 4 | 5 | 6, content: RichInline): RichString {
	return new RichString(`${"#".repeat(level)} ${renderInline(content)}`);
}

/** A paragraph (a standalone inline run). */
export function paragraph(content: RichInline): RichString {
	return new RichString(renderInline(content));
}

/** An unordered list (`- item`). Items are inline runs. */
export function list(items: RichInline[]): RichString {
	return new RichString(items.map((item) => `- ${renderInline(item)}`).join("\n"));
}

/** An ordered list (`1. item`). */
export function orderedList(items: RichInline[]): RichString {
	return new RichString(items.map((item, i) => `${i + 1}. ${renderInline(item)}`).join("\n"));
}

export interface QuoteOptions {
	/** Render a collapsed-by-default quotation that the user can expand. */
	expandable?: boolean;
	/** Optional credit rendered as a `<cite>` element. */
	credit?: RichInline;
}

/** A block quotation. Supports Bot API 10.3 expandable quotes and credits. */
export function quote(
	content: RichInline,
	options: QuoteOptions = {},
): RichString {
	if (options.expandable || options.credit)
		return new RichString(
			`<blockquote${options.expandable ? " expandable" : ""}>${renderHtmlInline(content)}${
				options.credit
					? `<cite>${renderHtmlInline(options.credit)}</cite>`
					: ""
			}</blockquote>`,
		);

	const md = renderInline(content);
	return new RichString(
		md
			.split("\n")
			.map((line) => `>${line}`)
			.join("\n"),
	);
}

/** A fenced code block (verbatim — not escaped). */
export function codeBlock(code: string, language?: string): RichString {
	return new RichString(`\`\`\`${language ?? ""}\n${code}\n\`\`\``);
}

/** A thematic break (`---`). */
export function divider(): RichString {
	return new RichString("---");
}

/** A task / checklist list (`- [x]` / `- [ ]`). */
export function taskList(items: { text: RichInline; done?: boolean }[]): RichString {
	return new RichString(
		items.map((item) => `- [${item.done ? "x" : " "}] ${renderInline(item.text)}`).join("\n"),
	);
}

/** A block formula (`$$…$$`). Source is raw LaTeX (not escaped). */
export function mathBlock(latex: string): RichString {
	return new RichString(`$$${latex}$$`);
}

/** Media to embed as a standalone block. Type is inferred by Telegram from the URL/MIME. HTTP(S) only. */
export interface RichMedia {
	url: string;
	/** Optional caption shown under the media. */
	caption?: string;
}
function mediaToken(item: RichMedia): string {
	return `![](${item.url}${item.caption ? ` "${item.caption.replace(/"/g, '\\"')}"` : ""})`;
}

/** A single media block (photo / video / audio / animation — inferred from the URL). */
export function media(item: RichMedia): RichString {
	return new RichString(mediaToken(item));
}

export interface RichDocument {
	url: string;
	caption?: RichInline;
}

/** A document block (`<tg-document>`), optionally wrapped with a caption. */
export function document(item: RichDocument): RichString {
	const element = `<tg-document src="${escapeHtml(item.url)}"></tg-document>`;
	if (!item.caption) return new RichString(element);
	return new RichString(
		`<figure>${element}<figcaption>${renderHtmlInline(item.caption)}</figcaption></figure>`,
	);
}

/** A collage of media blocks (`<tg-collage>`). */
export function collage(items: RichMedia[]): RichString {
	return new RichString(`<tg-collage>\n\n${items.map(mediaToken).join("\n")}\n\n</tg-collage>`);
}

/** A slideshow of media blocks (`<tg-slideshow>`). */
export function slideshow(items: RichMedia[]): RichString {
	return new RichString(`<tg-slideshow>\n\n${items.map(mediaToken).join("\n")}\n\n</tg-slideshow>`);
}

/** Column alignment for {@link table}. */
export type TableAlign = "left" | "center" | "right";

export type RichButtonStyle = "danger" | "success" | "primary" | "link";
export type RichButtonAction =
	| { type: "url"; url: string }
	| { type: "callback_data"; data: string }
	| { type: "web_app"; url: string }
	| {
			type: "login_url";
			url: string;
			forwardText?: string;
			requestWriteAccess?: boolean;
	  }
	| { type: "switch_inline_query"; query?: string }
	| { type: "switch_inline_query_current_chat"; query?: string }
	| {
			type: "switch_inline_query_chosen_chat";
			query?: string;
			allowUserChats?: boolean;
			allowBotChats?: boolean;
			allowGroupChats?: boolean;
			allowChannelChats?: boolean;
	  }
	| { type: "copy_text"; text: string }
	| { type: "disabled" };

function htmlAttribute(name: string, value: string | undefined) {
	return value === undefined ? "" : ` ${name}="${escapeHtml(value)}"`;
}

/** An inline or row-level rich-message button with exactly one action. */
export function button(
	label: string,
	action: RichButtonAction,
	options: { style?: RichButtonStyle } = {},
): RichString {
	let attributes = ` type="${action.type}"`;
	if (options.style) attributes += htmlAttribute("style", options.style);

	switch (action.type) {
		case "url":
		case "web_app":
			attributes += htmlAttribute("url", action.url);
			break;
		case "callback_data":
			attributes += htmlAttribute("data", action.data);
			break;
		case "login_url":
			attributes += htmlAttribute("url", action.url);
			attributes += htmlAttribute("forward-text", action.forwardText);
			if (action.requestWriteAccess) attributes += " request-write-access";
			break;
		case "switch_inline_query":
		case "switch_inline_query_current_chat":
			attributes += htmlAttribute("query", action.query);
			break;
		case "switch_inline_query_chosen_chat":
			attributes += htmlAttribute("query", action.query);
			if (action.allowUserChats) attributes += " allow-user-chats";
			if (action.allowBotChats) attributes += " allow-bot-chats";
			if (action.allowGroupChats) attributes += " allow-group-chats";
			if (action.allowChannelChats) attributes += " allow-channel-chats";
			break;
		case "copy_text":
			attributes += htmlAttribute("text", action.text);
			break;
		case "disabled":
			break;
	}

	return new RichString(`<tg-button${attributes}>${escapeHtml(label)}</tg-button>`);
}

/** A row of rich-message buttons. */
export function buttonRow(
	buttons: RichString[],
	options: { align?: TableAlign } = {},
): RichString {
	return new RichString(
		`<tg-button-row${htmlAttribute("align", options.align)}>${buttons
			.map((item) => item.markdown)
			.join("")}</tg-button-row>`,
	);
}

/**
 * A GFM table. The first row is the header. Cells may contain **inline** formatting only.
 * `|` inside cell text is escaped automatically.
 */
export function table(
	rows: RichInline[][],
	options: { align?: TableAlign[]; compact?: boolean } = {},
): RichString {
	if (rows.length === 0) return new RichString("");
	const columns = Math.max(...rows.map((r) => r.length));
	const align = options.align ?? [];
	if (options.compact) {
		const [header, ...body] = rows;
		const row = (cells: RichInline[], headerRow = false) =>
			`<tr>${Array.from({ length: columns }, (_, index) => {
				const tag = headerRow ? "th" : "td";
				return `<${tag}${htmlAttribute("align", align[index])}>${renderHtmlInline(
					cells[index] ?? "",
				)}</${tag}>`;
			}).join("")}</tr>`;
		return new RichString(
			`<table compact>${row(header, true)}${body
				.map((cells) => row(cells))
				.join("")}</table>`,
		);
	}
	const renderRow = (cells: RichInline[]) =>
		`| ${Array.from({ length: columns }, (_, i) => renderInline(cells[i] ?? "")).join(" | ")} |`;
	const delimiter = `| ${Array.from({ length: columns }, (_, i) => {
		switch (align[i]) {
			case "center":
				return ":---:";
			case "right":
				return "---:";
			case "left":
				return ":---";
			default:
				return "---";
		}
	}).join(" | ")} |`;
	const [header, ...body] = rows;
	return new RichString([renderRow(header), delimiter, ...body.map(renderRow)].join("\n"));
}

/** A collapsible block (`<details>`). `open` expands it by default. Body may contain blocks. */
export function details(
	summary: RichInline,
	content: RichValue,
	options: { open?: boolean } = {},
): RichString {
	const inner = (Array.isArray(content) ? content : [content])
		.map(renderValue)
		.filter(Boolean)
		.join("\n\n");
	return new RichString(
		`<details${options.open ? " open" : ""}><summary>${renderInline(summary)}</summary>\n\n${inner}\n\n</details>`,
	);
}

/** A footnote **definition** (`[^id]: …`). Reference it inline with {@link reference}. */
export function footnote(id: string, definition: RichInline): RichString {
	return new RichString(`[^${id}]: ${renderInline(definition)}`);
}

/**
 * A "Thinking…" placeholder block (`<tg-thinking>`).
 *
 * **Draft-only** — valid *only* inside a streaming draft (`ctx.streamRichMessage()` /
 * `sendRichMessageDraft`); it can't appear in a finalized {@link sendRichMessage | rich message}
 * and is never received. Use it to show the model's reasoning while output streams, then drop it
 * from the final message. Custom emoji from {@link https://t.me/addemoji/AIActions | AIActions}
 * are recommended for the text.
 *
 * @example
 * ```ts
 * await using draft = ctx.streamRichMessage();
 * draft.append(rich`${thinking("Searching the docs…")}`);
 * // …stream tokens, then finalize without the thinking block
 * ```
 */
export function thinking(content: RichInline): RichString {
	return new RichString(`<tg-thinking>${renderInline(content)}</tg-thinking>`);
}

// --- rich-only inline helpers (no `MessageEntity` equivalent; compose inside `rich\`\`` / blocks) ---

/** ==marked== text. */
export function marked(content: RichInline): RichString {
	return new RichString(`==${renderInline(content)}==`);
}

/** Superscript text (`<sup>`). */
export function superscript(content: RichInline): RichString {
	return new RichString(`<sup>${renderInline(content)}</sup>`);
}

/** Subscript text (`<sub>`). */
export function subscript(content: RichInline): RichString {
	return new RichString(`<sub>${renderInline(content)}</sub>`);
}

/** An inline formula (`$…$`). Source is raw LaTeX (not escaped). */
export function math(latex: string): RichString {
	return new RichString(`$${latex}$`);
}

/** A footnote **reference** (`[^id]`) — pair with {@link footnote}. */
export function reference(id: string): RichString {
	return new RichString(`[^${id}]`);
}
