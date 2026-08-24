import { describe, expect, test } from "bun:test";
import { bold } from "../src/index.ts";
import { FormattableMap } from "../src/mutator.ts";

describe("Bot API 10.3 formattable mutator", () => {
	test("mutates rich document captions in ephemeral text edits", () => {
		const params = {
			chat_id: 1,
			receiver_user_id: 2,
			ephemeral_message_id: 3,
			rich_message: {
				blocks: [
					{
						type: "document" as const,
						document: {
							type: "document" as const,
							media: "file-id",
							caption: bold("Report"),
						},
					},
				],
			},
		};

		FormattableMap.editEphemeralMessageText?.(params);
		const document = params.rich_message.blocks[0].document as unknown as {
			caption: string;
			caption_entities: unknown[];
		};
		expect(document.caption).toBe("Report");
		expect(document.caption_entities).toEqual([
			{ type: "bold", offset: 0, length: 6 },
		]);
	});

	test("mutates regular ephemeral media captions", () => {
		const params = {
			chat_id: 1,
			receiver_user_id: 2,
			ephemeral_message_id: 3,
			media: {
				type: "document" as const,
				media: "file-id",
				caption: bold("Archive"),
			},
		};

		FormattableMap.editEphemeralMessageMedia?.(params);
		const media = params.media as unknown as {
			caption: string;
			caption_entities: unknown[];
		};
		expect(media.caption).toBe("Archive");
		expect(media.caption_entities).toEqual([
			{ type: "bold", offset: 0, length: 7 },
		]);
	});
});
