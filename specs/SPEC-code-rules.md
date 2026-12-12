# SPEC: Code rules and review checklist

**Date:** 2026-12-10
**Status:** draft (for the owner's review)

## Goal
Short rules for code in this bridge, so slow calls, unbounded caches and silent drops do not come back.
Reviewers (claude, agy) read the checklist at the bottom first.

## Rules
1. **No slow network call in the poll/accept path.**
   - [ ] The poll loop and the accept step never `await` a slow call (`getChatMember`, file downloads, Orca CLI, any Telegram request beyond the update itself).
   - [ ] Such calls run inside the per-chat queued job (`enqueueChatWork` in `src/worker.ts`), so one slow chat does not stall the others.
   - [ ] If a decision needs the result, queue first, decide inside the job.
2. **Every cache or Map is bounded.**
   - [ ] A size cap (evict oldest when full) and an expiry cleanup (TTL, swept on use or on a timer).
   - [ ] Entries are removed when the chat/bridge goes away.
   - [ ] The cap and TTL are named constants, not magic numbers.
3. **No silent drop.**
   - [ ] Every branch that refuses, ignores or drops a message writes a `debug` or `info` log with the reason (and chat id, role or command where relevant; never message text or tokens).
   - [ ] Refusals follow `SPEC-roles.md` (info with role name and command); see also `SPEC-debug-logs.md`.
4. **One helper per classification.**
   - [ ] The same question (for example "does this message have media?", `hasMedia`) is answered by one shared helper, not by copied checks.
   - [ ] If a second place needs it, extract or reuse; do not copy.
5. **Behaviour changes are written down.**
   - [ ] Who gets a notice, staleness windows, size limits and similar user-visible behaviour appear in the PR description and in the relevant `specs/` file, in the same PR.
   - [ ] Code and spec agree; if the code changes the rule, the spec changes too.
6. **Quoting someone else's attachment: the requester's role decides.**
   - [ ] When a user quotes or replies to an attachment sent by someone else, only the requester's (the quoting user's) role decides, and it needs `chat`.
   - [ ] The original sender's role is irrelevant; do not look it up or use it to allow or refuse.
   - [ ] The only exception is the Telegram-admin condition already in the feature.

## Review checklist (read first)
- [ ] **Async/queue paths:** is anything slow awaited outside `enqueueChatWork`? Can a job throw past the queue's catch? Is ordering inside one chat kept?
- [ ] **Cross-chat impact:** can one chat's slow or failing work delay, block or leak into another chat, bot or bridge?
- [ ] **Cache bounds:** every new Map/Set/array has a size cap and expiry cleanup.
- [ ] **Silent drops:** every new refuse/ignore/drop branch logs a reason.
- [ ] **Duplicated checks:** the same classification is not re-implemented.
- [ ] **Spec vs code:** compare the diff with the spec it touches (and with the PR description); flag any mismatch either way.
- [ ] **Behaviour changes** (notices, staleness windows, size limits) are listed in the PR description and the spec.
- [ ] **Quoted attachments:** only the requester's role decides (see rule 6). Flag any code that checks the original sender's role instead of the requester's, other than the Telegram-admin condition already in the feature.
