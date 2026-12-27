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
	TelegramCopyTextButton,
	TelegramDisabledButton,
	TelegramInputFile,
	TelegramInputMediaAnimation,
	TelegramInputMediaAudio,
	TelegramInputMediaDocument,
	TelegramInputMediaPhoto,
	TelegramInputMediaVideo,
	TelegramInputMediaVoiceNote,
	TelegramInputRichBlock,
	TelegramInputRichBlockButtons,
	TelegramInputRichBlockButtonsAlign,
	TelegramInputRichBlockListItem,
	TelegramInputRichBlockListItemType,
	TelegramInputRichBlockMap,
	TelegramInputRichBlockTable,
	TelegramInputRichMessage,
	TelegramLocation,
	TelegramLoginUrl,
	TelegramMessageEntity,
	TelegramRichBlockCaption,
	TelegramRichBlockTableCell,
	TelegramRichMessageButton,
	TelegramRichText,
	TelegramSwitchInlineQueryChosenChat,
	TelegramUser,
	TelegramWebAppInfo,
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
		let opening = opensAt.get(e.offset);
		if (!opening) {
			opening = [];
			opensAt.set(e.offset, opening);
		}
		opening.push(e);
		const end = e.offset + e.length;
		let closing = closesAt.get(end);
		if (!closing) {
			closing = [];
			closesAt.set(end, closing);
		}
		closing.push(e);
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
	caption?: RichInline;
}
function mediaToken(item: RichMedia): string {
	const captionText = item.caption == null || item.caption === false ? "" : renderInline(item.caption);
	return `![](${item.url}${captionText ? ` "${captionText.replace(/"/g, '\\"')}"` : ""})`;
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
		case "ton_address":
			return { type: "ton_address", text: nested, address: structuredTextToPlain(text) };
		case "bank_card_number":
			return { type: "bank_card_number", text: nested, bank_card_number: structuredTextToPlain(text) };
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
		validateStructuredRichMessage([this]);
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
		validateStructuredRichMessage(this.items);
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
	let columnCount = 0;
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
			columnCount = Math.max(columnCount, nextColumn);
			return result;
		}, []);
	});
	if (columnCount > 20) throw new RangeError("table() supports at most 20 columns");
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

/** A caption shared by native media, map, collage, and slideshow blocks. */
export interface StructuredRichBlockCaptionOptions {
	credit?: StructuredRichInline;
}

export function caption(
	text: StructuredRichInline,
	options: StructuredRichBlockCaptionOptions = {},
): TelegramRichBlockCaption {
	return {
		text: asTelegramRichText(toStructuredRichText(text)),
		...(options.credit == null || options.credit === false
			? {}
			: { credit: asTelegramRichText(toStructuredRichText(options.credit)) }),
	};
}

function structuredInlineText(content: StructuredRichInline): TelegramRichText {
	return asTelegramRichText(toStructuredRichText(content));
}

// --- Native rich-text builders ---------------------------------------------------------------

function structuredBold(content: StructuredRichInline): TelegramRichText {
	return { type: "bold", text: structuredInlineText(content) };
}

function structuredItalic(content: StructuredRichInline): TelegramRichText {
	return { type: "italic", text: structuredInlineText(content) };
}

function structuredUnderline(content: StructuredRichInline): TelegramRichText {
	return { type: "underline", text: structuredInlineText(content) };
}

function structuredStrikethrough(content: StructuredRichInline): TelegramRichText {
	return { type: "strikethrough", text: structuredInlineText(content) };
}

function structuredSpoiler(content: StructuredRichInline): TelegramRichText {
	return { type: "spoiler", text: structuredInlineText(content) };
}

function structuredDateTime(
	content: StructuredRichInline,
	unixTime: number,
	dateTimeFormat = "",
): TelegramRichText {
	return {
		type: "date_time",
		text: structuredInlineText(content),
		unix_time: unixTime,
		date_time_format: dateTimeFormat,
	};
}

function structuredTextMention(content: StructuredRichInline, user: TelegramUser): TelegramRichText {
	return { type: "text_mention", text: structuredInlineText(content), user };
}

function structuredSubscript(content: StructuredRichInline): TelegramRichText {
	return { type: "subscript", text: structuredInlineText(content) };
}

function structuredSuperscript(content: StructuredRichInline): TelegramRichText {
	return { type: "superscript", text: structuredInlineText(content) };
}

function structuredMarked(content: StructuredRichInline): TelegramRichText {
	return { type: "marked", text: structuredInlineText(content) };
}

function structuredCode(content: StructuredRichInline): TelegramRichText {
	return { type: "code", text: structuredInlineText(content) };
}

function structuredCustomEmoji(alternativeText: string, customEmojiId: string): TelegramRichText {
	return { type: "custom_emoji", alternative_text: alternativeText, custom_emoji_id: customEmojiId };
}

function structuredInlineMath(expression: string): TelegramRichText {
	return { type: "mathematical_expression", expression };
}

function structuredUrl(content: StructuredRichInline, url: string): TelegramRichText {
	return { type: "url", text: structuredInlineText(content), url };
}

/** A TON blockchain address with explicitly formatted display text. */
function structuredTonAddress(content: StructuredRichInline, address: string): TelegramRichText {
	return { type: "ton_address", text: structuredInlineText(content), address };
}

function structuredEmail(content: StructuredRichInline, emailAddress: string): TelegramRichText {
	return { type: "email_address", text: structuredInlineText(content), email_address: emailAddress };
}

function structuredPhoneNumber(content: StructuredRichInline, phoneNumber: string): TelegramRichText {
	return { type: "phone_number", text: structuredInlineText(content), phone_number: phoneNumber };
}

function structuredBankCardNumber(content: StructuredRichInline, bankCardNumber: string): TelegramRichText {
	return {
		type: "bank_card_number",
		text: structuredInlineText(content),
		bank_card_number: bankCardNumber,
	};
}

function structuredMention(content: StructuredRichInline, username: string): TelegramRichText {
	return { type: "mention", text: structuredInlineText(content), username };
}

function structuredHashtag(content: StructuredRichInline, hashtag: string): TelegramRichText {
	return { type: "hashtag", text: structuredInlineText(content), hashtag };
}

function structuredCashtag(content: StructuredRichInline, cashtag: string): TelegramRichText {
	return { type: "cashtag", text: structuredInlineText(content), cashtag };
}

function structuredBotCommand(content: StructuredRichInline, botCommand: string): TelegramRichText {
	return { type: "bot_command", text: structuredInlineText(content), bot_command: botCommand };
}

function structuredInlineAnchor(name: string): TelegramRichText {
	return { type: "anchor", name };
}

function structuredAnchorLink(content: StructuredRichInline, anchorName: string): TelegramRichText {
	return { type: "anchor_link", text: structuredInlineText(content), anchor_name: anchorName };
}

function structuredReference(content: StructuredRichInline, name: string): TelegramRichText {
	return { type: "reference", text: structuredInlineText(content), name };
}

function structuredReferenceLink(content: StructuredRichInline, referenceName: string): TelegramRichText {
	return {
		type: "reference_link",
		text: structuredInlineText(content),
		reference_name: referenceName,
	};
}

// --- Native block builders -------------------------------------------------------------------

function structuredPreformatted(
	content: StructuredRichInline,
	language?: string,
): RichBlockNode {
	return new RichBlockNode({
		type: "pre",
		text: structuredInlineText(content),
		...(language === undefined ? {} : { language }),
	});
}

function structuredFooter(content: StructuredRichInline): RichBlockNode {
	return new RichBlockNode({ type: "footer", text: structuredInlineText(content) });
}

function structuredDivider(): RichBlockNode {
	return new RichBlockNode({ type: "divider" });
}

function structuredMathBlock(expression: string): RichBlockNode {
	return new RichBlockNode({ type: "mathematical_expression", expression });
}

function structuredBlockAnchor(name: string): RichBlockNode {
	return new RichBlockNode({ type: "anchor", name });
}

const NATIVE_BLOCK_TYPES = new Set<TelegramInputRichBlock["type"]>([
	"paragraph",
	"heading",
	"pre",
	"footer",
	"divider",
	"mathematical_expression",
	"anchor",
	"list",
	"blockquote",
	"expandable_blockquote",
	"pullquote",
	"collage",
	"slideshow",
	"table",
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

const MAX_RICH_TEXT_BYTES = 32_768;
const MAX_RICH_BLOCKS = 500;
const MAX_RICH_DEPTH = 16;
const MAX_RICH_MEDIA = 50;

interface RichValidationStats {
	textBytes: number;
	blocks: number;
	depth: number;
	media: number;
}

function utf8Length(value: string): number {
	return new TextEncoder().encode(value).byteLength;
}

function visitStructuredRichText(
	value: unknown,
	depth: number,
	stats: RichValidationStats,
): void {
	stats.depth = Math.max(stats.depth, depth);
	if (typeof value === "string") {
		stats.textBytes += utf8Length(value);
		return;
	}
	if (Array.isArray(value)) {
		for (const part of value) visitStructuredRichText(part, depth, stats);
		return;
	}
	if (value == null || typeof value !== "object") return;

	const node = value as Record<string, unknown>;
	if (node.type === "custom_emoji") {
		if (typeof node.alternative_text === "string")
			stats.textBytes += utf8Length(node.alternative_text);
		return;
	}
	if (node.type === "mathematical_expression" && typeof node.expression === "string") {
		stats.textBytes += utf8Length(node.expression);
		return;
	}
	if (node.type === "anchor") return;
	if (node.type === "button") {
		const button = node.button;
		if (button && typeof button === "object")
			visitStructuredRichText((button as Record<string, unknown>).text, depth + 1, stats);
		return;
	}
	if ("text" in node) visitStructuredRichText(node.text, depth + 1, stats);
}

function visitStructuredRichBlock(
	value: TelegramInputRichBlock,
	depth: number,
	stats: RichValidationStats,
): void {
	stats.blocks++;
	stats.depth = Math.max(stats.depth, depth);
	const block = value as unknown as Record<string, unknown>;
	const visitText = (text: unknown) => visitStructuredRichText(text, depth + 1, stats);
	const visitCaption = (captionValue: unknown) => {
		if (!captionValue || typeof captionValue !== "object") return;
		const captionObject = captionValue as Record<string, unknown>;
		visitText(captionObject.text);
		visitText(captionObject.credit);
	};
	const visitBlocks = (blocksValue: unknown, childDepth = depth + 1) => {
		if (!Array.isArray(blocksValue)) return;
		for (const child of blocksValue) {
			if (child && typeof child === "object" && "type" in child)
				visitStructuredRichBlock(child as TelegramInputRichBlock, childDepth, stats);
		}
	};

	switch (block.type) {
		case "paragraph":
		case "heading":
		case "pre":
		case "footer":
		case "thinking":
			visitText(block.text);
			break;
		case "mathematical_expression":
			if (typeof block.expression === "string") stats.textBytes += utf8Length(block.expression);
			break;
		case "blockquote":
		case "expandable_blockquote":
			visitBlocks(block.blocks);
			visitText(block.credit);
			break;
		case "pullquote":
			visitText(block.text);
			visitText(block.credit);
			break;
		case "list":
			if (Array.isArray(block.items)) {
				stats.blocks += block.items.length;
				for (const item of block.items) {
					if (item && typeof item === "object")
						visitBlocks((item as Record<string, unknown>).blocks, depth + 2);
				}
			}
			break;
		case "collage":
		case "slideshow":
			visitBlocks(block.blocks);
			visitCaption(block.caption);
			break;
		case "table":
			if (Array.isArray(block.cells)) {
				stats.blocks += block.cells.length;
				for (const row of block.cells) {
					if (!Array.isArray(row)) continue;
					for (const cellValue of row) {
						if (cellValue && typeof cellValue === "object")
							visitText((cellValue as Record<string, unknown>).text);
					}
				}
			}
			visitText(block.caption);
			break;
		case "details":
			visitText(block.summary);
			visitBlocks(block.blocks);
			break;
		case "map":
			visitCaption(block.caption);
			break;
		case "buttons":
			if (Array.isArray(block.buttons)) {
				for (const button of block.buttons) {
					if (button && typeof button === "object")
						visitText((button as Record<string, unknown>).text);
				}
			}
			break;
		case "animation":
		case "audio":
		case "document":
		case "photo":
		case "video":
		case "voice_note":
			stats.media++;
			visitCaption(block.caption);
			break;
	}
}

function validateStructuredRichMessage(items: readonly StructuredRichBlockInput[]): void {
	const stats: RichValidationStats = { textBytes: 0, blocks: 0, depth: 0, media: 0 };
	for (const item of items) {
		const block = item instanceof RichBlockNode ? item.toInputRichBlock() : item;
		visitStructuredRichBlock(block, 1, stats);
	}
	if (stats.textBytes > MAX_RICH_TEXT_BYTES)
		throw new RangeError(`rich message text exceeds ${MAX_RICH_TEXT_BYTES} UTF-8 bytes`);
	if (stats.blocks > MAX_RICH_BLOCKS)
		throw new RangeError(`rich message contains more than ${MAX_RICH_BLOCKS} blocks`);
	if (stats.depth > MAX_RICH_DEPTH)
		throw new RangeError(`rich message nesting exceeds ${MAX_RICH_DEPTH} levels`);
	if (stats.media > MAX_RICH_MEDIA)
		throw new RangeError(`rich message contains more than ${MAX_RICH_MEDIA} media attachments`);
}

function isNativeRichBlock(value: unknown): value is TelegramInputRichBlock {
	return (
		!!value &&
		typeof value === "object" &&
		"type" in value &&
		NATIVE_BLOCK_TYPES.has((value as { type?: unknown }).type as TelegramInputRichBlock["type"])
	);
}

export type NativeRichBlockContent =
	| StructuredRichInline
	| StructuredRichBlockInput
	| readonly StructuredRichBlockInput[];

function structuredBlockInput(value: StructuredRichBlockInput): TelegramInputRichBlock {
	return value instanceof RichBlockNode ? value.toInputRichBlock() : value;
}

function structuredBlockContent(content: NativeRichBlockContent): TelegramInputRichBlock[] {
	if (content instanceof RichBlockNode) return [content.toInputRichBlock()];
	if (isNativeRichBlock(content)) return [content];
	if (Array.isArray(content)) {
		if (content.length === 0) return [];
		if (content.every((item) => item instanceof RichBlockNode || isNativeRichBlock(item)))
			return content.map((item) => structuredBlockInput(item));
		return [structuredParagraph(content as StructuredRichInline).toInputRichBlock()];
	}
	return [structuredParagraph(content as StructuredRichInline).toInputRichBlock()];
}

function structuredBlockquote(
	content: NativeRichBlockContent,
	options: StructuredRichBlockCaptionOptions = {},
): RichBlockNode {
	return new RichBlockNode({
		type: "blockquote",
		blocks: structuredBlockContent(content),
		...(options.credit == null || options.credit === false
			? {}
			: { credit: structuredInlineText(options.credit) }),
	});
}

function structuredExpandableBlockquote(
	content: NativeRichBlockContent,
	options: StructuredRichBlockCaptionOptions = {},
): RichBlockNode {
	return new RichBlockNode({
		type: "expandable_blockquote",
		blocks: structuredBlockContent(content),
		...(options.credit == null || options.credit === false
			? {}
			: { credit: structuredInlineText(options.credit) }),
	});
}

function structuredPullQuote(
	content: StructuredRichInline,
	options: StructuredRichBlockCaptionOptions = {},
): RichBlockNode {
	return new RichBlockNode({
		type: "pullquote",
		text: structuredInlineText(content),
		...(options.credit == null || options.credit === false
			? {}
			: { credit: structuredInlineText(options.credit) }),
	});
}

export interface StructuredRichBlockGroupOptions extends StructuredRichBlockCaptionOptions {
	caption?: StructuredRichInline;
}

function structuredBlockCaption(options: StructuredRichBlockGroupOptions): TelegramRichBlockCaption | undefined {
	if (options.caption == null || options.caption === false) return undefined;
	return caption(options.caption, options);
}

function structuredCollage(
	content: readonly StructuredRichBlockInput[],
	options: StructuredRichBlockGroupOptions = {},
): RichBlockNode {
	const blockCaption = structuredBlockCaption(options);
	return new RichBlockNode({
		type: "collage",
		blocks: content.map(structuredBlockInput),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredSlideshow(
	content: readonly StructuredRichBlockInput[],
	options: StructuredRichBlockGroupOptions = {},
): RichBlockNode {
	const blockCaption = structuredBlockCaption(options);
	return new RichBlockNode({
		type: "slideshow",
		blocks: content.map(structuredBlockInput),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredDetails(
	summary: StructuredRichInline,
	content: NativeRichBlockContent,
	options: { open?: boolean } = {},
): RichBlockNode {
	return new RichBlockNode({
		type: "details",
		summary: structuredInlineText(summary),
		blocks: structuredBlockContent(content),
		...(options.open ? { is_open: true } : {}),
	});
}

export interface StructuredMapOptions extends StructuredRichBlockCaptionOptions {
	zoom?: number;
	width?: number;
	height?: number;
	caption?: StructuredRichInline;
}

function structuredMap(
	location: TelegramLocation,
	options?: StructuredMapOptions,
): RichBlockNode;
function structuredMap(
	latitude: number,
	longitude: number,
	options?: StructuredMapOptions,
): RichBlockNode;
function structuredMap(
	first: TelegramLocation | number,
	second: StructuredMapOptions | number = {},
	maybeOptions: StructuredMapOptions = {},
): RichBlockNode {
	const location = typeof first === "number" ? { latitude: first, longitude: second as number } : first;
	const options = typeof first === "number" ? maybeOptions : (second as StructuredMapOptions);
	if (!Number.isFinite(location.latitude) || location.latitude < -90 || location.latitude > 90)
		throw new RangeError("map latitude must be between -90 and 90");
	if (!Number.isFinite(location.longitude) || location.longitude < -180 || location.longitude > 180)
		throw new RangeError("map longitude must be between -180 and 180");
	if (
		options.zoom !== undefined &&
		(!Number.isInteger(options.zoom) || options.zoom < 0 || options.zoom > 24)
	)
		throw new RangeError("map zoom must be between 0 and 24");
	for (const [name, value] of [["width", options.width], ["height", options.height]] as const) {
		if (value !== undefined && (!Number.isInteger(value) || value < 0 || value > 10000))
			throw new RangeError(`map ${name} must be between 0 and 10000`);
	}
	if (
		options.width !== undefined &&
		options.height !== undefined &&
		(options.width + options.height > 10000 ||
			(options.width > 0 && options.height > 0 &&
				Math.max(options.width / options.height, options.height / options.width) > 20))
	)
		throw new RangeError("map width and height exceed Telegram's 10000 total / 20:1 ratio limit");
	const blockCaption = structuredBlockCaption(options);
	const block: TelegramInputRichBlockMap = {
		type: "map",
		location,
		...(options.zoom === undefined ? {} : { zoom: options.zoom }),
		...(options.width === undefined ? {} : { width: options.width }),
		...(options.height === undefined ? {} : { height: options.height }),
		...(blockCaption ? { caption: blockCaption } : {}),
	};
	return new RichBlockNode(block);
}

export interface StructuredListItemOptions {
	hasCheckbox?: boolean;
	isChecked?: boolean;
	value?: number;
	type?: TelegramInputRichBlockListItemType;
}

export interface StructuredListItemConfig extends StructuredListItemOptions {
	content: NativeRichBlockContent;
}

export type StructuredListItemInput =
	| StructuredListItemConfig
	| TelegramInputRichBlockListItem
	| NativeRichBlockContent;

export function listItem(
	content: NativeRichBlockContent,
	options: StructuredListItemOptions = {},
): StructuredListItemConfig {
	return { content, ...options };
}

function isListItemConfig(value: unknown): value is StructuredListItemConfig {
	return !!value && typeof value === "object" && "content" in value;
}

function isInputListItem(value: unknown): value is TelegramInputRichBlockListItem {
	return !!value && typeof value === "object" && "blocks" in value && Array.isArray(value.blocks);
}

function structuredListItem(item: StructuredListItemInput): TelegramInputRichBlockListItem {
	if (isListItemConfig(item)) {
		const { content, hasCheckbox, isChecked, value, type } = item;
		return {
			blocks: structuredBlockContent(content),
			...(hasCheckbox || isChecked ? { has_checkbox: true } : {}),
			...(isChecked ? { is_checked: true } : {}),
			...(value === undefined ? {} : { value }),
			...(type === undefined ? {} : { type }),
		};
	}
	if (isInputListItem(item) && !isNativeRichBlock(item)) return item;
	return { blocks: structuredBlockContent(item as NativeRichBlockContent) };
}

function structuredList(items: readonly StructuredListItemInput[]): RichBlockNode {
	return new RichBlockNode({ type: "list", items: items.map(structuredListItem) });
}

export interface StructuredOrderedListOptions {
	start?: number;
	type?: TelegramInputRichBlockListItemType;
}

function structuredOrderedList(
	items: readonly StructuredListItemInput[],
	options: StructuredOrderedListOptions = {},
): RichBlockNode {
	const start = options.start ?? 1;
	return new RichBlockNode({
		type: "list",
		items: items.map((item, index) => {
			const normalized = structuredListItem(item);
			return {
				...normalized,
				...(normalized.value === undefined ? { value: start + index } : {}),
				...(normalized.type === undefined && options.type ? { type: options.type } : {}),
			};
		}),
	});
}

export interface StructuredTaskListItem {
	content: NativeRichBlockContent;
	done?: boolean;
}

function structuredTaskList(
	items: readonly (StructuredListItemInput | StructuredTaskListItem)[],
): RichBlockNode {
	return new RichBlockNode({
		type: "list",
		items: items.map((item) => {
			if (isListItemConfig(item) && "done" in item) {
				const { content, done } = item as StructuredTaskListItem;
				return structuredListItem({ content, hasCheckbox: true, isChecked: done });
			}
			const normalized = structuredListItem(item as StructuredListItemInput);
			return { ...normalized, has_checkbox: true };
		}),
	});
}

function structuredButton(
	label: StructuredRichInline,
	action: RichButtonAction,
	options: { style?: RichButtonStyle } = {},
): TelegramRichMessageButton {
	const result: TelegramRichMessageButton = {
		text: structuredInlineText(label),
		...(options.style ? { style: options.style } : {}),
	};
	switch (action.type) {
		case "url":
			result.url = action.url;
			break;
		case "callback_data":
			result.callback_data = action.data;
			break;
		case "web_app": {
			const webApp: TelegramWebAppInfo = { url: action.url };
			result.web_app = webApp;
			break;
		}
		case "login_url": {
			const loginUrl: TelegramLoginUrl = {
				url: action.url,
				...(action.forwardText === undefined ? {} : { forward_text: action.forwardText }),
				...(action.requestWriteAccess ? { request_write_access: true } : {}),
			};
			result.login_url = loginUrl;
			break;
		}
		case "switch_inline_query":
			result.switch_inline_query = action.query;
			break;
		case "switch_inline_query_current_chat":
			result.switch_inline_query_current_chat = action.query;
			break;
		case "switch_inline_query_chosen_chat": {
			const chosenChat: TelegramSwitchInlineQueryChosenChat = {
				...(action.query === undefined ? {} : { query: action.query }),
				...(action.allowUserChats ? { allow_user_chats: true } : {}),
				...(action.allowBotChats ? { allow_bot_chats: true } : {}),
				...(action.allowGroupChats ? { allow_group_chats: true } : {}),
				...(action.allowChannelChats ? { allow_channel_chats: true } : {}),
			};
			result.switch_inline_query_chosen_chat = chosenChat;
			break;
		}
		case "copy_text": {
			const copyText: TelegramCopyTextButton = { text: action.text };
			result.copy_text = copyText;
			break;
		}
		case "disabled": {
			const disabled: TelegramDisabledButton = {};
			result.disabled = disabled;
			break;
		}
	}
	validateStructuredButton(result);
	return result;
}

const RICH_BUTTON_ACTION_FIELDS = [
	"url",
	"callback_data",
	"web_app",
	"login_url",
	"switch_inline_query",
	"switch_inline_query_current_chat",
	"switch_inline_query_chosen_chat",
	"copy_text",
	"disabled",
] as const;

function validateStructuredButtonText(value: unknown): void {
	if (typeof value === "string") return;
	if (Array.isArray(value)) {
		for (const part of value) validateStructuredButtonText(part);
		return;
	}
	if (value == null || typeof value !== "object")
		throw new TypeError("rich button text must be plain text, custom emoji, or date-time text");
	const node = value as Record<string, unknown>;
	if (node.type === "custom_emoji") return;
	if (node.type === "date_time") {
		validateStructuredButtonText(node.text);
		return;
	}
	throw new TypeError("rich button text must be plain text, custom emoji, or date-time text");
}

function validateStructuredButton(button: TelegramRichMessageButton): void {
	validateStructuredButtonText(button.text);
	const actionCount = RICH_BUTTON_ACTION_FIELDS.filter((field) => button[field] !== undefined).length;
	if (actionCount !== 1) throw new TypeError("rich button must contain exactly one action");
	if (button.style === "link" && button.callback_data === undefined)
		throw new TypeError('rich button style "link" is allowed only for callback_data actions');
	if (
		button.callback_data !== undefined &&
		(utf8Length(button.callback_data) < 1 || utf8Length(button.callback_data) > 64)
	)
		throw new RangeError("rich button callback_data must contain between 1 and 64 UTF-8 bytes");
	if (
		button.copy_text !== undefined &&
		([...button.copy_text.text].length < 1 || [...button.copy_text.text].length > 256)
	)
		throw new RangeError("rich button copy_text must contain between 1 and 256 characters");
}

function structuredButtonRow(
	buttons: readonly TelegramRichMessageButton[],
	options: { align?: TelegramInputRichBlockButtonsAlign } = {},
): RichBlockNode {
	if (buttons.length < 1 || buttons.length > 8)
		throw new RangeError("buttonRow() requires between 1 and 8 buttons");
	for (const button of buttons) validateStructuredButton(button);
	const block: TelegramInputRichBlockButtons = {
		type: "buttons",
		buttons: [...buttons],
		...(options.align ? { align: options.align } : {}),
	};
	return new RichBlockNode(block);
}

function structuredButtonText(button: TelegramRichMessageButton): TelegramRichText;
function structuredButtonText(
	label: StructuredRichInline,
	action: RichButtonAction,
	options?: { style?: RichButtonStyle },
): TelegramRichText;
function structuredButtonText(
	first: TelegramRichMessageButton | StructuredRichInline,
	action?: RichButtonAction,
	options?: { style?: RichButtonStyle },
): TelegramRichText {
	const button =
		action === undefined
			? (first as TelegramRichMessageButton)
			: structuredButton(first as StructuredRichInline, action, options);
	validateStructuredButton(button);
	return { type: "button", button };
}

/** A Telegram file id/URL or a new `Blob`/`File` upload. */
export type StructuredMediaSource = string | TelegramInputFile;

export interface StructuredMediaBlockOptions extends StructuredRichBlockCaptionOptions {
	caption?: StructuredRichInline;
}

function structuredMediaCaption(options: StructuredMediaBlockOptions): TelegramRichBlockCaption | undefined {
	if (options.caption == null || options.caption === false) return undefined;
	return caption(options.caption, options);
}

function normalizeStructuredMedia<T extends { type: string; media: unknown }>(
	type: T["type"],
	media: T | StructuredMediaSource,
): T {
	// `Blob`/`File` also expose a `.type` MIME field. Check for the required
	// `media` member as well, otherwise a direct upload is mistaken for a
	// complete InputMedia object and gets serialized as `photo: File` instead of
	// `photo: { type: "photo", media: File }`.
	if (
		typeof media === "object" &&
		media !== null &&
		"type" in media &&
		"media" in media
	)
		return media as T;
	return { type, media } as T;
}

function structuredAnimation(
	media: TelegramInputMediaAnimation | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "animation",
		animation: normalizeStructuredMedia("animation", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredAudio(
	media: TelegramInputMediaAudio | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "audio",
		audio: normalizeStructuredMedia("audio", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredDocument(
	media: TelegramInputMediaDocument | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "document",
		document: normalizeStructuredMedia("document", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredPhoto(
	media: TelegramInputMediaPhoto | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "photo",
		photo: normalizeStructuredMedia("photo", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredVideo(
	media: TelegramInputMediaVideo | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "video",
		video: normalizeStructuredMedia("video", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredVoiceNote(
	media: TelegramInputMediaVoiceNote | StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	const blockCaption = structuredMediaCaption(options);
	return new RichBlockNode({
		type: "voice_note",
		voice_note: normalizeStructuredMedia("voice_note", media),
		...(blockCaption ? { caption: blockCaption } : {}),
	});
}

function structuredMedia(
	type: "animation",
	media: TelegramInputMediaAnimation | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "audio",
	media: TelegramInputMediaAudio | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "document",
	media: TelegramInputMediaDocument | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "photo",
	media: TelegramInputMediaPhoto | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "video",
	media: TelegramInputMediaVideo | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "voice_note",
	media: TelegramInputMediaVoiceNote | StructuredMediaSource,
	options?: StructuredMediaBlockOptions,
): RichBlockNode;
function structuredMedia(
	type: "animation" | "audio" | "document" | "photo" | "video" | "voice_note",
	media:
		| TelegramInputMediaAnimation
		| TelegramInputMediaAudio
		| TelegramInputMediaDocument
		| TelegramInputMediaPhoto
		| TelegramInputMediaVideo
		| TelegramInputMediaVoiceNote
		| StructuredMediaSource,
	options: StructuredMediaBlockOptions = {},
): RichBlockNode {
	switch (type) {
		case "animation":
			return structuredAnimation(media as TelegramInputMediaAnimation | StructuredMediaSource, options);
		case "audio":
			return structuredAudio(media as TelegramInputMediaAudio | StructuredMediaSource, options);
		case "document":
			return structuredDocument(media as TelegramInputMediaDocument | StructuredMediaSource, options);
		case "photo":
			return structuredPhoto(media as TelegramInputMediaPhoto | StructuredMediaSource, options);
		case "video":
			return structuredVideo(media as TelegramInputMediaVideo | StructuredMediaSource, options);
		case "voice_note":
			return structuredVoiceNote(media as TelegramInputMediaVoiceNote | StructuredMediaSource, options);
	}
}

function structuredThinking(content: StructuredRichInline): RichBlockNode {
	return new RichBlockNode({ type: "thinking", text: structuredInlineText(content) });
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
const structuredListItemHelper = listItem;
const structuredCaptionHelper = caption;

export namespace blocks {
	export const table = structuredTableHelper;
	export const cell = structuredCellHelper;
	export const heading = structuredHeading;
	export const h1 = (content: StructuredRichInline) => structuredHeading(1, content);
	export const h2 = (content: StructuredRichInline) => structuredHeading(2, content);
	export const h3 = (content: StructuredRichInline) => structuredHeading(3, content);
	export const h4 = (content: StructuredRichInline) => structuredHeading(4, content);
	export const h5 = (content: StructuredRichInline) => structuredHeading(5, content);
	export const h6 = (content: StructuredRichInline) => structuredHeading(6, content);
	export const paragraph = structuredParagraph;
	export const pre = structuredPreformatted;
	export const preformatted = structuredPreformatted;
	export const codeBlock = structuredPreformatted;
	export const footer = structuredFooter;
	export const divider = structuredDivider;
	export const hr = structuredDivider;
	export const mathBlock = structuredMathBlock;
	export const math = structuredInlineMath;
	export const anchor = structuredBlockAnchor;
	export const inlineAnchor = structuredInlineAnchor;
	export const anchorLink = structuredAnchorLink;
	export const list = structuredList;
	export const listItem = structuredListItemHelper;
	export const orderedList = structuredOrderedList;
	export const taskList = structuredTaskList;
	export const blockquote = structuredBlockquote;
	export const quote = structuredBlockquote;
	export const expandableBlockquote = structuredExpandableBlockquote;
	export const expandableQuote = structuredExpandableBlockquote;
	export const pullQuote = structuredPullQuote;
	export const pullquote = structuredPullQuote;
	export const collage = structuredCollage;
	export const slideshow = structuredSlideshow;
	export const details = structuredDetails;
	export const map = structuredMap;
	export const caption = structuredCaptionHelper;
	export const animation = structuredAnimation;
	export const audio = structuredAudio;
	export const document = structuredDocument;
	export const photo = structuredPhoto;
	export const video = structuredVideo;
	export const voiceNote = structuredVoiceNote;
	export const voice = structuredVoiceNote;
	export const media = structuredMedia;
	export const thinking = structuredThinking;
	export const button = structuredButton;
	export const buttonRow = structuredButtonRow;
	export const buttonText = structuredButtonText;
	export const bold = structuredBold;
	export const italic = structuredItalic;
	export const underline = structuredUnderline;
	export const strikethrough = structuredStrikethrough;
	export const spoiler = structuredSpoiler;
	export const code = structuredCode;
	export const marked = structuredMarked;
	export const subscript = structuredSubscript;
	export const superscript = structuredSuperscript;
	export const dateTime = structuredDateTime;
	export const textMention = structuredTextMention;
	export const customEmoji = structuredCustomEmoji;
	export const tonAddress = structuredTonAddress;
	export const url = structuredUrl;
	export const link = structuredUrl;
	export const email = structuredEmail;
	export const emailAddress = structuredEmail;
	export const phone = structuredPhoneNumber;
	export const phoneNumber = structuredPhoneNumber;
	export const bankCard = structuredBankCardNumber;
	export const bankCardNumber = structuredBankCardNumber;
	export const mention = structuredMention;
	export const hashtag = structuredHashtag;
	export const cashtag = structuredCashtag;
	export const botCommand = structuredBotCommand;
	export const reference = structuredReference;
	export const referenceLink = structuredReferenceLink;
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
