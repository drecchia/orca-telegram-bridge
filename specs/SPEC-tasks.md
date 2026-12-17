# SPEC: /tasks — browse the Orca bot's tasks (items) from Telegram

**Date:** 2026-12-15
**Status:** implemented on branch feat/tasks-command. Owner decisions: inline keyboard only, no cache and no server-side state, no arguments; new role permission `tasks`; Member sees number + title only; Full access also sees the `question` of Needs you items. **Superseded by SPEC-task-detail.md rev 2: one tier, everyone with `tasks` sees the same, and the list is numbered with a button grid.**

## What it does
`/tasks` (aliases `/items`, `/todo`; only `/tasks` is in the `/` menu) shows the tasks Orca tracks for the bridge's Orca bot (`orca bot item …`), grouped by status, as an inline keyboard that edits one message.

- **Level 1 (overview):** one message with one button per non-empty category, with its count: `🔴 Needs you (2)`, `🟡 In progress (3)`, `⏳ Waiting (1)`, `📋 Planned (4)`, `✅ Closed (25)`, and `❔ Other (n)` only when needed. Counts come from the `counts` field of `orca bot item list --bot <bot> --json`. No tasks at all: one friendly line, no buttons.
- **Level 2 (category):** tap a category: the same message becomes the task list of that category, 5 per page, with `‹` `›` buttons (only where there is a previous/next page) and `‹ Back` to level 1. A page line shows `page 2/3`.
- Switching level or page is `editMessageText` on the same message (buttons included). A tap that changes nothing (Telegram "message is not modified") counts as success: the tap is answered, nothing is logged or reported; any other edit failure is reported like a CLI failure.

## Statuses (verified against real `orca bot item list --json`)
- `orca bot item set --help` names the statuses as `planned | in-progress | waiting | needs-you | done | canceled` (the `--status` flag form, hyphenated).
- In JSON, both `counts` keys and `item.status` use underscores. **Confirmed** on real data: `done`, `canceled`, `in_progress`. **Inferred, not seen with an item in it** (no real bot had one): `needs_you`, `waiting`, `planned`.
- `--status` accepts the hyphen or the underscore form for `in-progress`; an unknown status is not an error, it returns an empty list. So a wrong guess shows as "empty", never as a failure.
- The bridge therefore normalizes every status string it receives (lower case, `-` and spaces → `_`, `needsyou` → `needs_you`, `inprogress` → `in_progress`, `cancelled` → `canceled`) and maps it to a group: Needs you = `needs_you`; In progress = `in_progress`; Waiting = `waiting`; Planned = `planned`; Closed = `done` + `canceled`. **Any other status goes to an Other group; nothing is dropped.**
- Fetch per group: `--status needs-you`, `in-progress`, `waiting`, `planned`, `done,canceled`; Other: `--all`, then keep the items whose normalized status is not a known one.

## Stateless callbacks
`callback_data` (limit 64 bytes) holds everything; the bridge keeps no state and no cache:
- `t:l` — level 1 (Back). Re-runs `orca bot item list --bot <bot> --json` for the counts.
- `t:s:<group>:<page>` — a category page; `<group>` is `needs_you`, `in_progress`, `waiting`, `planned`, `closed` or `other`; `<page>` is 0-based.
- Every tap re-runs `orca bot item list --bot <bot> --status <status> --limit 100 --json`; if the answer has a `nextCursor` the bridge keeps following it (`--cursor`, at most 10 requests = 1000 items), then slices the page. A page past the end is clamped to the last page. Items can change between taps, so a page can shift by one; that is accepted.
- `permissionForCallback('t:…')` = `tasks`, checked before anything runs, like every button.
- The bot name is the bridge's own (the chat binding's), never taken from the callback.

## Role permission
- New `RolePermission` `tasks`, labelled "/tasks" in the panel's Roles editor (4 languages).
- **Full access** always has it. **Member** has it by default (`defaultRoles`). **Stranger** never has it (`STRANGER_FORBIDDEN`: Stranger can be anyone on Telegram).
- **Migration:** a Member role saved before this release lacks `tasks`. Once, when bridges are loaded and the plugin storage key `migration.tasksPermission` is not set, `tasks` is added to the built-in Member role of every stored bridge, the list is saved and the key set. After that the owner's choice (unchecking it) is kept. Custom roles are not touched.
- `permissionForCommand`: `/tasks`, `/items`, `/todo` → `tasks`. They must be mapped, or the aliases would go to the Orca bot as chat.
- **Groups:** one permission for private and group chats (owner's decision). **Risk to note:** in a group, a Member (or a group id listed as Member) lets everyone in that group see the titles of the bot's tasks, and a group message is visible to all members. The owner can uncheck `/tasks` for the role used for groups.

## What is shown (whitelist)
- The CLI output is parsed through a whitelist: only `number`, `title`, `status`, `question` are ever read from an item; `counts` and `nextCursor` from the result. `description`, `doneMeans`, `closeNote`, `wait`, `links`, `chat`, `owner`/`assignee`, `uid` and anything the CLI adds later never reach the bridge's output, for any role.
- Everyone with `tasks`: `#<number> <title>`; titles are redacted (`this.redact`, tokens/paths) and truncated (~80 chars).
- **Full access only** (the built-in role, not any role that merely has `tasks`): under a Needs you item, its `question`, redacted and truncated to ~120 chars. Nothing else extra.
- Closed items show number + title only.

## Errors and empty states
- CLI failure: `appendLog('warn', 'orca-cli', …)` like `/automations`, `emitState()`. A role with `errorDetails`, in a private chat, gets the redacted, truncated detail (like the [Details] button, never in a group); any other role, and anyone in a group, gets one plain line ("Could not get the tasks right now."). On a button tap the text is shown as an alert (toast) and the list on screen stays.
- Empty category (it changed since the overview): "Nothing here." with `‹ Back`. No tasks at all: "No tasks yet. 🎉".
- No arguments are used: `/tasks foo` behaves like `/tasks`.
- No audit entry for listing (read-only, like `/automations`); a refusal by role is audited as for every command (`refused`).

## Files
`src/roles.ts` (permission, defaults, mappings), `src/orca-bridge.ts` (`listBotItems`, whitelist parser), new pure `src/tasks-format.ts` (groups, callbacks, text, keyboard) with tests, `src/telegram-api.ts` (`editMessageText` gets optional `replyMarkup`), `src/worker.ts` (command, callback, migration), `src/i18n.ts` and `src/panel-i18n.ts` (4 languages), 4 READMEs.

## Acceptance Criteria
1. [x] `/tasks`, `/items`, `/todo` send the overview with one button per non-empty category and its count; the menu lists only `/tasks`, only for roles that have the permission.
2. [x] A category button edits the same message into that category's titles, 5 per page, with working `‹` `›` and Back; out-of-range pages are clamped; more than 100 items are chained through `nextCursor`.
3. [x] Full access and the default Member have `tasks`; Stranger never; a Member saved before this release gets it once, and unchecking it afterwards sticks.
4. [x] A role without `tasks` is refused for the commands and the buttons, and the CLI is not called.
5. [x] Member sees number + title only; Full access also sees the truncated `question` on Needs you items; description, doneMeans, closeNote, links, chat, owner, uid and `wait` never appear.
6. [x] Unknown statuses appear under Other, never dropped.
7. [x] CLI failure: plain line for Member and in any group, redacted detail for `errorDetails` in private chats; a warn is logged.
8. [x] i18n and the Roles editor in en, pt-BR, es, zh-CN; the four READMEs list the command and the permission.
9. [x] Typecheck and the full test suite pass.
