/**
 * @module
 *
 * Library for [formatting](https://core.telegram.org/bots/api#messageentity) text for Telegram Bot API
 *
 */
import type {
	TelegramMessageEntity,
	TelegramMessageEntityType,
	TelegramUser,
} from "@gramio/types";
import {
	FormattableString,
	getFormattable,
	type Stringable,
} from "./formattable-string.js";

export * from "./formattable-string.js";
export * from "./mutator.js";

// TODO: improve typings
function buildFormatter(type: TelegramMessageEntityType) {
	function formatter(str: Stringable | undefined | null): FormattableString;
	function formatter(
		strings: TemplateStringsArray,
		...values: (Stringable | undefined | null)[]
	): FormattableString;
	function formatter(
		first: Stringable | TemplateStringsArray | undefined | null,
		...rest: (Stringable | undefined | null)[]
	): FormattableString {
		if (Array.isArray(first) && Object.hasOwn(first, "raw")) {
			return formatter(
				format(first as unknown as TemplateStringsArray, ...rest),
			);
		}
		const formattable = getFormattable(first as Stringable);
		return new FormattableString(formattable.text, [
			{
				type,
				offset: 0,
				length: formattable.text.length,
			},
			...formattable.entities,
		]);
	}
	return formatter;
}

function buildFormatterWithArgs<T extends unknown[] = never>(
	type: TelegramMessageEntityType,
	...keys: T
) {
	return (str: Stringable | undefined | null, ...args: T) => {
		const formattable = getFormattable(str);
		const formattableArgs = Object.fromEntries(
			keys.map((key, i) => [key, args[i]]),
		);

		return new FormattableString(formattable.text, [
			{
				type,
				offset: 0,
				length: formattable.text.length,
				...formattableArgs,
			},
			...formattable.entities,
		]);
	};
}

/**
 * Format text as **bold**. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * bold`test`
 * format`test ${bold(italic("GramIO"))}`
 * format`Format text as ${bold`bold`}`;
 * ```
 * ![bold](https://gramio.dev/formatting/bold.png)
 */
export const bold: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("bold");

/**
 * Format text as _italic_. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * italic`test`
 * format`test ${italic(bold("GramIO"))}`
 * format`Format text as ${italic`italic`}`;
 * ```
 * ![italic](https://gramio.dev/formatting/italic.png)
 */
export const italic: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("italic");

/**
 * Format text as underline. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * underline`test`
 * format`test ${underline(bold("GramIO"))}`
 * format`Format text as ${underline`underline`}`;
 * ```
 * ![underline](https://gramio.dev/formatting/underline.png)
 */
export const underline: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("underline");

/**
 * Format text as ~~strikethrough~~. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * strikethrough`test`
 * format`test ${strikethrough(bold("GramIO"))}`
 * format`Format text as ${strikethrough`strikethrough`}`;
 * ```
 * ![](https://gramio.dev/formatting/strikethrough.png)
 */
export const strikethrough: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("strikethrough");

/**
 * Format text as spoiler. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * spoiler`test`
 * format`test ${spoiler(bold("GramIO"))}`
 * format`Format text as ${spoiler`spoiler`}`;
 * ```
 * ![spoiler](https://gramio.dev/formatting/spoiler.png)
 */
export const spoiler: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("spoiler");

/**
 * Format text as blockquote. Cannot be nested.
 * @example
 * ```ts
 * blockquote`test`
 * format`test ${blockquote(bold("GramIO"))}`
 * format`Format text as ${blockquote`blockquote`}`;
 * ```
 * ![blockquote](https://gramio.dev/formatting/blockquote.png)
 */
export const blockquote: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("blockquote");

/**
 * Format text as expandable blockquote. Cannot be nested.
 * @example
 * ```ts
 * blockquote`test`
 * format`test ${expandableBlockquote(bold("GramIO"))}`
 * format`Format text as ${expandableBlockquote`blockquote`}`;
 * ```
 * ![blockquote](https://gramio.dev/formatting/expandable_blockquote.png)
 */
export const expandableBlockquote: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("expandable_blockquote");

/** Marks a TON blockchain address. */
export const tonAddress = buildFormatter("ton_address");

/** Marks a bank card number. */
export const bankCardNumber = buildFormatter("bank_card_number");

/**
 * Format text as `code`. Cannot be combined with any other format.
 * @example
 * ```ts
 * code`test`
 * format`test ${code("copy it")}`
 * format`Format text as ${code`code`}`;
 * ```
 * ![code](https://gramio.dev/formatting/code.png)
 */
export const code: { (str: Stringable | null | undefined): FormattableString; (strings: TemplateStringsArray, ...values: (Stringable | null | undefined)[]): FormattableString; } = buildFormatter("code");

/**
 * Format text as ```pre```. Cannot be combined with any other format.
 * @example
 * ```ts
 * pre`test`
 * format`test ${pre(`console.log("GramIO")`, "js")}`
 * ```
 * pre with language result is
 * ```js
 * console.log("GramIO")
 * ```
 * [Supported languages](https://github.com/TelegramMessenger/libprisma#supported-languages)
 *
 * ![pre](https://gramio.dev/formatting/pre.png)
 */
export const pre: (str: Stringable | null | undefined, language?: string | undefined) => FormattableString = buildFormatterWithArgs<[language?: string]>(
	"pre",
	"language",
);

/**
 * Format text as [link](https://github.com/gramiojs/gramio). Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * link("test", "https://...")
 * format`test ${bold(link("GramIO", "https://github.com/gramiojs/gramio"))}`
 * format`Format text as ${link("link", "https://github.com/gramiojs/gramio")}`;
 * ```
 * ![link](https://gramio.dev/formatting/link.png)
 */
export const link: (str: Stringable | null | undefined, url: string) => FormattableString = buildFormatterWithArgs<[url: string]>("text_link", "url");

/**
 * Format text as mention. Cannot be combined with `code` and `pre`.
 * @example
 * ```ts
 * mention("friend", { id: 228, is_bot: false, first_name: "GramIO"})
 * format`test ${mention("friend", { id: 228, is_bot: false, first_name: "GramIO"})}`
 * ```
 * ![mention](https://gramio.dev/formatting/mention.png)
 */
export const mention: (str: Stringable | null | undefined, user: TelegramUser) => FormattableString = buildFormatterWithArgs<[user: TelegramUser]>(
	"text_mention",
	// @ts-expect-error wrong typings.... but it's works fine
	"user",
);

/**
 * Insert custom emoji by their id.
 * @example
 * ```ts
 * customEmoji("⚔️", "5222106016283378623")
 * format`test ${customEmoji("⚔️", "5222106016283378623")}`
 * ```
 * **NOTE**: Custom emoji entities can only be used by bots that purchased additional usernames on [Fragment](https://fragment.com/).
 * ![customEmoji](https://gramio.dev/formatting/custom_emoji.png)
 */
export const customEmoji: (str: Stringable | null | undefined, custom_emoji_id: string) => FormattableString = buildFormatterWithArgs<[custom_emoji_id: string]>(
	"custom_emoji",
	"custom_emoji_id",
);

/**
 * Format text as a date/time entity with a Unix timestamp.
 * Telegram renders it in the user's locale and timezone.
 *
 * @param str - The display text (shown as-is when `date_time_format` is empty)
 * @param unix_time - Unix timestamp associated with the entity
 * @param date_time_format - Optional format string matching `r|w?[dD]?[tT]?`:
 *   - `""` — display text as-is; user can still see the date in their local format
 *   - `"r"` — relative time (e.g. "in 3 hours"). Cannot be combined with other chars.
 *   - `"w"` — day of week in user's language
 *   - `"d"` — short date (e.g. "17.03.22")
 *   - `"D"` — long date (e.g. "March 17, 2022")
 *   - `"t"` — short time (e.g. "22:45")
 *   - `"T"` — long time (e.g. "22:45:00")
 *   - Combinations: `"wD"`, `"dt"`, `"wDT"`, `"Dt"`, etc.
 *
 * @example
 * ```ts
 * dateTime("soon", 1740787200, "r")           // relative: "in 2 days"
 * dateTime("17.03.22", 1740787200, "d")        // short date
 * dateTime("March 17", 1740787200, "D")        // long date
 * dateTime("22:45", 1740787200, "t")           // short time
 * dateTime("22:45:00", 1740787200, "T")        // long time
 * dateTime("Thu, March 17", 1740787200, "wD")  // weekday + long date
 * dateTime("March 17, 22:45", 1740787200, "Dt") // long date + short time
 * format`Event starts ${dateTime("March 17 at 22:45", 1740787200, "DT")}`
 * ```
 * ![dateTime](https://gramio.dev/formatting/date_time.png)
 */
export const dateTime: (str: Stringable | null | undefined, unix_time: number, date_time_format?: string | undefined) => FormattableString = buildFormatterWithArgs<
	[unix_time: number, date_time_format?: string]
>(
	"date_time",
	// @ts-expect-error string key doesn't match number type in T
	"unix_time",
	"date_time_format",
);

/**
 * Helper for great work with formattable arrays. ([].join break styling)
 * Separator by default is `, `
 * @example
 * ```ts
 * join([format`hello`, format`world`], "\n")
 * format`${join(["test", "other"], (x) => format`${bold(x)}`, "\n")}`
 * ```
 */
export function join(
	array: (Stringable | false | undefined | null)[],
	separator?: string,
): FormattableString;
export function join<T>(
	array: T[],
	iterator: (item: T, index: number) => Stringable | false | undefined | null,
	separator?: string,
): FormattableString;
export function join<T>(
	array: T[],
	iteratorOrSeparator?:
		| ((item: T, index: number) => Stringable | false | undefined | null)
		| string,
	separator = ", ",
): FormattableString {
	let text = "";
	const entities: TelegramMessageEntity[] = [];

	const items =
		typeof iteratorOrSeparator === "function"
			? array.map(iteratorOrSeparator)
			: array;
	const sep =
		typeof iteratorOrSeparator === "string"
			? iteratorOrSeparator
			: separator;

	for (const [index, str] of (items as (Stringable | false | undefined | null)[]).entries()) {
		if (str instanceof FormattableString)
			entities.push(
				...str.entities.map((e) => ({
					...e,
					offset: e.offset + text.length,
				})),
			);
		if (typeof str !== "undefined" && str !== null && str !== false)
			text += str.toString() + (index === items.length - 1 ? "" : sep);
	}

	return new FormattableString(text, entities);
}

function processDeeperFormat(
	offset: number,
	strings: (Stringable | undefined | null)[],
) {
	let text = "";
	const entities: TelegramMessageEntity[] = [];

	for (const str of strings) {
		if (Array.isArray(str)) {
			const [newText, newEntities] = processDeeperFormat(text.length, str);

			text += newText;
			entities.push(...newEntities);
			continue;
		}
		if (str instanceof FormattableString)
			entities.push(
				...str.entities.map((e) => ({
					...e,
					offset: e.offset + text.length + offset,
				})),
			);

		if (str != null && str !== undefined) {
			text += str.toString();
		}
	}

	return [text, entities] as const;
}

// [INFO] Thanks https://github.com/grammyjs/parse-mode/blob/49ba35bac208536edfa6e8d4ea665ea0f7fff522/src/format.ts#L213
function processRawFormat(
	stringParts: string[],
	strings: (Stringable | undefined | null)[],
) {
	const entities: TelegramMessageEntity[] = [];
	let text = "";

	const length = Math.max(stringParts.length, strings.length);

	for (let index = 0; index < length; index++) {
		for (const str of [stringParts[index], strings[index]]) {
			if (Array.isArray(str)) {
				const [newText, newEntities] = processDeeperFormat(text.length, str);

				text += newText;
				entities.push(...newEntities);
				continue;
			}
			if (str instanceof FormattableString)
				entities.push(
					...str.entities.map((e) => ({
						...e,
						offset: e.offset + text.length,
					})),
				);

			if (str != null && str !== undefined && typeof str !== "undefined") {
				text += str.toString();
			}
		}
	}

	return new FormattableString(text, entities);
}

/**
 * [Template literal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)
 * that helps construct message [entities](https://core.telegram.org/bots/api#messageentity) for text formatting.
 *
 * [Documentation](https://gramio.dev/formatting/)
 *
 *  Use if you want to strip all of the indentation from the beginning of each line.
 *
 * **NOTE**: for format with **arrays** use it with {@link join} helper -
 * ```ts
 * format`${join(["test", "other"], (x) => format`${bold(x)}`, "\n")}`
 * ```
 *
 * @example
 * ```ts
 * bot.api.sendMessage({
 *      chat_id: 12321,
 *      text: format`${bold`Hi!`}
 *          Can ${italic(`you`)} help ${spoiler`me`}?
 *              Can you give me a ${link("star", "https://github.com/gramiojs/gramio")}?`
 * })
 * ```
 *
 * ![format](https://gramio.dev/formatting/format.png)
 */
export function format(
	stringParts: TemplateStringsArray,
	...strings: (Stringable | undefined | null)[]
): FormattableString {
	return processRawFormat(
		stringParts.map((x) => x.replace(/(?!\n\s+\n)\n(?!\n)\s+/g, "\n")),
		strings,
	);
}

/**
 * [Template literal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)
 * that helps construct message [entities](https://core.telegram.org/bots/api#messageentity) for text formatting.
 *
 *	[Documentation](https://gramio.dev/formatting/)
 *
 *  Use if you want to save all of the indentation.
 *
 *  **NOTE**: for format with **arrays** use it with {@link join} helper -
 * ```ts
 * format`${join(["test", "other"], (x) => format`${bold(x)}`, "\n")}`
 * ```
 *
 * @example
 * ```ts
 * bot.api.sendMessage({
 *      chat_id: 12321,
 *      text: format`${bold`Hi!`}
 *          Can ${italic(`you`)} help ${spoiler`me`}?
 *              Can you give me a ${link("star", "https://github.com/gramiojs/gramio")}?`
 * })
 * ```
 *
 * ![formatSaveIndents](https://gramio.dev/formatting/format-save-indents.png)
 */
export function formatSaveIndents(
	stringParts: TemplateStringsArray,
	...strings: (Stringable | undefined | null)[]
): FormattableString {
	return processRawFormat([...stringParts], strings);
}
