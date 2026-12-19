# SPEC: /tasks level 3 — task detail (summary, activity, refresh)

**Date:** 2026-12-15
**Status:** revision 2, implemented. Builds on SPEC-tasks.md. The decisions of this revision override revision 1 and SPEC-tasks.md where they differ (see "Decisions").
**Answering the question from Telegram (revision 3):** the Orca CLI cannot answer as the owner (verified, see "Answering"), so the design is to **relay the answer to the Orca bot as a chat message**, through the bridge's normal path for a Telegram user's message. It is a *relayed* answer: the bot is asked to record it on the item; it is not the Orca UI's formal answer button.

> Rich rendering: the task buttons (level 2) and the answer options (level 3) are in-content `buttons` blocks, see SPEC-rich-buttons.md; the plain rendering described here is the fallback and is unchanged.

## Decisions (this revision)
1. **One tier.** Member and Full access see the SAME information: everyone with the `tasks` permission. Groups behave like private chats. The only thing never shown is internal ids: `uid`, bot ids, chat ids, `madeBy`, event/dispatch refs, device ids. (This also replaces SPEC-tasks' "Full access also sees the question" rule: level 2 now shows the question snippet to everyone.)
2. **UI.** Level 2 keeps text lines (`1. #31 Title`) plus a numbered button grid (one row of 5, 5 tasks per page), then `‹ page n/m ›` and `‹ Back`. Level 3 edits the same message: summary, then the latest 10 events chat-style (newest last); buttons `‹ older` `newer ›`, `🔄 Refresh`, `‹ Back` to the list page it came from. No cache, no server-side state, stateless callbacks anchored by event id.
3. **Answering from Telegram:** designed, blocked by the CLI, left as an open question.

## Levels
- **Level 1/2 (unchanged logic):** overview by category; category list, 5 per page.
- **Level 2 text:** header `🔴 Needs you (2) · page 1/3`, then one line per task `1. #31 <full title>` (number = position on the page; titles are redacted and clipped only at 300 chars as a safety bound for the 4096 limit). For Needs-you items a second line `   ❓ <question gist, ≤120 chars>`. Buttons: the digits `1`…`5` (label = position), one row of 5, callback `t:i:<number>:<group>:<page>`; then one row `‹` `page n/m` `›` (`page n/m` is a no-op button, callback `t:n`, answered silently) and `‹ Back`. Only one page: no nav row.
- **Level 3 (detail):** see "Layout". Edits the same message (`editMessageText` + `replyMarkup`, plain text, no parse mode).

## Data and commands (verified on real data, 2026-12-15)
Commands the bridge runs, all read-only, bot name from the chat binding:
- `orca bot item list --bot <bot> [--status …|--all] [--limit 100] [--cursor …] --json` (levels 1–2, as before).
- `orca bot item show <number> --json` → `result: { item, events }`. `orca bot item show <number> --after <eventId> --json` → same shape, only events after that id (verified: `show 27 --after e312` → `e313`, `e314`). **Not used**: older windows need the whole list and the whole answer is small (~11 KB for 36 events).
- `orca bot item show 99999 --json` → `ok:false, error.code "not_found", message "No item 99999 on this computer. …"`. The bridge maps a message matching `/No item \d+|not.?found/i` to "task not available".
- `show` is **not scoped to a bot** ("Numbers are per computer"; the machine can have several bots). The bridge therefore compares `item.owner.botId` with the binding's bot id and treats a mismatch as not available. The id is read for this check only and never shown.

**Finding on level 2 (bug in the previous round):** in `orca bot item list --json` and in `show`, `item.question` is an **object** `{eventId, text, gist, decisions:[{question, replies:[{label, recommended}]}]}` (null when none), not a string. The old parser read only strings, so the question snippet never appeared on real data. Revision 2 reads `gist` (else `text`) from the object and still accepts a plain string (in the list and in the detail). A `linked` event with no links is dropped. `/help` mentions the detail in all four languages.

### Item fields shown (whitelist; a fresh object is built from named fields, never "strip the bad ones")
| Field | Shown |
|---|---|
| `number`, `title`, `status` | yes |
| `description` | yes, clipped (400). Null in all samples; shape string (markdown) |
| `doneMeans` | yes |
| `wait`, `closeNote` | yes. Always null in samples; read as a string, or an object's string `text`/`note`/`reason`; anything else ignored |
| `question` | text (`gist`/`text`) and each decision with its option labels (`⭐` on `recommended`) |
| `links[]` | `title` (clipped 80), `state` (e.g. working/completed), `agent`; max 5. Never `ref`, `latest`, `host`, `pr`, `reason`, `report.*` (worker reports can be thousands of chars) |
| `uid`, `owner`, `assignee`, `chat`, `madeBy`, `version`, `lastEventId`, `othersLastEventId`, `snoozedUntil`, timestamps | never |

### Event kinds seen (12 items, ~140 events) and their rendering
| `kind` | `data` shape | Line (time `MM-DD HH:mm` local) |
|---|---|---|
| `made` | `{title, status, doneMeans, description?}` | `🆕 created` |
| `linked` | `{links:["dispatch:ctx_…"]}` | `🔗 linked worker` (kind before `:`: dispatch→worker, pr→PR, url/file/automation by name; the ref is never shown) |
| `status` | `{from, to, cause?, note?, actsFor?}` (`cause`: `answer`; `note` on →waiting; `actsFor` on →done) | `🔄 in progress → waiting` + ` — <note>` when `note` is a string |
| `commented` | bot: `{text}`; owner: `{text, requestId, answers:<eventId>}`; bot question: `{text, ask:{…}}` | `💬 bot: <text>` / `💬 owner: <text>`; `💬 owner (answer): <text>` when `answers` is present. `ask` is never read (its content is already in `text`). A bot comment that carries a question (lead ending in `?`, then ≥2 options as `- ` lines or ` - ` separated) is parsed defensively (`parseAskComment`): the lead (comment + question) is the comment line, then each option on its own line `   • <option>` (plain) or as a bullet list (rich; the table is closed before the list and a new one continues), `(recommended)` stripped (it may repeat) and shown once as `⭐`. No match: the text is shown unchanged |
| `edited` | `{fields:{title|doneMeans|…:{from,to}}}` | `✏️ title: "<from>" → "<to>"` per known string field (title, doneMeans, description; each value ≤60) |
| *(worker, from `item.links[]`)* | `startedAt`, `settledAt`, `state`, `title`, `report.subject` | `🤖 worker started: <link title>` at `startedAt`; when `settledAt` is present `🏁 worker done (<state>): <report.subject>` at `settledAt` (subject only, never `report.body`; no subject → state only). Synthetic ids `ws<i>` / `wd<i>` (link index) anchor paging |
| any other / future | any | skipped (not counted, not part of paging) |

`actor.kind` `bot` → "bot", `owner` → "owner", anything else → skipped label "someone". `botId`, `chatId`, `device` are never read. There is no "you": events carry no Telegram identity (the owner's `device` is an Orca device id), so the tapper cannot be matched to the owner; Members tapping see "owner" for the owner's comments.

**Workers in the timeline (revision 4).** Entries built from `item.links[]` are merged with the events and sorted by time (events first on a tie); the 10-entry window, `Activity a-b of n`, `‹ older`/`newer ›` all count merged entries. A `linked` event whose `dispatch:<ref>` matches a link's `ref` or `latest` (and that link has a title and `startedAt`) is not shown on its own: the "worker started" entry stands for it; other refs of the same event stay as `🔗 worker linked`. Refs are read for the match only and never shown. Titles, states and subjects are redacted before clipping (plain: ≤200, rich: ≤400, state ≤20); in rich blocks they are plain-string leaves. A link without `settledAt` (running) has only the started entry; without `startedAt` it has no started entry (its `linked` event stays). New labels `workerStarted`, `workerDone` in the 4 languages.

## Layout
Plain text, top to bottom (empty parts omitted):
```
#31 <title>
🟡 In progress
🎯 <doneMeans>
⏳ <wait>
📝 <closeNote>
📄 <description>
🔗 <link title> — <state> (<agent>)      (max 5)
❓ <question gist>
   <decision prompt>
   • <option> ⭐
Activity 5–14 of 36
08-12 21:40 💬 bot: …
…
```
Limits (Telegram: 4096 UTF-16 units; budget **3800**): summary fields clipped (doneMeans/wait/closeNote 300, description 400, question 500, ≤3 decisions, ≤8 options of ≤60, prompt ≤140). Event text ≤400 chars, newlines collapsed. Window = up to 10 events; the oldest are dropped from the window while the total exceeds the budget (at least one event is always kept, clipped further if needed); a summary over 2800 chars is rebuilt compact (description dropped, fields ≤150). Last resort hard clip at 4000. Redaction (`this.redact`) is applied to the whole text of every dynamic string **before** clipping (never to a pre-clipped prefix, which could leave part of a secret), and the finished text is redacted again. Level 2 shares a budget (≈3800 chars) across its 5 lines (page size 5): titles shrink from 300 chars only when needed (floor 40) so five long titles plus five 120-char questions still fit, with a final hard clip at 4000.

## Stateless callbacks (≤64 bytes)
- `t:s:<group>:<page>` / `t:l` — level 2 / 1 (as before; Back from detail = `t:s`).
- `t:i:<number>:<group>:<page>` — detail, **latest** window (also 🔄 Refresh on the latest window). Worst case `t:i:999999999:in_progress:9999` = 31 bytes.
- `t:e:<number>:<group>:<page>:<eventId>` — detail whose newest shown event is `<eventId>` (an older window; 🔄 Refresh there re-fetches the same anchor). `<eventId>` matches `[A-Za-z0-9_-]{1,12}`. Worst case 45 bytes.
- `t:n` — the inert `page n/m` button.
- `‹ older` anchors on the event just before the oldest shown; `newer ›` anchors on the **newest id N such that the next window starts at or before the event after the current newest** (so budget trimming never leaves a gap) and becomes `t:i` when that is the latest event. An anchor not found in the fresh answer falls back to the latest window. Events are append-only, so id anchors are stable (unlike level-2 page indexes).
- Every tap re-runs the CLI; permission `tasks` is checked first for every `t:` callback (`permissionForCallback`, unchanged).

## Errors
Same as SPEC-tasks (warn log, `emitState`, plain line for roles without `errorDetails` and in groups, redacted detail for `errorDetails` in private chats, alert on a button tap; "message is not modified" = success). A missing task or another bot's task: the message becomes `That task is not available anymore.` with `‹ Back`.

## Answering the question from Telegram (relayed answer, revision 3)
Why a relay: `orca bot item add|set|comment` are bot-only ("Only a bot writes items, from one of its own chats … your owner changes items in Orca"; `orca bot asks` likewise). An owner's answer in the Orca UI is a `commented` event by the owner with `answers:<question eventId>` and a `requestId` the CLI never exposes, followed by `status needs_you→in_progress, cause:"answer"` (verified on real items; the probe `orca bot item add` from a worker failed with `invalid_argument`, so no throwaway item exists). A bot comment would be written as the bot and would not answer the question. So the bridge says the answer to the bot, in chat, and the bot records it. **Consequence:** the item stays "Needs you" until the bot records it; the UI's formal answer is not produced. The bot may ask again or record it differently.

Buttons (level 3): for a question with `decisions[].replies[]`, one button per option under the detail (label = option label, clipped 40; with several decisions `<n>. <label>`; at most the 3 decisions × 8 options the summary shows). A question without decisions (free text) has no buttons; the detail adds a line "Reply to the bot in this chat to answer."

Stateless callbacks (≤ 64 bytes, worst case 49): `t:a:<number>:<group>:<page>:<questionEventId>:<decision>:<option>` asks for confirmation; `t:y:` + the same fields confirms. Cancel is the existing `t:i:<number>:<group>:<page>` (the detail). The eventId is the question's `eventId` (`[A-Za-z0-9_-]{1,12}`); decision and option are 1–2 digit indexes into the lists the detail showed.

Flow:
1. `t:a`: permission `tasks` (every `t:` callback). Re-run `orca bot item show <n> --json` (no cache), run the **answer check** below, and on success edit the same message into `Answer '<option>' on #<n> <title>?` with `[Confirm] [Cancel]`. No side effect.
2. `t:y`: re-run the show and the same answer check (never trusting the first one). On success: answer the tap with a short toast, edit the message to `📨 Sent your answer to the bot: '<option>'` (one button, back to the detail), then send the answer through `processAuthorizedMessage` with a synthetic message from the tapper (the same path as a typed Telegram message: sender label, role prompt, working line, reply forwarded to the chat, "Try again" on failure), text: `Answer to the question on item #<n> (<title>)[ — "<decision prompt>"]: <exact option label>. Please record it on the item.` (English, plain; title and prompt collapsed to one line, clipped; the bot answers in the chat's language). When the bot's turn ends the detail is refreshed (best effort).
3. **Answer check** (both steps): the item exists and `owner.botId` is the bound bot; its `question` exists and its `eventId` equals the callback's; the status is `needs_you`; decision and option indexes exist. Otherwise: nothing is sent, the tap is answered with a clear alert ("This question changed or was already answered."), the detail is refreshed (gone/other bot: the "not available" view), and the refusal is audited.
- Permission: a role needs `tasks` and `chat` to answer (`t:a`, `t:y`): the answer is a chat message to the bot, a bot turn with its reply in the chat, so a role that may not chat may not start one this way. Without `chat` the tap gets the normal refusal (info log, audit `refused`) and nothing is sent. Groups behave the same as private chats.
- Audit: new action `answer` (panel label in 4 languages): `done` with target `#<n>` after the relay is started, `refused` with `#<n>` when the check fails. The option text is not logged or audited.
- Not prevented: a second tap after the first sends again while the item is still "Needs you" (the bridge keeps no state); the first tap replaces the buttons with the "sent" notice to make that unlikely, and the bot can see both messages.

## Role permission
No change: `tasks` covers all levels. README: Members and everyone with `tasks` see all task details, comments and questions; uncheck `/tasks` for roles/groups that must not.

## i18n and README
`TasksTexts` gains (en, pt-BR, es, zh-CN): `older`, `newer`, `refresh`, `activity(from,to,total)`, `created`, `linkedWorker/linkedPr/linkedOther`, `actorBot`, `actorOwner`, `answered`, `gone`, `noActivity`, `fieldChanged`-style labels (`titleField`, `doneMeansField`, `descriptionField`). The four READMEs and the in-bot `/help` text mention the detail.

## Files
`src/tasks-format.ts` (detail parser, view, windows, callbacks, level-2 numbered grid), `src/orca-bridge.ts` (`showBotItem`), `src/worker.ts` (routing, the `FULL_ROLE_ID` question gate removed), `src/i18n.ts`, READMEs, tests in `src/tasks-format.test.ts`, `src/worker.test.ts`, `src/orca-bridge.test.ts` (mock runner method).

## Risks
- **Group exposure:** everyone in a group with `tasks` sees comments, questions, doneMeans. Accepted by design; mitigation is the permission checkbox (README says so).
- **Secrets in comments:** best-effort redaction (`this.redact`) before and after clipping; worker reports and `ask` bodies are never read.
- **Long text / 4096 limit:** clips, window trimming, hard clip.
- **Cross-bot:** owner id check; digits-only numbers.
- **Item changes between taps:** id anchors are stable; a vanished item shows "not available".
- **Level 2 rewrite** changes the visible list (tests updated).

## Acceptance Criteria
1. [x] Level 2: numbered text lines with full titles, numbered buttons 5 per row, `‹ page n/m ›`, Back; question snippet for Needs-you items for everyone (parser reads the real object shape).
2. [x] Tapping a number edits the message into the detail; Back returns to the same list page.
3. [x] Member and Full see identical detail; no uid/bot/chat/madeBy ids and no report bodies anywhere in the output (test with real-shaped fixture).
4. [x] Latest 10 events, newest last; `‹ older`/`newer ›` by event id without gaps; Refresh; ≤ 4096 chars.
5. [x] Other bots' items and missing items give "not available".
6. [x] Permission `tasks` on every callback; CLI errors as in SPEC-tasks.
7. [x] i18n in 4 languages; READMEs; typecheck, doc-check and the full suite pass.
8. [x] Answer buttons with confirmation, relayed to the bot as a chat message; stale-question, wrong-bot and permission checks; audit.

## Open questions
1. A relayed answer leaves the item "Needs you" until the bot records it. Should the bridge also tell the bot to use a specific command, or is the plain request enough?
2. `description` is shown (400 chars) because "everything else the CLI gives" is allowed; say if it should stay hidden.
3. Events show the actor as "owner" for the owner's comments; there is no way to say "you".
4. Link `report` bodies and subjects stay hidden (long worker reports).
5. Questions with several decisions get one button per option for each decision; each tap answers one decision. Is one message per decision fine?
