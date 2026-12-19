import { expect, test } from "bun:test";
import { bankCardNumber, format, link, tonAddress } from "../src/index.ts";
import { blocks } from "../src/rich/index.ts";
import { FormattableMap } from "../src/mutator.ts";

test("new message entities survive formatting and structured rich conversion", () => {
	const text = format`${tonAddress("EQaddress")} ${bankCardNumber("1234")}`;
	expect(text.entities.map(entity => entity.type)).toEqual(["ton_address", "bank_card_number"]);
	const native = blocks([blocks.paragraph(text)]).toInputRichMessage();
	expect(JSON.stringify(native)).toContain('"ton_address"');
	expect(JSON.stringify(native)).toContain('"bank_card_number"');
	expect(JSON.parse(JSON.stringify(blocks.tonAddress("Wallet", "EQaddress")))).toEqual({ type: "ton_address", text: "Wallet", address: "EQaddress" });
});

test("expandable quotations contain arbitrary blocks in Bot API 10.5", () => {
	const quote = blocks.expandableQuote([blocks.paragraph("First"), blocks.list(["Second"])], { credit: "Author" }).toInputRichBlock();
	expect(JSON.parse(JSON.stringify(quote))).toEqual({ type: "expandable_blockquote", blocks: [{ type: "paragraph", text: "First" }, { type: "list", items: [{ blocks: [{ type: "paragraph", text: "Second" }] }] }], credit: "Author" });
	expect(JSON.parse(JSON.stringify(blocks.expandableQuote("Simple").toInputRichBlock()))).toEqual({ type: "expandable_blockquote", blocks: [{ type: "paragraph", text: "Simple" }] });
});

test("verification descriptions and widget captions are decomposed into entities", () => {
	const description = link("Verified", "https://example.com");
	const verification = { user_id: 1, custom_description: description };
	FormattableMap.verifyUser?.(verification);
	expect(verification).toHaveProperty("custom_description", "Verified");
	expect(verification).toHaveProperty("custom_description_entities", description.entities);
	const widget = { chat_id: 1, html: "<b>Hello</b>", caption: description };
	FormattableMap.sendWidget?.(widget);
	expect(widget).toHaveProperty("caption", "Verified");
	expect(widget).toHaveProperty("caption_entities", description.entities);
});
