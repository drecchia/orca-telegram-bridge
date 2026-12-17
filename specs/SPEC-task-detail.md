# SPEC: /tasks level 3 — task detail (summary, activity, refresh)

**Date:** 2026-12-15
**Status:** revision 2, implemented on branch feat/task-detail. Builds on SPEC-tasks.md (feat/tasks-command, e84caa0). Owner decisions of this round override revision 1 and SPEC-tasks.md where they differ (see "Owner decisions").
**Answering the question from Telegram is NOT implemented**: the Orca CLI has no way to answer as the owner (verified, see "Answering"). It is an open question, not a workaround.

## Owner decisions (this round)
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
- `show` is **not scoped to a bot** ("Numbers are per computer"; the machine has 5 bots). The bridge therefore compares `item.owner.botId` with the binding's bot id and treats a mismatch as not available. The id is read for this check only and never shown.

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
| `commented` | bot: `{text}`; owner: `{text, requestId, answers:<eventId>}`; bot question: `{text, ask:{…}}` | `💬 bot: <text>` / `💬 owner: <text>`; `💬 owner (answer): <text>` when `answers` is present. `ask` is never read (its content is already in `text`) |
| `edited` | `{fields:{title|doneMeans|…:{from,to}}}` | `✏️ title: "<from>" → "<to>"` per known string field (title, doneMeans, description; each value ≤60) |
| any other / future | any | skipped (not counted, not part of paging) |

`actor.kind` `bot` → "bot", `owner` → "owner", anything else → skipped label "someone". `botId`, `chatId`, `device` are never read. There is no "you": events carry no Telegram identity (the owner's `device` is an Orca device id), so the tapper cannot be matched to the owner; Members tapping see "owner" for the owner's comments.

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

## Answering the question from Telegram (open question, not implemented)
What I checked:
- `orca bot item --help`: `add, set, comment, done, cancel, link, reassign, list, show`. `orca bot item comment --help`, `orca bot item set --help`: they are **bot** commands ("Only a bot writes items, from one of its own chats … your owner changes items in Orca"; "Your owner answers with a quick reply or in their own words, as a normal comment; it comes in your mail and moves the item to In progress"). `orca bot asks` is also bot-only ("a bot lists only its own asks").
- Real data: an owner's answer is an event `commented` with `actor.kind:"owner"`, `data:{text:"<option label>", requestId, answers:"<eventId of the question>"}` followed by `status needs_you→in_progress, cause:"answer"` — written by the Orca UI, using a request id the CLI never exposes.
- Probe: running `orca bot item add --title … --json` from this worker (not a bot chat) fails with `invalid_argument: Only a bot writes items, from one of its own chats. Run this from the bot's chat; your owner changes items in Orca.` No throwaway item could be created, and none exists. `set`/`comment` would write as the **bot**, with `actor.kind:"bot"`: not an answer, it would not carry `answers`, would not clear the question or move the status.
- Conclusion: there is no clean CLI way to answer as the owner. A chat message to the bot ("my answer to #27: Yes") is possible through the bridge's existing dispatch, but it is a different thing: the bot reads it as chat, the item UI does not mark the question answered. Per the owner's rule that is not implemented as a workaround.
- Revision 2 therefore shows the question and its options as **text only** (no answer buttons).

Design ready if Orca adds an owner-side answer command (e.g. `orca bot item answer <n> --question <eventId> --option <label>`):
- Under the detail, one button per option: `t:a:<number>:<decision>:<option>` (≤ 24 bytes); tap → confirmation `Answer '<option>'? [Confirm] [Cancel]` (`t:y:<n>:<d>:<o>:<questionEventId>` / Cancel = back to detail).
- Staleness: the bridge re-reads the item, and refuses with a clear message unless `question.eventId` equals the id in the callback and the option still exists at that index.
- Only roles with `tasks` (same as Members, owner's decision); audit action `task-answer` with number and option label (not the free text); after answering, edit the message to the refreshed detail.

## Role permission
No change: `tasks` covers all levels. README: Members and everyone with `tasks` see all task details, comments and questions; uncheck `/tasks` for roles/groups that must not.

## i18n and README
`TasksTexts` gains (en, pt-BR, es, zh-CN): `older`, `newer`, `refresh`, `activity(from,to,total)`, `created`, `linkedWorker/linkedPr/linkedOther`, `actorBot`, `actorOwner`, `answered`, `gone`, `noActivity`, `fieldChanged`-style labels (`titleField`, `doneMeansField`, `descriptionField`). The four READMEs and the in-bot `/help` text mention the detail.

## Files
`src/tasks-format.ts` (detail parser, view, windows, callbacks, level-2 numbered grid), `src/orca-bridge.ts` (`showBotItem`), `src/worker.ts` (routing, the `FULL_ROLE_ID` question gate removed), `src/i18n.ts`, READMEs, tests in `src/tasks-format.test.ts`, `src/worker.test.ts`, `src/orca-bridge.test.ts` (mock runner method).

## Risks
- **Group exposure:** everyone in a group with `tasks` sees comments, questions, doneMeans. Owner accepted it; mitigation is the permission checkbox (README says so).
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
8. [ ] Answer buttons: blocked by the CLI, open question.

## Open questions for the owner
1. **Answering:** the CLI cannot answer as the owner. Options: (a) wait for an Orca command that answers an item's question; (b) send the answer to the bot as a chat message through the bridge (the bot would act on it, but the item stays "needs you" in the UI until the bot updates it); (c) leave it read-only. Which?
2. `description` is shown (400 chars) because "everything else the CLI gives" is allowed; say if it should stay hidden.
3. Events show the actor as "owner" for the owner's comments; there is no way to say "you". OK?
4. Link `report` bodies and subjects stay hidden (long worker reports). OK, or show the one-line `subject`?
