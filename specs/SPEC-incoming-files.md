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

## Addendum: albums (several files or photos sent together)
**Problem:** Telegram delivers the items of an album (several documents or photos picked and sent at once) as separate updates that share a `media_group_id`; only the first item carries the caption. Each used to be its own turn with its own reply, and in a group an item without the `@mention` was dropped silently (the default "answers when called" mode), so the Orca bot got one file and the others were lost.

**Behavior:**
1. **One turn, one reply.** Items with the same `media_group_id` in the same chat are held until no other item arrives for 1 second (`ALBUM_WINDOW_MS`; at most 10 items, Telegram's own limit, then the album goes at once). They are then handled as one message: one `Attached Telegram file(s)` / image block listing every file in the order of their message ids, one turn, one reply. The poll loop never waits for the hold.
2. **Text.** Every non-empty caption is kept (a file album can carry one per item), joined in message id order; none gives the usual default request. The reply goes to the addressed item in a group, else to the first captioned item.
3. **Groups.** The album is addressed to the bot when any item is (an `@mention` in a caption, or a reply to the bot; a slash command in a media caption is not addressed to the bot, as for a single message): an `@mention` on the first item no longer leaves the others behind. An album with no addressed item follows the usual rules (ignored, or read quietly in `all` mode), with a debug log line per item.
4. **Refusals stay per item.** An item over 20 MB, or an image in an unsupported format, is refused with its own plain reply to that item (as for a single message); the other items go on as one turn. An album with nothing left sends no turn.
5. **Retry.** [Try again] re-sends the whole album and does not download an item again that was already saved.
6. **Order.** A message the same sender sends right after an album (not part of it) sends the album at once, and the album is answered first.
7. **Not affected.** A message without a `media_group_id`, voice and audio messages, and two different albums in one chat (never merged, even when interleaved).
8. **Bounds.** At most 50 albums are held at once (the oldest goes early). A held album is dropped, with an info log line, when polling stops, also when its window ends while polling is stopping (an item that arrives after the stop is not held, also with a log line): its updates were already past the offset.

**Cost:** an album's reply starts about 1 second later than a single file's.

## Addendum: videos, round videos and GIFs
**Problem:** a video sent normally arrives as `message.video`, a round video as `message.video_note` and a GIF as `message.animation`. The bridge read none of these, so a video without a caption was dropped silently and one with a caption lost the video. (A video sent "as a file" is a `document` and already worked.)

**Behavior:**
1. **One file.** `incomingFileOf` (src/telegram-api.ts) returns the one file a message carries: the video, the round video, the GIF or the document. All of them follow the rules above: folder, safe name, 24 h cleanup, access and roles, group addressing, albums (also mixed with photos), retry, and an admin's attachment in a group reply.
2. **GIFs count once.** Telegram sets both `animation` and `document` to the same file; only the document is used. One whose type is `image/gif` stays an image, as before.
3. **Name.** Telegram's `file_name` when there is one, else `video`, `video_note` or `animation`. A name without an extension gets the one of its MIME type, else `.mp4`; an extension has at least one letter (`Lesson 1.5` has none).
4. **Caption.** It is the user's text; none (a round video never has one) gives the usual default request.
5. **Size.** Over 20 MB: one plain reply and no download. A video or round video gets `videoTooLarge` (4 languages; EN "This video is larger than 20 MB, the most a Telegram bot can download. Send a shorter or smaller video, or a link."); a GIF, or a video sent as a file, gets `fileTooLarge`. The sender's own file handled as an image (such as `image/gif`) has no size check, as before.
6. **Unknown size.** The download is tried; when Telegram answers "file is too big", or the download passes 20 MB, the item (a video or any other file, but not one handled as an image) gets the same reply instead of a failure with [Try again], and the rest of its album goes on. A replied-to file is not refused: see "Oversized replied-to file" above.
7. **Labels.** Where the Orca bot does not get the file (a reply that does not qualify, a learning mode line) a video shows as `[video: <name>]`, a GIF as `[file: <name>]`.
8. **Logs.** `video <ext> <bytes> bytes` for a video or round video, `document <ext> <bytes> bytes` for a GIF; never the name.

**Not included:** transcription, frame extraction, and sending videos to Telegram. The Orca bot gets the file only.
