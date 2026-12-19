# SPEC: item actions from Telegram (Done, Cancel) in /tasks

**Date:** 2026-12-16
**Status:** implemented. **Revised after a live test:** the plugin cannot run `orca bot item done|cancel` (see "CLI writes only from the bot's chat"), so Done/Cancel are relayed to the bot as a chat message. **Not live-verified** in this form. Builds on SPEC-task-detail.md (confirm flow of answers) and SPEC-rich-buttons.md.

## Scope
- **Done** and **Cancel** of an open item, each with a confirmation step. **Snooze is not provided for now** (by design: wait for an Orca CLI command; see below).
- Only **open** items (`planned`, `in_progress`, `waiting`, `needs_you`) get the actions; `done`/`canceled` (and unknown statuses) never.
- **Placement:** the **detail screen only**. The list is a two-column table (`#N` button | title); a third column with two more buttons per row would squeeze the title on a phone and cost five rows of buttons, so it is left out. The list stays unchanged; Back from the result refreshes it (the Back button re-reads the group).

## CLI writes only from the bot's chat (live finding, why this is a relay)
`orca bot item done|cancel` (like `set` and `comment`) is refused unless run from the bot's own chat session: "Only a bot writes items, from one of its own chats. Run this from the bot's chat." The plugin is a separate process, so it can never close items itself (reads, `item list` and `item show`, work; writes do not). It is the same limit as answering questions, so Done/Cancel use the **same relay as answers**: after the confirm step the plugin sends a short fixed-format English chat message to the bot (through `processAuthorizedMessage`, like a typed message of that person, no `reply_to_message` inheritance), and the bot runs the command itself. The first version called the CLI directly and failed with that alert; nothing was closed.

## CLI facts (verified against the CLI)
- `orca bot item done <n> [--note <text>] [--force --reason <text>] --json` — refuses while an open/draft PR, a live worker or an active wait is linked.
- `orca bot item cancel <n> --reason <text> [--force] --json` — reason required; fixed English text `canceled from Telegram`.
- (Run from the bot's chat only, see above.) `done` and `cancel` have **no `--expected-version`** flag in `--help` (only `set` has it). So the bridge cannot pass a version: it re-reads the item right before writing (`item show`, same owner check as every other /tasks tap) and refuses unless the item is still open. A change between that read and the write is a race the CLI would have to guard; listed as an open question.
- No CLI command sets `snoozedUntil`.

## Snooze: not implemented
The item JSON has `snoozedUntil`, but no command writes it (`bot item` has only add/set/comment/done/cancel/link/reassign/list/show). Nothing is built against a guessed command. A possible stand-in that is **not used**: `orca bot item set <n> --status waiting --note "Snoozed from Telegram"` (the Waiting status, without a wake-up time). Not provided for now: wait for a CLI command that sets it.

## Permission
- New role permission **`taskActions`** (panel label `/tasks: close items (Done, Cancel)` in four languages). **On by default for Full access and Member** (Members can use it too); **never for Stranger** (`STRANGER_FORBIDDEN`). It can still be unticked per role in the panel.
- **Migration** (the pattern of the `tasks` permission): Full access always keeps every permission (`normalizeRoles`); a **Member saved before this version gets `taskActions` once** (storage flag `migration.taskActionsPermission`, set on a fresh install too, so a later untick by an admin stays); a fresh install already has it in the default Member role.
- `permissionForCallback`: `t:k:…`, `t:z:…` need `taskActions` (the generic `t:` still needs `tasks`). A role without it gets the normal refusal line and an audit `refused`, and nothing is sent to the bot.
- The relay is a chat message to the bot, so `t:k:…`, `t:z:…` (like the answer buttons `t:a:…`, `t:y:…`) also need `chat`; without it the tap is refused the same way.
- The detail view shows the Done/Cancel buttons only to a role that has `taskActions` (and for open items).

## Callbacks (stateless, ≤ 64 bytes)
`t:<step>:<number>:<group>:<page>:<op>` with step `k` (ask: show the confirmation), `z` (confirm: relay to the bot), op `d` (done) or `c` (cancel). Longest: `t:z:999999999:in_progress:9999:d` = 32 bytes. No ids in text; the title in the confirmation is redacted then clipped. The former `t:f` (force) step is removed; an old `t:f` button on an earlier message is not an action any more (it shows the overview).

## Flow
1. Detail (open item, role has the permission): a row **✅ Done** (`success` style) / **✖ Cancel item** (`danger`), `t:k:…`. Rich path: a `buttons` block at the end of the content; plain path: the same row at the bottom, above Refresh/Back.
2. `t:k` → re-read the item; if gone or no longer open: alert "This task is no longer open." and the detail is shown again; else the **confirmation** (text names the action and `#n <title>`) with **Confirm** (`t:z`) and **Back** (to the detail) in the content (rich) / bottom (plain), like the answer confirmation.
3. `t:z` → re-read the item again (never trust the first read); gone or no longer open → refused as in step 2, nothing is sent. Otherwise the result screen is shown and the request is relayed to the bot:
   - Result screen (4 languages): "📨 Sent to the bot - it will close the item and the task list will show it as closed. #n <title>" with **‹ Back** (re-reads the list group). It makes **no claim** that the item is closed. Audit `taskAction` done (`relayed`); one info log line.
   - Relayed text (fixed English; only the number and the title vary). It does not say "the owner": the bot sees the real sender's label and role prompt, and the tapper may be any role with `taskActions`.
     - done: `Confirmed in Telegram: mark item #27 (<title>) as done. If the CLI refuses because of linked open work, tell me and do not force.`
     - cancel: `Confirmed in Telegram: cancel item #27 (<title>). Reason: canceled from Telegram.`
   - The title is redacted, then reduced to one line of plain words (control characters and line breaks become spaces; `` ` * _ ~ | < > ( ) [ ] { } " ' # @ \ `` removed), then clipped to 80 characters, so it cannot close the parentheses, add instructions or markup. The instruction text is constant.
   - If the relay fails, the usual "try again" path of a failed message applies; the screen already said "Sent to the bot" only because the request is queued for the bot, not because anything is closed.
4. **Force path removed.** "Done anyway" / "Cancel anyway" (`--force`) and the "open work linked" screen are gone, with their strings and tests: the plugin no longer sees the CLI's refusal (the bot runs the command), so it cannot decide to force. The relayed done text tells the bot to report a refusal and not to force; forcing stays a decision for the person in the bot's chat. No clean way to keep it.

## Rich and plain
Each new screen returns `text` + `keyboard` (plain: every action at the bottom) and `rich` (Confirm/Cancel in the content, no bottom keyboard except navigation), the same pattern as the answer confirmation. Button texts are plain, callbacks ≤ 64 bytes.

## i18n
New `tasks.detail` strings in English, Portuguese, Spanish, Chinese (the bridge's reply languages): button labels, confirmation, "sent to the bot" result and toast, not-open alert. The relayed text to the bot stays English.

## Not verified / open questions
1. Live check of the relay: that the bot runs `orca bot item done|cancel` from its chat on receiving the message, and reports a refusal because of linked open work.
2. No `--expected-version` for done/cancel: a change between the re-read and the bot's write is not guarded by the plugin.
3. The result screen is shown when the request is sent; the plugin does not wait to see the item closed (the list shows it after the bot has acted).
4. Snooze: waits for an Orca CLI command (decided).
5. Callback-query shape for rich buttons and the rich-message questions of SPEC-rich-buttons.md still apply.

## Tests
`tasks-format.test.ts`: callback parse/format (no `t:f`), byte limit, buttons only for open items and only with the flag, confirm/result views (rich + plain, redaction, clip), `closeMessage` text and title sanitising. `roles.test.ts`: the permission (Full and Member yes, Stranger never, callback mapping). `worker.test.ts`: the flow end to end with a fake bot relay (ask sends nothing, confirm relays the exact text, no direct CLI close exists, forged/long/markup title, already closed or gone item refused, permission refusal, audit, migration).
