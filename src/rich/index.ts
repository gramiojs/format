/**
 * @module
 *
 * Rich Messages authoring for the Telegram Bot API ([rich messages](https://core.telegram.org/bots/api#rich-message-formatting-options)).
 *
 * Native to `@gramio/format`: the {@link rich} tag mirrors `format`, inline runs are reused
 * `format` {@link https://gramio.dev/formatting/ | helpers} (their entities render 1:1 to the
 * rich-markdown dialect), and block helpers are available in both Markdown and structured forms.
 * `RichString` is the Markdown lane; {@link blocks} and {@link table} are the native Telegram
 * structured lane. Both are branded sendable values for `ctx.send` / `ctx.reply` / `editText`.
 *
 * Unlike a normal message (`text` + `entities`), a rich message is sent through `sendRichMessage`.
 * It may use server-parsed Markdown or HTML, or the native `InputRichMessage.blocks` tree.
 */
import type {
	TelegramInputRichBlock,
	TelegramInputRichBlockTable,
	TelegramInputRichMessage,
	TelegramMessageEntity,
	TelegramRichBlockTableCell,
	TelegramRichText,
} from "@gramio/types";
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

/**
 * Mark a complete rich-markdown string as trusted raw input.
 *
 * Unlike the `rich\`…\`` tag, this does not escape Markdown/HTML syntax. Use it only when the
 * whole string is produced by a trusted serializer; interpolate untrusted values through the
 * safe `rich` tag instead.
 */
export function rawRich(markdown: string, options: RichOptions = {}): RichString {
	return new RichString(markdown, options);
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

function markdownFromRichValue(value: RichString): string {
	const richMessage = value.toInputRichMessage();
	if (richMessage.blocks !== undefined)
		throw new TypeError(
			"Structured rich blocks cannot be interpolated into Markdown rich content; use blocks([...]) instead.",
		);
	return richMessage.markdown ?? "";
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
	if (value instanceof RichBlockNode || value instanceof StructuredRichMessage)
		throw new TypeError(
			"Structured rich blocks cannot be interpolated into Markdown rich content; use blocks([...]) instead.",
		);
	if (value instanceof RichString) return markdownFromRichValue(value);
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
	if (content instanceof RichBlockNode || content instanceof StructuredRichMessage)
		throw new TypeError(
			"Structured rich blocks cannot be interpolated into Markdown rich content; use blocks([...]) instead.",
		);
	if (content instanceof RichString) return markdownFromRichValue(content);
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
 * **escaped** (shown verbatim — `#`/`*` are literal); Markdown structure comes from the Markdown
 * block helpers ({@link heading}, {@link list}, {@link markdownTable}, …) and inline runs from
 * reused `format` helpers. For native Telegram blocks use {@link blocks} instead.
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
 * Also callable with a Markdown block array — `rich([heading(1, t), markdownTable(rows)])` — or with options:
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

// --- Markdown block helpers (structured helpers are defined below) ---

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

/** Vertical cell alignment for {@link table}. */
export type TableValign = "top" | "middle" | "bottom";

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
 * A Markdown/GFM table. The first row is the header. Cells may contain **inline** formatting only.
 * `|` inside cell text is escaped automatically.
 *
 * @deprecated Use {@link table} for a native Telegram structured table. Keep this helper when
 * the Markdown rich-message dialect is explicitly desired.
 */
export function markdownTable(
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

/**
 * Text accepted by structured rich-message helpers.
 *
 * Telegram documents this as a string, an array of rich-text nodes, or one rich-text node. The
 * generated Bot API declarations currently model only the node variants, so the public helper
 * type keeps the documented string/array forms explicit.
 */
export type StructuredRichText = string | TelegramRichText | readonly StructuredRichText[];

/** Inline content accepted by structured block helpers. */
export type StructuredRichInline =
	| Stringable
	| FormattableString
	| StructuredRichText
	| null
	| undefined
	| false;

const asTelegramRichText = (value: StructuredRichText): TelegramRichText =>
	value as unknown as TelegramRichText;

function structuredTextToPlain(value: StructuredRichText): string {
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return value.map(structuredTextToPlain).join("");
	if (typeof value === "object" && value !== null && "text" in value) {
		return structuredTextToPlain((value as { text: StructuredRichText }).text);
	}
	return "";
}

type EntityRange = {
	entity: TelegramMessageEntity;
	start: number;
	end: number;
};

function richTextPart(parts: readonly StructuredRichText[]): StructuredRichText {
	const nonEmpty = parts.filter((part) => !(typeof part === "string" && part.length === 0));
	if (nonEmpty.length === 0) return "";
	if (nonEmpty.length === 1) return nonEmpty[0];
	return nonEmpty;
}

function wrapStructuredEntity(
	entity: TelegramMessageEntity,
	text: StructuredRichText,
): StructuredRichText {
	const nested = asTelegramRichText(text);
	switch (entity.type) {
		case "bold":
			return asTelegramRichText({ type: "bold", text: nested } as unknown as TelegramRichText);
		case "italic":
			return asTelegramRichText({ type: "italic", text: nested } as unknown as TelegramRichText);
		case "underline":
			return asTelegramRichText({ type: "underline", text: nested } as unknown as TelegramRichText);
		case "strikethrough":
			return asTelegramRichText({ type: "strikethrough", text: nested } as unknown as TelegramRichText);
		case "spoiler":
			return asTelegramRichText({ type: "spoiler", text: nested } as unknown as TelegramRichText);
		case "code":
			return asTelegramRichText({ type: "code", text: nested } as unknown as TelegramRichText);
		case "text_link":
			return asTelegramRichText({ type: "url", text: nested, url: entity.url } as unknown as TelegramRichText);
		case "url":
			return asTelegramRichText({
				type: "url",
				text: nested,
				url: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "text_mention":
			return asTelegramRichText({
				type: "text_mention",
				text: nested,
				user: entity.user,
			} as unknown as TelegramRichText);
		case "custom_emoji":
			return asTelegramRichText({
				type: "custom_emoji",
				custom_emoji_id: entity.custom_emoji_id,
				alternative_text: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "date_time":
			return asTelegramRichText({
				type: "date_time",
				text: nested,
				unix_time: entity.unix_time,
				date_time_format: entity.date_time_format ?? "",
			} as unknown as TelegramRichText);
		case "email":
			return asTelegramRichText({
				type: "email_address",
				text: nested,
				email_address: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "phone_number":
			return asTelegramRichText({
				type: "phone_number",
				text: nested,
				phone_number: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "mention":
			return asTelegramRichText({
				type: "mention",
				text: nested,
				username: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "hashtag":
			return asTelegramRichText({
				type: "hashtag",
				text: nested,
				hashtag: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "cashtag":
			return asTelegramRichText({
				type: "cashtag",
				text: nested,
				cashtag: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		case "bot_command":
			return asTelegramRichText({
				type: "bot_command",
				text: nested,
				bot_command: structuredTextToPlain(text),
			} as unknown as TelegramRichText);
		default:
			// Block-only entities do not belong inside a table cell. Preserve their text rather than
			// silently inventing a different inline representation.
			return text;
	}
}

/** Convert the existing `format` entity representation to Telegram's recursive rich-text tree. */
function formattableToStructuredText(value: FormattableString): StructuredRichText {
	const entities: EntityRange[] = value.entities
		.filter((entity) => entity.length > 0)
		.map((entity) => ({
			entity,
			start: Math.max(0, entity.offset),
			end: Math.min(value.text.length, entity.offset + entity.length),
		}))
		.filter((range) => range.end > range.start)
		.sort((a, b) => a.start - b.start || b.end - a.end);

	const renderRange = (start: number, end: number, scoped: EntityRange[]): StructuredRichText => {
		const parts: StructuredRichText[] = [];
		let cursor = start;
		while (cursor < end) {
			const opening = scoped
				.filter((range) => range.start === cursor && range.end <= end)
				.sort((a, b) => b.end - a.end)[0];
			if (opening) {
				const nested = scoped.filter(
					(range) =>
						range !== opening &&
						range.start >= opening.start &&
						range.end <= opening.end,
				);
				parts.push(
					wrapStructuredEntity(
						opening.entity,
						renderRange(opening.start, opening.end, nested),
					),
				);
				cursor = opening.end;
				continue;
			}

			const nextStart = scoped
				.filter((range) => range.start > cursor && range.start < end)
				.reduce((next, range) => Math.min(next, range.start), end);
			parts.push(value.text.slice(cursor, nextStart));
			cursor = nextStart;
		}
		return richTextPart(parts);
	};

	return renderRange(0, value.text.length, entities);
}

function toStructuredRichText(value: StructuredRichInline): StructuredRichText {
	if (value == null || value === false) return "";
	if (value instanceof FormattableString) return formattableToStructuredText(value);
	if (value instanceof RichString) {
		const richMessage = value.toInputRichMessage();
		if (richMessage.blocks !== undefined)
			throw new TypeError(
				"Structured rich blocks cannot contain nested structured blocks; use blocks([...]) for block composition.",
			);
		throw new TypeError(
				"Structured rich blocks cannot contain Markdown RichString values; use format helpers or a structured inline value instead.",
			);
	}
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return richTextPart(value.map(toStructuredRichText));
	if (typeof value === "object" && value !== null && "type" in value)
		return value as TelegramRichText;
	return String(value);
}

/** A structured block which can be sent on its own or composed with `blocks([...])`. */
export class RichBlockNode {
	constructor(public readonly block: TelegramInputRichBlock) {}

	get [RICH_STRING](): true {
		return true;
	}

	toInputRichBlock(): TelegramInputRichBlock {
		return this.block;
	}

	toInputRichMessage(): TelegramInputRichMessage {
		return { blocks: [this.block] };
	}

	toString(): string {
		return JSON.stringify(this.toInputRichMessage());
	}

	toJSON(): TelegramInputRichMessage {
		return this.toInputRichMessage();
	}
}

export type StructuredRichBlockInput = RichBlockNode | TelegramInputRichBlock;

/** A complete structured rich message. */
export class StructuredRichMessage {
	constructor(
		public readonly items: readonly StructuredRichBlockInput[],
		public readonly options: RichOptions = {},
	) {}

	get [RICH_STRING](): true {
		return true;
	}

	toInputRichMessage(): TelegramInputRichMessage {
		return {
			blocks: this.items.map((item) =>
				item instanceof RichBlockNode ? item.toInputRichBlock() : item,
			),
			...(this.options.isRtl ? { is_rtl: true } : {}),
			...(this.options.skipEntityDetection ? { skip_entity_detection: true } : {}),
		};
	}

	toString(): string {
		return JSON.stringify(this.toInputRichMessage());
	}

	toJSON(): TelegramInputRichMessage {
		return this.toInputRichMessage();
	}
}

export interface TableCellOptions {
	/** Mark this cell as a header. The first row is inferred as headers by default. */
	header?: boolean;
	/** Number of columns occupied by this cell. */
	colSpan?: number;
	/** Number of rows occupied by this cell. */
	rowSpan?: number;
	align?: TableAlign;
	valign?: TableValign;
}

export class TableCell {
	constructor(
		public readonly content: StructuredRichInline,
		public readonly options: TableCellOptions = {},
	) {}

	toInputRichTableCell(defaults: {
		align: TableAlign;
		valign: TableValign;
		header: boolean;
	}): TelegramRichBlockTableCell {
		const { colSpan, rowSpan, header, align, valign } = this.options;
		for (const [name, span] of [
			["colSpan", colSpan],
			["rowSpan", rowSpan],
		] as const) {
			if (span !== undefined && (!Number.isInteger(span) || span < 1))
				throw new RangeError(`${name} must be a positive integer`);
		}
		const text =
			this.content == null || this.content === false
				? undefined
				: asTelegramRichText(toStructuredRichText(this.content));
		return {
			...(text === undefined ? {} : { text }),
			...(header ?? defaults.header ? { is_header: true } : {}),
			...(colSpan && colSpan > 1 ? { colspan: colSpan } : {}),
			...(rowSpan && rowSpan > 1 ? { rowspan: rowSpan } : {}),
			align: align ?? defaults.align,
			valign: valign ?? defaults.valign,
		};
	}
}

export function cell(content: StructuredRichInline, options: TableCellOptions = {}): TableCell {
	return new TableCell(content, options);
}

/** A table row. Omit cells covered by a previous row-spanning cell. */
export type StructuredTableRow = readonly (StructuredRichInline | TableCell)[];

export interface StructuredTableOptions {
	bordered?: boolean;
	striped?: boolean;
	compact?: boolean;
	caption?: StructuredRichInline;
	align?: TableAlign | readonly TableAlign[];
	valign?: TableValign | readonly TableValign[];
	/** Defaults to the first row. Set `false` when the table has no header row. */
	header?: boolean;
}

export interface StructuredTableConfig extends StructuredTableOptions {
	rows: readonly StructuredTableRow[];
}

function columnOption<T>(value: T | readonly T[] | undefined, index: number, fallback: T): T {
	if (Array.isArray(value)) return value[index] ?? fallback;
	return (value as T | undefined) ?? fallback;
}

function structuredTable(config: StructuredTableConfig): RichBlockNode {
	if (config.rows.length === 0) throw new RangeError("table() requires at least one row");
	if (config.rows.some((row) => row.length === 0))
		throw new RangeError("table() requires every row to contain at least one cell");
	const defaults = {
		align: "left" as TableAlign,
		valign: "top" as TableValign,
		header: config.header !== false,
	};
	// Keep a logical occupancy grid so per-column alignment remains correct when a previous row
	// contains a row-spanning cell. The API accepts ragged rows precisely because spans account for
	// the missing cells in subsequent rows.
	const occupied = new Set<string>();
	const slot = (row: number, column: number) => `${row}:${column}`;
	const cells = config.rows.map((row, rowIndex) => {
		let nextColumn = 0;
		return row.reduce<TelegramRichBlockTableCell[]>((result, value) => {
			while (occupied.has(slot(rowIndex, nextColumn))) nextColumn++;
			const tableCell = value instanceof TableCell ? value : new TableCell(value);
			const output = tableCell.toInputRichTableCell({
				align: columnOption(config.align, nextColumn, defaults.align),
				valign: columnOption(config.valign, nextColumn, defaults.valign),
				header: defaults.header && rowIndex === 0,
			});
			const colspan = tableCell.options.colSpan ?? 1;
			const rowspan = tableCell.options.rowSpan ?? 1;
			for (let rowOffset = 0; rowOffset < rowspan; rowOffset++) {
				for (let columnOffset = 0; columnOffset < colspan; columnOffset++) {
					const cellSlot = slot(rowIndex + rowOffset, nextColumn + columnOffset);
					if (occupied.has(cellSlot))
						throw new RangeError("table cell spans overlap an existing cell");
					occupied.add(cellSlot);
				}
			}
			result.push(output);
			nextColumn += colspan;
			return result;
		}, []);
	});
	const tableBlock: TelegramInputRichBlockTable = {
		type: "table",
		cells,
		...(config.bordered ? { is_bordered: true } : {}),
		...(config.striped ? { is_striped: true } : {}),
		...(config.compact ? { is_compact: true } : {}),
		...(config.caption == null || config.caption === false
			? {}
			: { caption: asTelegramRichText(toStructuredRichText(config.caption)) }),
	};
	return new RichBlockNode(tableBlock);
}

/** Native Telegram structured table. The first row is a header by default. */
export function table(
	rows: readonly StructuredTableRow[],
	options?: StructuredTableOptions,
): RichBlockNode;
export function table(config: StructuredTableConfig): RichBlockNode;
export function table(
	first: readonly StructuredTableRow[] | StructuredTableConfig,
	options: StructuredTableOptions = {},
): RichBlockNode {
	if (Array.isArray(first)) return structuredTable({ ...options, rows: first });
	return structuredTable(first as StructuredTableConfig);
}

function structuredHeading(
	level: 1 | 2 | 3 | 4 | 5 | 6,
	content: StructuredRichInline,
): RichBlockNode {
	return new RichBlockNode({
		type: "heading",
		size: level,
		text: asTelegramRichText(toStructuredRichText(content)),
	});
}

function structuredParagraph(content: StructuredRichInline): RichBlockNode {
	return new RichBlockNode({
		type: "paragraph",
		text: asTelegramRichText(toStructuredRichText(content)),
	});
}

/** Wrap a raw Bot API block when a newly added Telegram block has no dedicated helper yet. */
function structuredRaw(block: TelegramInputRichBlock): RichBlockNode {
	return new RichBlockNode(block);
}

/** Compose native structured blocks. A single block node is also directly sendable. */
export function blocks(
	items: readonly StructuredRichBlockInput[],
	options: RichOptions = {},
): StructuredRichMessage {
	return new StructuredRichMessage(items, options);
}

const structuredTableHelper = table;
const structuredCellHelper = cell;

export namespace blocks {
	export const table = structuredTableHelper;
	export const cell = structuredCellHelper;
	export const heading = structuredHeading;
	export const paragraph = structuredParagraph;
	export const raw = structuredRaw;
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
