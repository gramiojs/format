import type { APIMethodParams, APIMethods } from "@gramio/types";
import { FormattableString } from "./formattable-string.js";

const isFormattableString = (value: unknown): value is FormattableString =>
	FormattableString[Symbol.hasInstance](value);

type FormattableMethods = {
	[Method in keyof APIMethods]?: (
		params: NonNullable<APIMethodParams<Method>>,
	) => NonNullable<APIMethodParams<Method>>;
};

/**
 * A set of methods that decompose the {@link FormattableString} into a string and
 * an array of [entities](https://core.telegram.org/bots/api#messageentity) for further sending to the Telegram Bot API
 *
 * @codegenerated from Telegram Bot API 10.5
 */
export const FormattableMap: FormattableMethods = {
	sendMessage: (params) => {
		if (isFormattableString(params.text)) {
			params.entities = params.text.entities;
			params.text = params.text.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	copyMessage: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendPhoto: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendLivePhoto: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendAudio: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendDocument: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendVideo: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendAnimation: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendVoice: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendVideoNote: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendWidget: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendSharedWidget: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendPaidMedia: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendMediaGroup: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		if (params.media.length)
			params.media = params.media.map((x) =>
				"caption" in x && isFormattableString(x.caption)
					? {
							...x,
							caption: x.caption.text,
							caption_entities: x.caption.entities,
						}
					: x,
			);
		return params;
	},
	sendLocation: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendVenue: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendContact: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendPoll: (params) => {
		if (isFormattableString(params.question)) {
			params.question_entities = params.question.entities;
			params.question = params.question.text;
		}
		if (isFormattableString(params.explanation)) {
			params.explanation_entities = params.explanation.entities;
			params.explanation = params.explanation.text;
		}
		if (
			params.explanation_media !== undefined &&
			"caption" in params.explanation_media &&
			isFormattableString(params.explanation_media.caption)
		) {
			params.explanation_media.caption_entities =
				params.explanation_media.caption.entities;
			params.explanation_media.caption =
				params.explanation_media.caption.text;
		}
		if (isFormattableString(params.description)) {
			params.description_entities = params.description.entities;
			params.description = params.description.text;
		}
		if (
			params.media !== undefined &&
			"caption" in params.media &&
			isFormattableString(params.media.caption)
		) {
			params.media.caption_entities = params.media.caption.entities;
			params.media.caption = params.media.caption.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		if (params.options.length)
			params.options = params.options.map((x) =>
				"text" in x && isFormattableString(x.text)
					? {
							...x,
							text: x.text.text,
							text_entities: x.text.entities,
						}
					: x,
			);
		if (params.options.length)
			params.options = params.options.map((x) =>
				x.media !== undefined &&
				"caption" in x.media &&
				isFormattableString(x.media.caption)
					? {
							...x,
							media: {
								...x.media,
								caption: x.media.caption.text,
								caption_entities: x.media.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	sendChecklist: (params) => {
		if (isFormattableString(params.checklist.title)) {
			params.checklist.title_entities = params.checklist.title.entities;
			params.checklist.title = params.checklist.title.text;
		}
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		if (params.checklist.tasks.length)
			params.checklist.tasks = params.checklist.tasks.map((x) =>
				"text" in x && isFormattableString(x.text)
					? {
							...x,
							text: x.text.text,
							text_entities: x.text.entities,
						}
					: x,
			);
		return params;
	},
	sendDice: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendMessageDraft: (params) => {
		if (isFormattableString(params.text)) {
			params.entities = params.text.entities;
			params.text = params.text.text;
		}
		return params;
	},
	answerGuestQuery: (params) => {
		if (
			"caption" in params.result &&
			isFormattableString(params.result.caption)
		) {
			params.result.caption_entities = params.result.caption.entities;
			params.result.caption = params.result.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"message_text" in params.result.input_message_content &&
			isFormattableString(
				params.result.input_message_content.message_text,
			)
		) {
			params.result.input_message_content.entities =
				params.result.input_message_content.message_text.entities;
			params.result.input_message_content.message_text =
				params.result.input_message_content.message_text.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"caption" in params.result.input_message_content &&
			isFormattableString(params.result.input_message_content.caption)
		) {
			params.result.input_message_content.caption_entities =
				params.result.input_message_content.caption.entities;
			params.result.input_message_content.caption =
				params.result.input_message_content.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"animation" in x &&
						"caption" in x.animation &&
						isFormattableString(x.animation.caption)
							? {
									...x,
									animation: {
										...x.animation,
										caption: x.animation.caption.text,
										caption_entities:
											x.animation.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"audio" in x &&
						"caption" in x.audio &&
						isFormattableString(x.audio.caption)
							? {
									...x,
									audio: {
										...x.audio,
										caption: x.audio.caption.text,
										caption_entities:
											x.audio.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"document" in x &&
						"caption" in x.document &&
						isFormattableString(x.document.caption)
							? {
									...x,
									document: {
										...x.document,
										caption: x.document.caption.text,
										caption_entities:
											x.document.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"photo" in x &&
						"caption" in x.photo &&
						isFormattableString(x.photo.caption)
							? {
									...x,
									photo: {
										...x.photo,
										caption: x.photo.caption.text,
										caption_entities:
											x.photo.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"video" in x &&
						"caption" in x.video &&
						isFormattableString(x.video.caption)
							? {
									...x,
									video: {
										...x.video,
										caption: x.video.caption.text,
										caption_entities:
											x.video.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"voice_note" in x &&
						"caption" in x.voice_note &&
						isFormattableString(x.voice_note.caption)
							? {
									...x,
									voice_note: {
										...x.voice_note,
										caption: x.voice_note.caption.text,
										caption_entities:
											x.voice_note.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.media?.length
		)
			params.result.input_message_content.rich_message.media =
				params.result.input_message_content.rich_message.media.map(
					(x) =>
						"caption" in x.media &&
						isFormattableString(x.media.caption)
							? {
									...x,
									media: {
										...x.media,
										caption: x.media.caption.text,
										caption_entities:
											x.media.caption.entities,
									},
								}
							: x,
				);
		return params;
	},
	sendGift: (params) => {
		if (isFormattableString(params.text)) {
			params.text_entities = params.text.entities;
			params.text = params.text.text;
		}
		return params;
	},
	giftPremiumSubscription: (params) => {
		if (isFormattableString(params.text)) {
			params.text_entities = params.text.entities;
			params.text = params.text.text;
		}
		return params;
	},
	verifyUser: (params) => {
		if (isFormattableString(params.custom_description)) {
			params.custom_description_entities =
				params.custom_description.entities;
			params.custom_description = params.custom_description.text;
		}
		return params;
	},
	verifyChat: (params) => {
		if (isFormattableString(params.custom_description)) {
			params.custom_description_entities =
				params.custom_description.entities;
			params.custom_description = params.custom_description.text;
		}
		return params;
	},
	postStory: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		return params;
	},
	editStory: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		return params;
	},
	answerWebAppQuery: (params) => {
		if (
			"caption" in params.result &&
			isFormattableString(params.result.caption)
		) {
			params.result.caption_entities = params.result.caption.entities;
			params.result.caption = params.result.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"message_text" in params.result.input_message_content &&
			isFormattableString(
				params.result.input_message_content.message_text,
			)
		) {
			params.result.input_message_content.entities =
				params.result.input_message_content.message_text.entities;
			params.result.input_message_content.message_text =
				params.result.input_message_content.message_text.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"caption" in params.result.input_message_content &&
			isFormattableString(params.result.input_message_content.caption)
		) {
			params.result.input_message_content.caption_entities =
				params.result.input_message_content.caption.entities;
			params.result.input_message_content.caption =
				params.result.input_message_content.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"animation" in x &&
						"caption" in x.animation &&
						isFormattableString(x.animation.caption)
							? {
									...x,
									animation: {
										...x.animation,
										caption: x.animation.caption.text,
										caption_entities:
											x.animation.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"audio" in x &&
						"caption" in x.audio &&
						isFormattableString(x.audio.caption)
							? {
									...x,
									audio: {
										...x.audio,
										caption: x.audio.caption.text,
										caption_entities:
											x.audio.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"document" in x &&
						"caption" in x.document &&
						isFormattableString(x.document.caption)
							? {
									...x,
									document: {
										...x.document,
										caption: x.document.caption.text,
										caption_entities:
											x.document.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"photo" in x &&
						"caption" in x.photo &&
						isFormattableString(x.photo.caption)
							? {
									...x,
									photo: {
										...x.photo,
										caption: x.photo.caption.text,
										caption_entities:
											x.photo.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"video" in x &&
						"caption" in x.video &&
						isFormattableString(x.video.caption)
							? {
									...x,
									video: {
										...x.video,
										caption: x.video.caption.text,
										caption_entities:
											x.video.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"voice_note" in x &&
						"caption" in x.voice_note &&
						isFormattableString(x.voice_note.caption)
							? {
									...x,
									voice_note: {
										...x.voice_note,
										caption: x.voice_note.caption.text,
										caption_entities:
											x.voice_note.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.media?.length
		)
			params.result.input_message_content.rich_message.media =
				params.result.input_message_content.rich_message.media.map(
					(x) =>
						"caption" in x.media &&
						isFormattableString(x.media.caption)
							? {
									...x,
									media: {
										...x.media,
										caption: x.media.caption.text,
										caption_entities:
											x.media.caption.entities,
									},
								}
							: x,
				);
		return params;
	},
	savePreparedInlineMessage: (params) => {
		if (
			"caption" in params.result &&
			isFormattableString(params.result.caption)
		) {
			params.result.caption_entities = params.result.caption.entities;
			params.result.caption = params.result.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"message_text" in params.result.input_message_content &&
			isFormattableString(
				params.result.input_message_content.message_text,
			)
		) {
			params.result.input_message_content.entities =
				params.result.input_message_content.message_text.entities;
			params.result.input_message_content.message_text =
				params.result.input_message_content.message_text.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"caption" in params.result.input_message_content &&
			isFormattableString(params.result.input_message_content.caption)
		) {
			params.result.input_message_content.caption_entities =
				params.result.input_message_content.caption.entities;
			params.result.input_message_content.caption =
				params.result.input_message_content.caption.text;
		}
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"animation" in x &&
						"caption" in x.animation &&
						isFormattableString(x.animation.caption)
							? {
									...x,
									animation: {
										...x.animation,
										caption: x.animation.caption.text,
										caption_entities:
											x.animation.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"audio" in x &&
						"caption" in x.audio &&
						isFormattableString(x.audio.caption)
							? {
									...x,
									audio: {
										...x.audio,
										caption: x.audio.caption.text,
										caption_entities:
											x.audio.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"document" in x &&
						"caption" in x.document &&
						isFormattableString(x.document.caption)
							? {
									...x,
									document: {
										...x.document,
										caption: x.document.caption.text,
										caption_entities:
											x.document.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"photo" in x &&
						"caption" in x.photo &&
						isFormattableString(x.photo.caption)
							? {
									...x,
									photo: {
										...x.photo,
										caption: x.photo.caption.text,
										caption_entities:
											x.photo.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"video" in x &&
						"caption" in x.video &&
						isFormattableString(x.video.caption)
							? {
									...x,
									video: {
										...x.video,
										caption: x.video.caption.text,
										caption_entities:
											x.video.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.blocks?.length
		)
			params.result.input_message_content.rich_message.blocks =
				params.result.input_message_content.rich_message.blocks.map(
					(x) =>
						"voice_note" in x &&
						"caption" in x.voice_note &&
						isFormattableString(x.voice_note.caption)
							? {
									...x,
									voice_note: {
										...x.voice_note,
										caption: x.voice_note.caption.text,
										caption_entities:
											x.voice_note.caption.entities,
									},
								}
							: x,
				);
		if (
			"input_message_content" in params.result &&
			params.result.input_message_content !== undefined &&
			"rich_message" in params.result.input_message_content &&
			params.result.input_message_content.rich_message.media?.length
		)
			params.result.input_message_content.rich_message.media =
				params.result.input_message_content.rich_message.media.map(
					(x) =>
						"caption" in x.media &&
						isFormattableString(x.media.caption)
							? {
									...x,
									media: {
										...x.media,
										caption: x.media.caption.text,
										caption_entities:
											x.media.caption.entities,
									},
								}
							: x,
				);
		return params;
	},
	editMessageText: (params) => {
		if (isFormattableString(params.text)) {
			params.entities = params.text.entities;
			params.text = params.text.text;
		}
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"animation" in x &&
				"caption" in x.animation &&
				isFormattableString(x.animation.caption)
					? {
							...x,
							animation: {
								...x.animation,
								caption: x.animation.caption.text,
								caption_entities: x.animation.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"audio" in x &&
				"caption" in x.audio &&
				isFormattableString(x.audio.caption)
					? {
							...x,
							audio: {
								...x.audio,
								caption: x.audio.caption.text,
								caption_entities: x.audio.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"document" in x &&
				"caption" in x.document &&
				isFormattableString(x.document.caption)
					? {
							...x,
							document: {
								...x.document,
								caption: x.document.caption.text,
								caption_entities: x.document.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"photo" in x &&
				"caption" in x.photo &&
				isFormattableString(x.photo.caption)
					? {
							...x,
							photo: {
								...x.photo,
								caption: x.photo.caption.text,
								caption_entities: x.photo.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"video" in x &&
				"caption" in x.video &&
				isFormattableString(x.video.caption)
					? {
							...x,
							video: {
								...x.video,
								caption: x.video.caption.text,
								caption_entities: x.video.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"voice_note" in x &&
				"caption" in x.voice_note &&
				isFormattableString(x.voice_note.caption)
					? {
							...x,
							voice_note: {
								...x.voice_note,
								caption: x.voice_note.caption.text,
								caption_entities: x.voice_note.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.media?.length
		)
			params.rich_message.media = params.rich_message.media.map((x) =>
				"caption" in x.media && isFormattableString(x.media.caption)
					? {
							...x,
							media: {
								...x.media,
								caption: x.media.caption.text,
								caption_entities: x.media.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	editMessageCaption: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		return params;
	},
	editMessageMedia: (params) => {
		if (
			"caption" in params.media &&
			isFormattableString(params.media.caption)
		) {
			params.media.caption_entities = params.media.caption.entities;
			params.media.caption = params.media.caption.text;
		}
		return params;
	},
	editMessageChecklist: (params) => {
		if (isFormattableString(params.checklist.title)) {
			params.checklist.title_entities = params.checklist.title.entities;
			params.checklist.title = params.checklist.title.text;
		}
		if (params.checklist.tasks.length)
			params.checklist.tasks = params.checklist.tasks.map((x) =>
				"text" in x && isFormattableString(x.text)
					? {
							...x,
							text: x.text.text,
							text_entities: x.text.entities,
						}
					: x,
			);
		return params;
	},
	editEphemeralMessageText: (params) => {
		if (isFormattableString(params.text)) {
			params.entities = params.text.entities;
			params.text = params.text.text;
		}
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"animation" in x &&
				"caption" in x.animation &&
				isFormattableString(x.animation.caption)
					? {
							...x,
							animation: {
								...x.animation,
								caption: x.animation.caption.text,
								caption_entities: x.animation.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"audio" in x &&
				"caption" in x.audio &&
				isFormattableString(x.audio.caption)
					? {
							...x,
							audio: {
								...x.audio,
								caption: x.audio.caption.text,
								caption_entities: x.audio.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"document" in x &&
				"caption" in x.document &&
				isFormattableString(x.document.caption)
					? {
							...x,
							document: {
								...x.document,
								caption: x.document.caption.text,
								caption_entities: x.document.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"photo" in x &&
				"caption" in x.photo &&
				isFormattableString(x.photo.caption)
					? {
							...x,
							photo: {
								...x.photo,
								caption: x.photo.caption.text,
								caption_entities: x.photo.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"video" in x &&
				"caption" in x.video &&
				isFormattableString(x.video.caption)
					? {
							...x,
							video: {
								...x.video,
								caption: x.video.caption.text,
								caption_entities: x.video.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.blocks?.length
		)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"voice_note" in x &&
				"caption" in x.voice_note &&
				isFormattableString(x.voice_note.caption)
					? {
							...x,
							voice_note: {
								...x.voice_note,
								caption: x.voice_note.caption.text,
								caption_entities: x.voice_note.caption.entities,
							},
						}
					: x,
			);
		if (
			params.rich_message !== undefined &&
			params.rich_message.media?.length
		)
			params.rich_message.media = params.rich_message.media.map((x) =>
				"caption" in x.media && isFormattableString(x.media.caption)
					? {
							...x,
							media: {
								...x.media,
								caption: x.media.caption.text,
								caption_entities: x.media.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	editEphemeralMessageMedia: (params) => {
		if (
			"caption" in params.media &&
			isFormattableString(params.media.caption)
		) {
			params.media.caption_entities = params.media.caption.entities;
			params.media.caption = params.media.caption.text;
		}
		return params;
	},
	editEphemeralMessageCaption: (params) => {
		if (isFormattableString(params.caption)) {
			params.caption_entities = params.caption.entities;
			params.caption = params.caption.text;
		}
		return params;
	},
	sendSticker: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendRichMessage: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"animation" in x &&
				"caption" in x.animation &&
				isFormattableString(x.animation.caption)
					? {
							...x,
							animation: {
								...x.animation,
								caption: x.animation.caption.text,
								caption_entities: x.animation.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"audio" in x &&
				"caption" in x.audio &&
				isFormattableString(x.audio.caption)
					? {
							...x,
							audio: {
								...x.audio,
								caption: x.audio.caption.text,
								caption_entities: x.audio.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"document" in x &&
				"caption" in x.document &&
				isFormattableString(x.document.caption)
					? {
							...x,
							document: {
								...x.document,
								caption: x.document.caption.text,
								caption_entities: x.document.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"photo" in x &&
				"caption" in x.photo &&
				isFormattableString(x.photo.caption)
					? {
							...x,
							photo: {
								...x.photo,
								caption: x.photo.caption.text,
								caption_entities: x.photo.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"video" in x &&
				"caption" in x.video &&
				isFormattableString(x.video.caption)
					? {
							...x,
							video: {
								...x.video,
								caption: x.video.caption.text,
								caption_entities: x.video.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"voice_note" in x &&
				"caption" in x.voice_note &&
				isFormattableString(x.voice_note.caption)
					? {
							...x,
							voice_note: {
								...x.voice_note,
								caption: x.voice_note.caption.text,
								caption_entities: x.voice_note.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.media?.length)
			params.rich_message.media = params.rich_message.media.map((x) =>
				"caption" in x.media && isFormattableString(x.media.caption)
					? {
							...x,
							media: {
								...x.media,
								caption: x.media.caption.text,
								caption_entities: x.media.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	sendRichMessageDraft: (params) => {
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"animation" in x &&
				"caption" in x.animation &&
				isFormattableString(x.animation.caption)
					? {
							...x,
							animation: {
								...x.animation,
								caption: x.animation.caption.text,
								caption_entities: x.animation.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"audio" in x &&
				"caption" in x.audio &&
				isFormattableString(x.audio.caption)
					? {
							...x,
							audio: {
								...x.audio,
								caption: x.audio.caption.text,
								caption_entities: x.audio.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"document" in x &&
				"caption" in x.document &&
				isFormattableString(x.document.caption)
					? {
							...x,
							document: {
								...x.document,
								caption: x.document.caption.text,
								caption_entities: x.document.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"photo" in x &&
				"caption" in x.photo &&
				isFormattableString(x.photo.caption)
					? {
							...x,
							photo: {
								...x.photo,
								caption: x.photo.caption.text,
								caption_entities: x.photo.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"video" in x &&
				"caption" in x.video &&
				isFormattableString(x.video.caption)
					? {
							...x,
							video: {
								...x.video,
								caption: x.video.caption.text,
								caption_entities: x.video.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.blocks?.length)
			params.rich_message.blocks = params.rich_message.blocks.map((x) =>
				"voice_note" in x &&
				"caption" in x.voice_note &&
				isFormattableString(x.voice_note.caption)
					? {
							...x,
							voice_note: {
								...x.voice_note,
								caption: x.voice_note.caption.text,
								caption_entities: x.voice_note.caption.entities,
							},
						}
					: x,
			);
		if (params.rich_message.media?.length)
			params.rich_message.media = params.rich_message.media.map((x) =>
				"caption" in x.media && isFormattableString(x.media.caption)
					? {
							...x,
							media: {
								...x.media,
								caption: x.media.caption.text,
								caption_entities: x.media.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	answerInlineQuery: (params) => {
		if (params.results.length)
			params.results = params.results.map((x) =>
				"caption" in x && isFormattableString(x.caption)
					? {
							...x,
							caption: x.caption.text,
							caption_entities: x.caption.entities,
						}
					: x,
			);
		if (params.results.length)
			params.results = params.results.map((x) =>
				"input_message_content" in x &&
				x.input_message_content !== undefined &&
				"message_text" in x.input_message_content &&
				isFormattableString(x.input_message_content.message_text)
					? {
							...x,
							input_message_content: {
								...x.input_message_content,
								message_text:
									x.input_message_content.message_text.text,
								entities:
									x.input_message_content.message_text
										.entities,
							},
						}
					: x,
			);
		if (params.results.length)
			params.results = params.results.map((x) =>
				"input_message_content" in x &&
				x.input_message_content !== undefined &&
				"caption" in x.input_message_content &&
				isFormattableString(x.input_message_content.caption)
					? {
							...x,
							input_message_content: {
								...x.input_message_content,
								caption: x.input_message_content.caption.text,
								caption_entities:
									x.input_message_content.caption.entities,
							},
						}
					: x,
			);
		return params;
	},
	sendInvoice: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
	sendGame: (params) => {
		if (
			params.reply_parameters !== undefined &&
			"quote" in params.reply_parameters &&
			isFormattableString(params.reply_parameters.quote)
		) {
			params.reply_parameters.quote_entities =
				params.reply_parameters.quote.entities;
			params.reply_parameters.quote = params.reply_parameters.quote.text;
		}
		return params;
	},
};
