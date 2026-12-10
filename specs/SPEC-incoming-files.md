# SPEC: Files from Telegram to the Orca bot

**Date:** 2026-11-25
**Status:** implemented in 0.15.1 (user report: an .xlsx sent to the bot never reached the Orca bot; .docx and .pdf required too).

## Problem
`handleIncomingUpdate` passes text, voice/audio, photos and image documents only. A non-image document with no caption hits `if (!text && !image && !unsupportedImage && !voice) return null` and is dropped silently (no log, no reply); with a caption only the caption reaches the Orca bot, so the bot truthfully says it got no file.

## Behavior
1. **Which messages**: a `msg.document` that is not taken as an image (`extractIncomingImage` null and not an `unsupportedImage`) is an incoming **file**. Any type (spreadsheets, PDF, CSV, Office, text, archives…).
2. **Size**: Telegram lets a bot download at most 20 MB. When `document.file_size` is above 20 MB (20 * 1024 * 1024), reply one plain line in the chat's language (new i18n `fileTooLarge`, 4 languages; EN "This file is larger than 20 MB, the most a Telegram bot can download. Send a smaller file or a link.") and do not dispatch. Unknown size: try the download.
3. **Download**: like images (`getFile` + `downloadFile`, same proxy/timeouts), saved under `<downloadDir or tmp>/orca-telegram-bridge/files` (dir mode 0o700), 24 h cleanup like images. File name: `tg-<ts>-<messageId>-<rand>-<safe original name>`; safe name = original `file_name` with every char outside `[A-Za-z0-9._-]` replaced by `_`, at most 80 chars keeping the extension, default `file` + extension from the Telegram file_path when there is no name. Never let the name escape the directory.
4. **Dispatch**: the Orca bot gets a new block, after the images block: `Attached Telegram file(s) saved locally (open them with your tools; the original name is in parentheses):` then `- <path> (<original file name>)`. With no caption, the user text is `Please open the attached file(s) above and respond.` The caption, when present, is the user text as today.
5. **Groups**: a file counts as media like an image or voice for `groupMessageText` (same addressing rules).
6. **Access and roles**: same as any message (needs `chat`); no new permission.
7. **Logs**: the inbound log line says `document <ext> <bytes> bytes` (never the file name). Download failure: the existing plain error path.
8. **Debounce/rerun paths** that carry `image` / `imagePaths` (e.g. `processAuthorizedMessage`, retry records) carry the file too, so a retry or a voice+file flow does not lose it.

## Also in this change (chat titles)
`isAutomaticChatTitle` in src/worker.ts must match only Orca's known automatic titles: `^Telegram: ` and `^your owner's agent: Telegram: `. A chosen title such as `Project: Telegram: roadmap` must stay.

## Acceptance Criteria
1. [x] An .xlsx without caption reaches the Orca bot as a saved file path with its original name; with a caption, the caption is the text and the file is attached. Also tested: .pdf and .docx.
2. [x] Over 20 MB: one plain reply, no dispatch, no download.
3. [x] Saved name is sanitized and stays in the files dir (a `../x` name cannot escape); 24 h cleanup.
4. [x] Logs carry ext and size, not the file name.
5. [x] Groups follow the same addressing rules as images.
6. [x] `Project: Telegram: roadmap` is not renamed; `your owner's agent: Telegram: hi` and `Telegram: hi` are.
7. [x] test (263), check, validate pass; tsc no new error.

## Addendum: an admin's attachment in a group reply
**Behavior:** in a group, when the current message has no attachment of its own, `@mentions` the bot and replies to a message with a document, photo, voice or audio, and the replied-to message's sender (`from`) is a group `creator` or `administrator` (Bot API `getChatMember`), that attachment is downloaded and handled as if it were the current message's own (same 20 MB limit, same transcription for voice/audio). Falls back to the existing text/label context for: a non-admin, a failed lookup, an anonymous admin (no `from`), a forward, the bot's own message, a file over 20 MB, or no mention. Private chats and learning mode never trigger it. Admin lookups are cached 5 minutes per chat and user (failures are not cached); [Try again] reuses the saved download and does not ask Telegram again.

**Decisions and limits (review of PR #39):**
- **Ordering:** the admin lookup and the attachment swap run inside the chat's own queue, never in the poll loop, so a slow or failing `getChatMember` delays only that group; messages in that group keep their order.
- **Stale admin status:** a cached answer is trusted for up to 5 minutes, so someone demoted (or promoted) in that window keeps their old status until it expires. The bridge does not subscribe to `chat_member` updates. Expired answers are dropped when read, and the cache holds at most 1,000 `chat:user` answers (expired ones are removed first, then the oldest).
- **Oversized replied-to file:** a replied-to file over 20 MB is not refused like the sender's own file (`fileTooLarge`). The message goes out with the label only, and the bridge logs this at `info` so the owner can see it. Nothing is sent to the group.
- **Bare `@bot` that does not qualify:** a bare mention whose replied-to attachment is not handed over (non-admin, failed lookup, forward, bot message, over 20 MB) sends nothing and logs the reason at `debug`.
- **Strangers:** a bare `@bot` reply to an attachment now counts as addressed to the bot. A sender who is not on the allowlist therefore gets the rate-limited unauthorized notice, as for any other message addressed to the bot. Before this change, such a reply was ignored silently.
- **Voice vs audio:** the transcription file name (`voice.ogg`) and the `audio/ogg` fallback mime type are chosen from the attachment actually sent (by `file_unique_id`), never from the replied-to message. A message's own audio that replies to a voice note keeps its own name.
