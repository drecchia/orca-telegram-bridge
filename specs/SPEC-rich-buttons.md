# SPEC: buttons inside rich messages (`buttons` block)

**Date:** 2026-12-16
**Status:** implemented on branch feat/rich-buttons, revised after live tests on feat/rich-buttons-2 … -5 (based on hd-test). **Not live-verified:** the real Telegram API is never called by the tests, and nothing here was ever sent to a real chat. See "Not verified" and "Open questions".
**Source of truth:** https://core.telegram.org/bots/api, re-read on 2026-12-16: `InputRichBlockButtons`, `RichMessageButton`, "Rich Message Limits". Builds on SPEC-rich-message.md (which deliberately did not use buttons) and SPEC-task-detail.md.

## Facts from the docs
- `InputRichBlockButtons` (HTML: `<tg-button-row>`): `type` = `"buttons"`, `buttons` = **1-8** `RichMessageButton`, optional `align` = `left | center | right`. "A list of buttons that are shown in one row."
- `RichMessageButton`: `text` (RichText: only plain text, custom emoji and datetime — no formatting), optional `style` = `danger | success | primary | link` ("link" = shown as a regular link without borders; **allowed only for callback buttons**), and exactly one of `url`, `callback_data` (**1-64 bytes**), `web_app`, … besides `text`/`style`.
- Limits: 32768 characters, 500 blocks, 16 nesting levels, 20 table columns.

## Decisions
1. **Content buttons are `buttons` blocks in `rich.blocks`; the bottom `reply_markup` of the rich rendering keeps only navigation** (‹ page n/m ›, Back, ‹ older / newer ›, Refresh). No action appears in both.
2. **The plain fallback is unchanged.** Every view still returns `text` + `keyboard` with every action as a bottom button, exactly as before; `rich.keyboard` is the bottom keyboard of the rich rendering (without the actions that moved into the content). Whenever the bridge falls back (rich unsupported, rejected, over a limit, kill switch) the plain text goes out with the full `keyboard`, so no action is ever lost.
3. **Callbacks are identical to before:** the same `t:i:…` and `t:a:…` strings from the same functions, stateless, ≤ 64 bytes. A button whose callback would exceed 64 bytes is not put in the content (it stays in the bottom keyboard); none does today, a test pins it.
4. **Button text is plain text, clipped, redacted before clipping**, no internal ids (the visible `#31` is the item number, which the lists already show). Style `link` for the task rows (looks like a tappable title), no style for answer options.
5. **Row splitting:** a generic `buttonRows(buttons, align)` splits any list into blocks of ≤ 8. The task list and the answer options use one button per block (titles and labels are long), so a row never holds 8 labels. `fitsRichLimits` counts each buttons block as a block and the button text as characters.

## Screens
- **/tasks level 1 (categories), revision 5:** heading, then **one table**: the category as a link-style button in the left cell (`🔴 Needs you`, callback `t:s:<group>:0` as before) and the count in the right cell. Nothing is left for the bottom, so the rich message goes out with **no `reply_markup`** (the worker maps an empty rich keyboard to none). Previous layout (behind the constant below): one `buttons` block per category with the count in the text.
- **/tasks level 2 (task list), revision 5:** **one table, one row per task (5 per page)**: the number button `#32` (link style, callback `t:i:<n>:<group>:<page>` as before) in the left cell, the full title as wrapped text in the right cell (redacted, then clipped at 300), and for Needs you ` — ❓ <question gist>` appended in the same cell (clipped at 400). A button no longer needs a line of its own (rounds 2-4 had a button row above each title). Bottom keyboard: `‹ page n/m ›` and Back only. A number button whose callback exceeded 64 bytes keeps its numbered button at the bottom (none does today). Previous layout (button row, then title paragraph, then ❓ paragraph) is kept behind `LIST_BUTTONS_IN_TABLE = false` (or `buttonsInTable: false`), for both levels. Fallback unchanged (numbered text lines + numbered button grid at the bottom; the category buttons at the bottom).
  - **Buttons in table cells:** same construction (`{type:'button', button}` as a cell's `RichText`) as the options table of the detail (revision 4), which the owner's live test of the detail screen showed Telegram accepts. Docs reading is in the revision 4 note below. A refused message falls back to plain as always.
- **Task detail (revision 4, closer to the Orca item page):** top of the message: only the title heading, the `Activity` heading and **one unbroken events table** (time order, worker rows included). At the end, **one box** (a `blockquote`, the only block that gives a visible frame) holds, in order: the status line, done means, wait, close note, description and links; then, if the item has a pending question, each decision's question in **bold** and its options. The status/description lines are in the box **also when there is no pending question**, for a consistent layout (always: title, activity, box). Callbacks unchanged.
  - **Buttons inside table cells — what the docs say (read 2026-12-16, https://core.telegram.org/bots/api):** `RichBlockTableCell.text` is a `RichText`; `RichText` is "a String, an Array of RichText, or" one of the listed types, which **includes `RichTextButton`** (`{type:"button", button: RichMessageButton}`); the HTML example shows buttons inline in a paragraph (`<p>Inline buttons: <tg-button …>`). So by the schema a cell may hold a button; no sentence says a cell may *not*, but no example shows it in a table either. **Not verified live**, and not verified that a table may sit inside a `blockquote`.
  - **Layout A (default, `OPTION_BUTTONS_IN_TABLE = true`):** the options are a table inside the box, one row per option: `#` number | a `link`-style button with the option text (⭐ on the recommended), like the Orca question card. Callback `t:a:…`.
  - **Layout B (fallback, flip the constant or pass `optionsInTable: false`):** the box holds the numbered list `1. Red`, `2. Green ⭐`, and directly under the box the `buttons` blocks carry the same numbers and text (`1 · Red`, `2 · Green ⭐`).
  - If an answer callback were invalid (> 64 bytes) the options are numbered text in the box and all answer buttons stay at the bottom.
  - **The comment context is shown once:** the pending comment's table row shows only its context (or ❓); the box repeats it only when that row is outside the shown window of events (so it is never lost). A free-text question shows the hint in the box, and `❓ text` only in that same window case. Not pending (answered, unparseable): the row is shown unchanged.
  - Bottom keyboard: `‹ older` / `newer ›`, Refresh, Back.
- **Plain fallback of the detail:** unchanged layout (summary with the question and the options **numbered** `1. Red`, then the activity); the pending question comment's row shows only its context so the question and options appear once each, and every answer is a bottom button (labels as before).
- **Confirm (`t:y` step):** Confirm (style `success`) and Cancel are buttons in the content, directly under the confirm text, same callbacks; no bottom keyboard. Fallback keeps both at the bottom.
- Sent and gone views: unchanged (their single button is navigation and stays at the bottom).

## Not verified
- That a message without `reply_markup` (levels 1 and confirm) is accepted by `sendRichMessage` / `editMessageText` with only content buttons, and that an edit without `reply_markup` clears the previous keyboard on a rich message. (never run against Telegram)
- That the live Bot API accepts `buttons` blocks with `style: "link"` inside `sendRichMessage` / `editMessageText`; the shape follows the docs only.
- That the callback of a rich button arrives as a normal `callback_query` with `message`, `chat`, `from` and the `data`, so `handleTasksButton` works unchanged.
- Rendering on any client.

## Open questions
0. Does a table cell accept a `button` RichText, and a `table` inside a `blockquote`? If either is refused the whole message goes out plain (existing fallback); flip `OPTION_BUTTONS_IN_TABLE` for layout B.
1. **callback_query shape** for rich buttons (see above); also `setMySettings.callback_query_mode` (`inline_message_id` instead of `message`) was added in the same API generation and would break `message`-based handling if enabled.
2. **Per-message button limit.** The docs state 1-8 buttons per block and 500 blocks, but not a total of buttons per message (the keyboard has 100). The bridge sends at most 5 task buttons or 24 option buttons.
3. **Older clients** that do not know rich messages: unknown whether they show the buttons or a "update your app" placeholder. The bridge cannot detect it per user.
4. Whether a `link` button is tappable-looking enough, or `primary` reads better; and whether buttons may sit inside a `blockquote` (the bridge puts them at the top level, directly after the quote).
5. A rejected message because of a `buttons` block is classified `invalid` and sent plain (existing logic), which silently drops the in-content layout; there is no per-feature switch.

## Tests
All in `src/tasks-format.test.ts` (and the adapted `/tasks` test in `src/worker.test.ts`): row splitting (≤ 8, order, align), callback byte limit, `fitsRichLimits` counting (also nested buttons), group list (buttons in content, callbacks identical to the old grid, nav-only bottom keyboard, fallback keyboard unchanged, redact-before-clip), detail (options under the question, callbacks identical, no duplicates in the bottom keyboard, non-answerable question has none).
