import { expectTypeOf } from "expect-type";
import {
	type FormattableString,
	expandableBlockquote,
	format,
	link,
} from "../../src/index.ts";
import { button } from "../../src/rich/index.ts";

const a = format`${expandableBlockquote`${1}`}`;

// const b = format`${link``}`

expectTypeOf(a).toEqualTypeOf<FormattableString>();

button("Open", { type: "url", url: "https://gramio.dev" });
button("Refresh", { type: "callback_data", data: "refresh" });
// @ts-expect-error a rich button accepts exactly one action shape
button("Invalid", { type: "url", url: "https://gramio.dev", data: "extra" });
