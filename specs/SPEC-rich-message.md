# SPEC: Telegram rich messages (`sendRichMessage`) in the bridge

**Date:** 2026-12-15
**Status:** implemented for /tasks and the helper on branch feat/rich-message (based on hd-test: /tasks + task detail); bot answers are a follow-up (see "Bot answers"). The owner will test live; nothing here was ever sent to a real Telegram chat.
**Source of truth:** https://core.telegram.org/bots/api (Bot API 10.3+, "Rich Message Formatting Options", `InputRichMessage`, `sendRichMessage`, `editMessageText`), re-read on 2026-12-15. Quoted facts below are from there; anything not in the docs is listed under "Unverified".

## Facts from the docs that this design relies on
- `sendRichMessage`: `chat_id`, `rich_message` (**required**, `InputRichMessage`), `reply_markup`, `reply_parameters`, `message_thread_id`, `disable_notification`, …
- `InputRichMessage` has **exactly one** of `markdown`, `html`, `blocks`; plus optional `media`, `is_rtl`, `skip_entity_detection`.
- `editMessageText`: `text` is "required if rich_message isn't specified" and `rich_message` is "required if text isn't specified", plus `reply_markup` (an `InlineKeyboardMarkup`). So editing a /tasks message in place works with `editMessageText` + `rich_message`; there is no separate edit method.
- Limits: 32768 UTF-8 characters, 500 blocks (nested blocks, list items, table rows, quotes and details count), 16 nesting levels, 50 media, 20 table columns. (Plain `text` stays 1–4096.)
- `blocks`: `RichText` is "a String for plain text, an Array of RichText, or" a formatted object (bold, italic, code, url, mention …). A plain string is plain text. Blocks used here: `heading` (`size` 1–6), `paragraph`, `table` (`cells`: rows of `{text, is_header, align}`, `is_bordered`, `is_striped`, `is_compact`, `caption`), `blockquote`/`expandable_blockquote` (`blocks`), `details` (`summary`, `blocks`, `is_open`), `list` (`items` with `blocks`), `divider`, `footer`, `buttons`, `pre`.
- `skip_entity_detection`: "Pass True to skip automatic detection of entities (URLs, e-mail addresses, username mentions, hashtags, cashtags, bot commands, phone numbers)". Clients show an "Open this link?" alert for inline links.
- Rich Markdown is GFM-compatible and "can contain arbitrary HTML", including `<tg-button type="callback_data" data="…">`, `![](http…)` media, `[x](tg://user?id=…)` mentions. Table cells hold inline formatting only. Rich HTML supports only `&lt; &gt; &amp; &quot; &apos; &nbsp; …` named entities plus numeric ones.

## Decisions
1. **`blocks` for everything the bridge builds itself (all of /tasks).** User-controlled text (titles, comments, question and option text, link titles) is put in the JSON as a **plain string** `RichText`. A plain string is text by construction, so there is nothing to escape and nothing to inject: no markdown syntax, no HTML tags, no `tg-button`, no `tg://` link can be created from it. Markdown/HTML would need an escaping function whose exact rules (does the Telegram parser honor `\*`? does `\<` stop a tag?) cannot be verified without a live Telegram. This is the main reason the owner's "markdown/blocks" is resolved to blocks for /tasks.
2. **`markdown` only for the bot's own answers** (an LLM's GFM), behind a sanitizer, as a follow-up (see "Bot answers").
3. **Old path stays as the fallback.** Every view keeps its current plain `text` (4096-safe, unchanged logic) next to the new blocks. When Telegram refuses the rich method, the same screen goes out as today.
4. **`reply_markup` is unchanged**: the same inline keyboard and callback data (`t:…`) under the rich message. Callback queries from a rich message carry the same `message` / `chat` / `from`, so `handleTasksButton`, `parseTasksCallback` and the stateless anchors do not change. **Superseded in part by SPEC-rich-buttons.md:** task rows and answer options now use `buttons` blocks in the rich rendering. Originally the `buttons` block (`tg-button`) was **not** used: it would duplicate the keyboard and the doc does not say how a callback from such a button reaches `callback_query.message` (unverified).
5. **`skip_entity_detection: true` on every message the bridge builds** (/tasks), so that a task title containing `@someone`, `/command`, `#tag`, a URL, a phone or a card number is not turned into a mention, command, link or notification. Cost: a URL in a task comment is no longer tappable. The owner can flip this (open question).
6. No `parse_mode`, no `media`, no `is_rtl` (no RTL detection today).

## The helper (`src/telegram-api.ts`)
```ts
createRichSender(client, hooks): { sendRich(token, params, options), editRich(token, params, options) }
params (send) = { chatId, rich: InputRichMessage, replyToMessageId?, replyMarkup?, fallback: { text, parseMode?, replyMarkup? } }
params (edit) = { chatId, messageId, rich, replyMarkup?, fallback: { text, parseMode?, replyMarkup? } }
```
- `TelegramClient` gets two thin methods: `sendRichMessage` (POST `sendRichMessage`, `rich_message`, `reply_parameters` with `allow_sending_without_reply`, `reply_markup`, same one-time flood-wait retry as `sendMessage`) and `editRichMessage` (POST `editMessageText` with `rich_message` instead of `text`). Both are wrapped by the worker's trace layer like the others.
- `sendRich` / `editRich` call the rich method and, **only when Telegram rejects the rich method itself**, call `sendMessage` / `editMessageText` with `fallback` (the screen's existing plain text, or HTML for the bot-answer path, with its own keyboard).
- Classification of a failed rich call (`classifyRichError`):
  - **unsupported** (sticky for the process): HTTP 404, or a description matching `method not found|unknown method|not implemented` → rich is not tried again until the worker restarts (a server that gains it is picked up by a restart; no retry timer, keeping it simple).
  - **invalid** (this call only): HTTP 400 that is not one of the *not about rich* errors below (rich parse error, unknown block, too many blocks/chars/levels, …).
  - **not a rich problem → rethrown, no fallback:** `message is not modified` (the worker already treats it as success), `message to edit not found`, `message can't be edited`, `chat not found`, 403 (blocked/kicked), 401, 429 (after the one retry), 5xx and transport errors.
- **Logged once at warn**, per kind (`unsupported`, `invalid`), with the error text; later fallbacks of the same kind log at debug. The hook is `hooks.onFallback({ kind, method, error, first })`, so the worker uses its `appendLog`. No message text is logged, only the error and sizes.
- A kill switch: `deps.richMessages === false` makes the worker use the old path directly (tests; later a bridge setting, see open questions).
- **Size guard:** `fitsRichLimits(rich)` (≤ 32768 characters of text, ≤ 500 blocks, nesting ≤ 16, ≤ 20 columns) is checked before sending. A view that would exceed it is sent on the plain path. Builders clip per field, so this is a safety net, not the normal way of fitting.

## /tasks screens
Each view function now returns `{ text, keyboard, rich }` where `rich = { blocks, keyboard? }`; `text`/`keyboard` are exactly what they were. `keyboard` under `rich` differs only where the rich page fits more (detail `‹ older` / `newer ›` anchors); the callbacks are anchored on event ids, so either keyboard works with either rendering.

| Screen | Blocks |
|---|---|
| **Overview** (`t:l`) | `heading` (first line of the title label), `paragraph` (the rest, "Pick a category"), `table` of category icon + name | count (no header row, so no new i18n). Keyboard unchanged. |
| **Group list** | `heading` (`🔴 Needs you (3) · page 1/2`), then a `table`: `#` (list number) \| `Task` (`#31 title`) \| for Needs you also `❓` (question gist). A header row with `#`, `Task`, `❓` (language-neutral). Titles clip at 300 chars, questions at 400, no shared-budget shrinking. Empty group: `heading` + `paragraph`. |
| **Detail** | `heading` size 3 `#31 title`; `paragraph` status; `paragraph`s for done-means / wait / close note; description (1500 chars) as `paragraph`; one `paragraph` per link (up to 5); the question as a `blockquote` (question text, per decision a `paragraph` and a `list` of options, ⭐ on the recommended); the free-text hint; then `heading` size 5 (the "Activity 3–10 of 12" label) and a `table` of the window: time \| what (actor, text). Events clip at 1500 chars, notes at 400. |
| **Confirm** | `paragraph`(s) of the confirm label (split on newlines). |
| **Sent notice / gone / stale** | `paragraph`(s) of the existing label. |
Not rich: failure lines (`tasks.failed…`), toasts (`answerCallbackQuery` text), the relayed answer sent *to the Orca bot* (it is a chat message to the bot, not shown to the user).

**Chunking.** /tasks never split messages; it clipped to ~4000. With rich, the clips are the per-field ones above and the window is still the latest 10 events (the window logic is kept: stateless `‹ older`/`newer ›` anchors); the budget that shrank a window to fit 4096 becomes 30000 characters, which 10 clipped events plus the summary can't reach, so the "drop the oldest event until it fits" loop stays only as a guard. The 4096 clip remains in the *plain* text only, for the fallback. `splitTelegramMessage` is unchanged and still used for plain output (help, failures, fallback of the bot answer).

## Escaping and redaction (user-controlled text)
- The bridge's `redact` runs on the text **before** clipping and before it becomes a `RichText` string, exactly as today (a clip first could cut a secret in half).
- Blocks: no escaping needed, see decision 1. Whitespace is collapsed by `clip()` as today, so one field is one line. `skip_entity_detection` closes the remaining implicit path (auto-links, `@mentions`, `/commands`).
- Never put user text in `url`, `callback_data`, `tg://` or any URL-typed field; the bridge builds none of those from task text. Link titles are labels, not URLs.
- If a screen is ever built with `markdown` or `html` (bot answers), the rules are in "Bot answers".

## Bot answers (follow-up, not implemented here)
Today: `extractAttachments` → `extractTablesFromMarkdown` (tables → PNG, marker in text) → `splitTelegramMessage(3500)` → `markdownToTelegramHtml` → `sendMessage` HTML → plain text fallback; attachments sent afterwards.
Proposal: after `extractAttachments`, send the text with `markdown` (tables stay real tables: the "PNG per table" path and `tableMarker` go away when rich works; ≤ 20 columns, larger tables keep the PNG), one message per 30000 characters instead of 3500, with `sendRich(fallback = today's HTML chunk, parseMode HTML)`; the old pipeline (PNG tables, HTML, 3500 chunks) stays **exactly** as the fallback.
Why it is not in this change: the answer is LLM text, and Rich Markdown "can contain arbitrary HTML", `tg-button callback_data`, `![](http…)` media (fetched by Telegram: tracking/exfiltration channel) and `tg://user?id=` mentions. A prompt-injected or merely chatty answer could forge `t:`/`r:` callbacks (run an automation, answer a task) or ping a user. It needs a fence-aware sanitizer (escape `<` outside code fences/spans, drop images and `tg://`/`javascript:`/non-http(s) links, keep `skip_entity_detection: true`) whose behavior can only be validated against the real Telegram parser, plus the attachment/table interplay. It should be done after the owner has seen /tasks rich messages live.

## i18n / README
- No new strings: tables use `#`, `Task`, `❓` and the existing labels; headings reuse the title/page labels.
- `README.md`: a short note under /tasks (rich message + automatic fallback). Translations (es, pt-BR, zh-CN) are left to the usual translation pass.
- Panel: nothing (no setting yet).

## Test plan (fakes only; the real API is never called)
- `telegram-api.test.ts`: `sendRichMessage`/`editRichMessage` bodies against the existing local fake-Telegram (`rich_message`, `reply_parameters`, `reply_markup`, no `text`); classification table (404, 400 parse, not modified, 403, 429, 5xx); fallback sends the plain call; warn once; sticky unsupported; rethrow cases; size guard.
- `rich-message.test.ts`: block builders, `fitsRichLimits` (chars, blocks, depth, columns), plain-string text stays a string.
- `tasks-format.test.ts`: every view has `rich`; a hostile title/comment/question (`*bold*`, `[x](tg://user?id=1)`, `<tg-button …>`, `@all`, `||spoiler||`) appears only as a string leaf, never as a typed block or URL field; redaction before clipping; windows (10 events, long events); text/keyboard unchanged.
- `worker.test.ts`: `/tasks` sends `sendRichMessage` with the keyboard and `skip_entity_detection`; a button edits with `rich_message`; 404 → plain `sendMessage` + one warn log, then no more rich calls; "not modified" stays success; kill switch.

## Risks
- A rich message that is **accepted but renders badly** (tables too wide on a phone, headings too big) gives no error, so no fallback. Mitigation: tables are small and the screens are simple blocks; the kill switch.
- Editing a message that was sent as plain with `rich_message`, or one sent rich with plain `text` (after a fallback mid-session), may be refused by Telegram; the edit then fails like any edit failure (callback toast), and the next `/tasks` starts clean.
- `sendRichMessage` may not be available for every bot/chat (groups, business, old clients). Old clients showing a "update Telegram" placeholder instead of content is the worst case and cannot be detected by the bridge.
- Backwards compat of the Orca CLI tests: the default test fake rejects the rich method with 404 so all existing /tasks tests keep exercising the plain path.

## Unverified (needs a live Telegram)
1. That the `blocks` shapes written here are accepted as written (field names come from the docs; no live call was made).
2. Client support and rendering: tables on phones, heading sizes, blockquote with nested lists, `is_compact`/`is_bordered` look, the "update Telegram" behavior of old clients.
3. That `skip_entity_detection` also leaves plain-string `RichText` untouched in blocks messages (documented for "text").
4. Exact error text and status Telegram returns for an unknown method / invalid block (the classifier uses 404 and 400 plus description patterns).
5. Editing plain ↔ rich on one message; "message is not modified" for identical rich edits; whether the callback's `message` carries the rich body (the bridge only needs ids).
6. Whether groups, forum topics (`message_thread_id`; the bridge sends none today) and channels accept it.
7. Whether rich messages count differently for rate limits.

## Open questions for the owner
1. Should the rich path be a bridge setting (panel checkbox "Rich messages", default on/off), or stay a constant with only the automatic fallback?
2. `skip_entity_detection: true` for /tasks: OK that task URLs are not tappable?
3. Tables for the group list and activity: keep, or prefer plain lists once seen on a phone?
4. Do bot answers go rich (follow-up, with the sanitizer above) or do you want to keep the HTML + PNG tables until rich is proven?
5. Show the rich `buttons` block instead of an inline keyboard in any screen? (Not done; the keyboard is the safe choice.)
6. Retry of "unsupported" after a while, or only on restart?

## Acceptance Criteria
- [ ] `/tasks` and every button screen go out as a rich message with the same keyboard; when Telegram answers 404/400 for the rich method, the same screen goes out as plain text, with one warn log.
- [ ] No user-controlled text can become a link, mention, command, button or formatting in a rich /tasks screen.
- [ ] Plain text path and its 4096 clips are unchanged.
- [ ] Bot answers are unchanged by this branch.
- [ ] `orca plugin test`, `orca plugin validate .` and the doc check pass.
