// /tasks: the pure parts. Groups the statuses of `orca bot item list --json`, parses its answer
// through a whitelist, and builds the texts and inline keyboards of the two levels. No state: every
// button carries what it needs in its callback data (`t:l`, `t:s:<group>:<page>`).
import { buttonRows, isValidCallbackButton, cell, heading, paragraph, paragraphs, quote, richChars, table, type RichBlock, type RichButton, type RichTableCell, type RichText } from './rich-message'

/** The one page of `orca bot item list --json` the bridge keeps: only what may ever be shown. */
export type BotItem = { number: number; title: string; status: string; question?: string }
export type BotItemPage = { counts: Record<string, number>; items: BotItem[]; nextCursor: string | null }

export const TASK_GROUPS = ['needs_you', 'in_progress', 'waiting', 'planned', 'closed', 'other'] as const
export type TaskGroup = (typeof TASK_GROUPS)[number]

export const TASKS_PAGE_SIZE = 5
export const TASK_TITLE_CHARS = 80
export const TASK_QUESTION_CHARS = 120

const GROUP_ICON: Record<TaskGroup, string> = {
  needs_you: '🔴',
  in_progress: '🟡',
  waiting: '⏳',
  planned: '📋',
  closed: '✅',
  other: '❔'
}

// `--status` values per group (the CLI's hyphenated form). Other is read with --all and filtered.
export const GROUP_CLI_STATUS: Record<Exclude<TaskGroup, 'other'>, string> = {
  needs_you: 'needs-you',
  in_progress: 'in-progress',
  waiting: 'waiting',
  planned: 'planned',
  closed: 'done,canceled'
}

/** "In-Progress", "needs you", "cancelled" → the underscore form the JSON uses. */
export function normalizeStatus(status: string): string {
  const s = status.trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (s === 'needsyou') return 'needs_you'
  if (s === 'inprogress') return 'in_progress'
  if (s === 'cancelled') return 'canceled'
  return s
}

export function groupOfStatus(status: string): TaskGroup {
  switch (normalizeStatus(status)) {
    case 'needs_you':
      return 'needs_you'
    case 'in_progress':
      return 'in_progress'
    case 'waiting':
      return 'waiting'
    case 'planned':
      return 'planned'
    case 'done':
    case 'canceled':
      return 'closed'
    default:
      return 'other'
  }
}

/** The group counts from the `counts` map; unknown statuses add up under Other. */
export function groupCounts(counts: Record<string, number>): Record<TaskGroup, number> {
  const out: Record<TaskGroup, number> = { needs_you: 0, in_progress: 0, waiting: 0, planned: 0, closed: 0, other: 0 }
  for (const [status, n] of Object.entries(counts)) out[groupOfStatus(status)] += n
  return out
}

/** The short text of an item's question: `question` is an object `{gist, text, …}` in real answers (a string is tolerated). */
function questionText(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim()
  if (typeof raw === 'object' && raw !== null) {
    const q = raw as Record<string, unknown>
    for (const key of ['gist', 'text']) if (typeof q[key] === 'string' && (q[key] as string).trim()) return (q[key] as string).trim()
  }
  return ''
}

/**
 * Whitelist: reads only number, title, status and question of each item, and counts and nextCursor.
 * Whatever else the CLI sends (description, links, chat, owner, uid …) is dropped here.
 */
export function parseBotItemPage(result: unknown): BotItemPage {
  const r = (typeof result === 'object' && result !== null ? result : {}) as Record<string, unknown>
  const counts: Record<string, number> = {}
  if (typeof r.counts === 'object' && r.counts !== null) {
    for (const [status, n] of Object.entries(r.counts)) {
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) counts[status] = n
    }
  }
  const items: BotItem[] = []
  for (const raw of Array.isArray(r.items) ? r.items : []) {
    if (typeof raw !== 'object' || raw === null) continue
    const i = raw as Record<string, unknown>
    if (typeof i.number !== 'number' || typeof i.title !== 'string') continue
    items.push({
      number: i.number,
      title: i.title,
      status: typeof i.status === 'string' ? i.status : '',
      ...(questionText(i.question) ? { question: questionText(i.question) } : {})
    })
  }
  return { counts, items, nextCursor: typeof r.nextCursor === 'string' && r.nextCursor ? r.nextCursor : null }
}

export type TasksCallback =
  | { kind: 'overview' }
  | { kind: 'group'; group: TaskGroup; page: number }
  // Level 3. `anchor` = the newest event to show (null = the latest window).
  | { kind: 'detail'; number: number; group: TaskGroup; page: number; anchor: string | null }
  | { kind: 'noop' }
  // Answer a question's option: 'ask' shows the confirmation, 'confirm' sends it.
  // Done / Cancel of an open item: 'ask' shows the confirmation, 'confirm' relays the request to the bot.
  | { kind: 'action'; step: 'ask' | 'confirm'; op: 'done' | 'cancel'; number: number; group: TaskGroup; page: number }
  | { kind: 'answer'; step: 'ask' | 'confirm'; number: number; group: TaskGroup; page: number; eventId: string; decision: number; option: number }

export const tasksOverviewData = 't:l'
export const tasksNoopData = 't:n'
export const tasksGroupData = (group: TaskGroup, page: number) => `t:s:${group}:${page}`
export const tasksDetailData = (number: number, group: TaskGroup, page: number, anchor: string | null) =>
  anchor ? `t:e:${number}:${group}:${page}:${anchor}` : `t:i:${number}:${group}:${page}`

export const tasksActionData = (step: 'ask' | 'confirm', op: 'done' | 'cancel', number: number, group: TaskGroup, page: number) =>
  `t:${step === 'ask' ? 'k' : 'z'}:${number}:${group}:${page}:${op === 'done' ? 'd' : 'c'}`

/** An item the actions apply to: planned, in progress, waiting or waiting on the owner. Closed and unknown statuses are not. */
export function isOpenStatus(status: string): boolean {
  return ['planned', 'in_progress', 'waiting', 'needs_you'].includes(normalizeStatus(status))
}

export const tasksAnswerData = (
  step: 'ask' | 'confirm',
  number: number,
  group: TaskGroup,
  page: number,
  eventId: string,
  decision: number,
  option: number
) => `t:${step === 'ask' ? 'a' : 'y'}:${number}:${group}:${page}:${eventId}:${decision}:${option}`

/** Null when the data is not a /tasks button, or malformed (an unknown group is not guessed). */
export function parseTasksCallback(data: string): TasksCallback | null {
  if (data === tasksOverviewData) return { kind: 'overview' }
  if (data === tasksNoopData) return { kind: 'noop' }
  const m = /^t:s:([a-z_]+):(\d{1,4})$/.exec(data)
  if (m && (TASK_GROUPS as readonly string[]).includes(m[1])) return { kind: 'group', group: m[1] as TaskGroup, page: Number(m[2]) }
  const k = /^t:([kz]):(\d{1,9}):([a-z_]+):(\d{1,4}):([dc])$/.exec(data)
  if (k && (TASK_GROUPS as readonly string[]).includes(k[3])) {
    return { kind: 'action', step: k[1] === 'k' ? 'ask' : 'confirm', op: k[5] === 'd' ? 'done' : 'cancel', number: Number(k[2]), group: k[3] as TaskGroup, page: Number(k[4]) }
  }
  const a = /^t:([ay]):(\d{1,9}):([a-z_]+):(\d{1,4}):([A-Za-z0-9_-]{1,12}):(\d{1,2}):(\d{1,2})$/.exec(data)
  if (a && (TASK_GROUPS as readonly string[]).includes(a[3])) {
    return { kind: 'answer', step: a[1] === 'a' ? 'ask' : 'confirm', number: Number(a[2]), group: a[3] as TaskGroup, page: Number(a[4]), eventId: a[5], decision: Number(a[6]), option: Number(a[7]) }
  }
  const d = /^t:([ie]):(\d{1,9}):([a-z_]+):(\d{1,4})(?::([A-Za-z0-9_-]{1,12}))?$/.exec(data)
  if (!d || !(TASK_GROUPS as readonly string[]).includes(d[3]) || (d[1] === 'e') !== (d[5] !== undefined)) return null
  return { kind: 'detail', number: Number(d[2]), group: d[3] as TaskGroup, page: Number(d[4]), anchor: d[5] ?? null }
}

export type TasksLabels = {
  title: (botName: string) => string
  groups: Record<TaskGroup, string>
  page: (page: number, pages: number) => string
  back: string
  empty: string
  groupEmpty: string
  detail: DetailLabels
}

export type DetailLabels = {
  older: string
  newer: string
  refresh: string
  gone: string
  noActivity: string
  activity: (from: number, to: number, total: number) => string
  status: Record<'needs_you' | 'in_progress' | 'waiting' | 'planned' | 'done' | 'canceled', string>
  created: string
  linkedWorker: string
  linkedPr: string
  linkedOther: (kind: string) => string
  workerStarted: string
  workerDone: string
  actorBot: string
  actorOwner: string
  actorOther: string
  answered: string
  // Answering a question: the buttons' confirmation, notices and refusals.
  confirmAnswer: (option: string, number: number, title: string) => string
  confirm: string
  cancel: string
  sentAnswer: (option: string) => string
  sentToast: string
  staleQuestion: string
  freeTextHint: string
  fields: Record<'title' | 'doneMeans' | 'description', string>
  actions: ActionLabels
}

/** Done / Cancel of an item (SPEC-task-actions.md). */
export type ActionLabels = {
  done: string
  cancelItem: string
  confirmDone: (number: number, title: string) => string
  confirmCancel: (number: number, title: string) => string
  // After Confirm: the request went to the bot; nothing is claimed as closed yet.
  sent: (number: number, title: string) => string
  sentToast: string
  notOpen: string
}

export type Keyboard = { inline_keyboard: { text: string; callback_data: string }[][] }

/** The rich (blocks) rendering of a screen; `keyboard` absent = the view's own. */
export type RichView = { blocks: RichBlock[]; keyboard?: Keyboard }
/**
 * One /tasks screen: `text` + `keyboard` are the plain rendering (4096-safe, the fallback and the
 * pre-rich behavior); `rich` is the same screen as rich-message blocks, which Telegram accepts up to 32768 characters.
 */
export type TasksView = { text: string; keyboard?: Keyboard; rich: RichView }

/**
 * Rich lists (categories, tasks): a table with the link-style button in the left cell and the text in the right
 * one (`true`), or the previous layout, a button row per item (`false`). Buttons in cells are the construction of the
 * detail's options table; flip this if Telegram ever refuses it (a refused message goes out plain anyway).
 */
export const LIST_BUTTONS_IN_TABLE = true
const cellButton = (b: RichButton): RichText => ({ type: 'button', button: b })

export function overviewView(
  botName: string,
  counts: Record<string, number>,
  labels: TasksLabels,
  layout: { buttonsInTable?: boolean } = {}
): TasksView {
  const inTable = layout.buttonsInTable ?? LIST_BUTTONS_IN_TABLE
  const grouped = groupCounts(counts)
  const shown = TASK_GROUPS.filter((g) => grouped[g] > 0)
  const rows = shown.map((g) => [{ text: `${GROUP_ICON[g]} ${labels.groups[g]} (${grouped[g]})`, callback_data: tasksGroupData(g, 0) }])
  if (rows.length === 0) return { text: labels.empty, rich: { blocks: paragraphs(labels.empty) } }
  const [first, ...rest] = labels.title(botName).split('\n')
  // Rich: one button per category in the content (count in the text); nothing is left for the bottom.
  const blocks: RichBlock[] = [
    heading(first, 3),
    ...paragraphs(rest.join('\n')),
    ...(inTable
      ? [table(shown.map((g) => [cell(cellButton({ text: `${GROUP_ICON[g]} ${labels.groups[g]}`, callback_data: tasksGroupData(g, 0), style: 'link' })), cell(String(grouped[g]))]))]
      : shown.flatMap((g) => buttonRows([{ text: `${GROUP_ICON[g]} ${labels.groups[g]} (${grouped[g]})`, callback_data: tasksGroupData(g, 0) }])))
  ]
  return { text: labels.title(botName), keyboard: { inline_keyboard: rows }, rich: { blocks, keyboard: { inline_keyboard: [] } } }
}

export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

/** The items of one group, from a status-filtered list (Other: from an --all list). */
export function itemsOfGroup(group: TaskGroup, items: BotItem[]): BotItem[] {
  return group === 'other' ? items.filter((i) => groupOfStatus(i.status) === 'other') : items
}

const TASK_LINE_CHARS = 300
// Rich messages hold 32768 characters, so a field is clipped for readability, not to share 4096.
const RICH_TITLE_CHARS = 300
const RICH_QUESTION_CHARS = 400
const BUTTONS_PER_ROW = 5

/**
 * One page of one group: numbered text lines (`1. #31 Title`, the question's gist under a Needs you
 * item), a numbered button grid (5 per row) that opens the detail, then `‹ page n/m ›` and Back.
 * `redact` is the bridge's secret masker. A page past the end is clamped.
 */
export function groupView(
  group: TaskGroup,
  items: BotItem[],
  page: number,
  opts: { redact: (text: string) => string; buttonsInTable?: boolean },
  labels: TasksLabels
): TasksView & { keyboard: Keyboard } {
  const back = [{ text: labels.back, callback_data: tasksOverviewData }]
  if (items.length === 0) {
    return {
      text: `${GROUP_ICON[group]} ${labels.groups[group]}\n\n${labels.groupEmpty}`,
      keyboard: { inline_keyboard: [back] },
      rich: { blocks: [heading(`${GROUP_ICON[group]} ${labels.groups[group]}`, 3), paragraph(labels.groupEmpty)] }
    }
  }
  const pages = Math.ceil(items.length / TASKS_PAGE_SIZE)
  const current = Math.min(Math.max(0, page), pages - 1)
  const shown = items.slice(current * TASKS_PAGE_SIZE, (current + 1) * TASKS_PAGE_SIZE)
  // up to 5 titles of 300 chars plus 5 questions would pass Telegram's 4096: share a budget per line.
  const withQuestion = group === 'needs_you'
  const titleMax = Math.max(40, Math.min(TASK_LINE_CHARS, Math.floor(DETAIL_BUDGET / shown.length) - 20 - (withQuestion ? TASK_QUESTION_CHARS + 6 : 0)))
  const lines = shown.map((item, n) => {
    const line = `${n + 1}. #${item.number} ${clip(opts.redact(item.title), titleMax)}`
    return withQuestion && item.question ? `${line}\n   ❓ ${clip(opts.redact(item.question), TASK_QUESTION_CHARS)}` : line
  })
  const grid: Keyboard['inline_keyboard'] = []
  shown.forEach((item, n) => {
    if (n % BUTTONS_PER_ROW === 0) grid.push([])
    grid[grid.length - 1].push({ text: String(n + 1), callback_data: tasksDetailData(item.number, group, current, null) })
  })
  const nav: Keyboard['inline_keyboard'][number] = []
  if (pages > 1) {
    if (current > 0) nav.push({ text: '‹', callback_data: tasksGroupData(group, current - 1) })
    nav.push({ text: labels.page(current + 1, pages), callback_data: tasksNoopData })
    if (current < pages - 1) nav.push({ text: '›', callback_data: tasksGroupData(group, current + 1) })
  }
  const header = `${GROUP_ICON[group]} ${labels.groups[group]} (${items.length})${pages > 1 ? ` · ${labels.page(current + 1, pages)}` : ''}`
  const text = `${header}\n\n${lines.join('\n')}`
  // Rich, table layout: one row per task, the number button (`#32`, same callback as the numbered grid, link style)
  // in the left cell and the full title (+ the question gist for Needs you) as wrapped text in the right one, so a
  // button needs no line of its own. Row layout (constant off): a button row, then the title paragraph. Paging and
  // Back stay in the bottom keyboard. A number button that cannot be one (callback over 64 bytes) keeps its numbered
  // button at the bottom.
  const inTable = opts.buttonsInTable ?? LIST_BUTTONS_IN_TABLE
  const body: RichBlock[] = []
  const rows: RichTableCell[][] = []
  const leftover: Keyboard['inline_keyboard'][number] = []
  shown.forEach((item, n) => {
    const button: RichButton = { text: `#${item.number}`, callback_data: tasksDetailData(item.number, group, current, null), style: 'link' }
    const valid = isValidCallbackButton(button)
    if (!valid) leftover.push({ text: String(n + 1), callback_data: button.callback_data })
    const title = clip(opts.redact(item.title), RICH_TITLE_CHARS)
    const question = withQuestion && item.question ? clip(opts.redact(item.question), RICH_QUESTION_CHARS) : ''
    if (inTable) {
      rows.push([cell(valid ? cellButton(button) : `#${item.number}`), cell(question ? `${title} — ❓ ${question}` : title)])
    } else {
      if (valid) body.push(...buttonRows([button]))
      body.push(paragraph(title))
      if (question) body.push(paragraph(`❓ ${question}`))
    }
  })
  if (inTable) body.push(table(rows))
  const keyboard = { inline_keyboard: [...grid, ...(nav.length ? [nav] : []), back] }
  const richKeyboard = { inline_keyboard: [...(leftover.length ? [leftover] : []), ...(nav.length ? [nav] : []), back] }
  return {
    text: text.length > DETAIL_HARD_LIMIT ? `${text.slice(0, DETAIL_HARD_LIMIT - 1)}…` : text,
    keyboard,
    rich: { blocks: [heading(header, 3), ...body], keyboard: richKeyboard }
  }
}

// ---- Level 3: one task's detail ----

export type TaskDecision = { question: string; replies: { label: string; recommended: boolean }[] }
/** A bot comment that carries a question: the lead (comment + question) and its options. */
export type AskComment = { lead: string; options: { label: string; recommended: boolean }[] }
export type TaskEvent = {
  id: string
  at: number
  actor: 'bot' | 'owner' | 'other'
  what:
    | { kind: 'made' }
    | { kind: 'linked'; linkKinds: string[] }
    | { kind: 'workerStarted'; title: string }
    | { kind: 'workerDone'; state: string; subject: string }
    | { kind: 'status'; from: string; to: string; note?: string }
    | { kind: 'commented'; text: string; answered: boolean; ask?: AskComment }
    | { kind: 'edited'; changes: { field: 'title' | 'doneMeans' | 'description'; from: string; to: string }[] }
}
/** Everything the detail may show. Internal ids (uid, bot, chat, madeBy, refs, devices) are not in this type. */
export type TaskDetail = {
  number: number
  title: string
  status: string
  description?: string
  doneMeans?: string
  wait?: string
  closeNote?: string
  question?: { eventId: string; text: string; decisions: TaskDecision[] }
  links: { title: string; state: string; agent: string }[]
  events: TaskEvent[]
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
/** A string, or an object's `text`/`note`/`reason` (the shape of wait and closeNote was never seen with a value). */
const textOf = (v: unknown): string => (typeof v === 'string' ? v.trim() : str(obj(v).text) || str(obj(v).note) || str(obj(v).reason))

/**
 * Defensive parse of the bot's question comment: "<comment> <question>? - <opt> (recommended) (recommended) - <opt> ..."
 * (options on their own `- ` lines, or all on one line once newlines are collapsed). Null when it does not match:
 * the lead must end with "?" and there must be at least two non-empty options.
 */
export function parseAskComment(text: string): AskComment | null {
  const multiline = /\n[ \t]*[-•][ \t]+/.test(text)
  const parts = multiline ? text.split(/\n[ \t]*[-•][ \t]+/) : text.split(/\s-\s+/)
  if (parts.length < 3) return null
  const lead = parts[0].replace(/\s+/g, ' ').trim()
  if (!lead.endsWith('?')) return null
  const options: AskComment['options'] = []
  for (const raw of parts.slice(1)) {
    const label = raw.replace(/\(recommended\)/gi, '').replace(/\s+/g, ' ').trim()
    if (!label) return null
    options.push({ label, recommended: /\(recommended\)/i.test(raw) })
  }
  return { lead, options }
}

const EDITABLE = ['title', 'doneMeans', 'description'] as const

function parseEvent(raw: unknown): TaskEvent | null {
  const e = obj(raw)
  const id = str(e.id)
  if (!/^[A-Za-z0-9_-]{1,12}$/.test(id) || typeof e.at !== 'number' || !Number.isFinite(e.at)) return null
  const actorKind = str(obj(e.actor).kind)
  const actor = actorKind === 'bot' ? 'bot' : actorKind === 'owner' ? 'owner' : 'other'
  const data = obj(e.data)
  switch (e.kind) {
    case 'made':
      return { id, at: e.at, actor, what: { kind: 'made' } }
    case 'linked': {
      const linkKinds = (Array.isArray(data.links) ? data.links : []).map((l) => (typeof l === 'string' ? l.split(':')[0] : '')).filter(Boolean)
      if (linkKinds.length === 0) return null
      return { id, at: e.at, actor, what: { kind: 'linked', linkKinds } }
    }
    case 'status': {
      const note = str(data.note)
      return { id, at: e.at, actor, what: { kind: 'status', from: str(data.from), to: str(data.to), ...(note ? { note } : {}) } }
    }
    case 'commented': {
      const text = str(data.text)
      if (!text) return null
      const ask = parseAskComment(text)
      return { id, at: e.at, actor, what: { kind: 'commented', text, answered: typeof data.answers === 'string' && data.answers !== '', ...(ask ? { ask } : {}) } }
    }
    case 'edited': {
      const fields = obj(data.fields)
      const changes = EDITABLE.flatMap((field) => {
        const c = obj(fields[field])
        return typeof c.from === 'string' || typeof c.to === 'string' ? [{ field, from: str(c.from), to: str(c.to) }] : []
      })
      return changes.length ? { id, at: e.at, actor, what: { kind: 'edited', changes } } : null
    }
    default:
      return null // an event kind this bridge does not know is never shown
  }
}

/**
 * The events plus one "worker started" entry per link (at `startedAt`) and a "worker done" entry
 * (at `settledAt`, with state and `report.subject`; never the report body), sorted by time (events
 * first on a tie). A `linked` event whose dispatch refs match a link is not shown on its own: the
 * "worker started" entry stands for it. Refs are read here for that match only and never kept.
 * Entry ids (`ws<i>`, `wd<i>`) are synthetic and stay valid as paging anchors.
 */
function mergeWorkers(rawLinks: unknown[], rawEvents: unknown[]): TaskEvent[] {
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
  // One rule for both: a dispatch link with a title and a finite startedAt gets a "worker started" entry and replaces its `linked` event.
  const starts = (l: Record<string, unknown>) => str(l.kind) === 'dispatch' && !!str(l.title) && ok(l.startedAt)
  const refs = new Set<string>()
  for (const raw of rawLinks) {
    const l = obj(raw)
    if (!starts(l)) continue
    for (const r of [str(l.ref), str(l.latest)]) if (r) refs.add(`dispatch:${r}`)
  }
  const events = rawEvents
    .map((raw) => {
      const e = obj(raw)
      if (e.kind !== 'linked' || !Array.isArray(obj(e.data).links)) return raw
      const rest = (obj(e.data).links as unknown[]).filter((x) => !(typeof x === 'string' && refs.has(x)))
      return { ...e, data: { ...obj(e.data), links: rest } }
    })
    .map(parseEvent)
    .filter((e): e is TaskEvent => e !== null)
  const workers: TaskEvent[] = []
  rawLinks.forEach((raw, i) => {
    const l = obj(raw)
    if (str(l.kind) !== 'dispatch' || !str(l.title)) return
    if (ok(l.startedAt)) workers.push({ id: `ws${i}`, at: l.startedAt, actor: 'other', what: { kind: 'workerStarted', title: str(l.title) } })
    if (ok(l.settledAt)) workers.push({ id: `wd${i}`, at: l.settledAt, actor: 'other', what: { kind: 'workerDone', state: str(l.state), subject: str(obj(l.report).subject) } })
  })
  return [...events, ...workers].map((e, i) => ({ e, i })).sort((a, b) => a.e.at - b.e.at || a.i - b.i).map((x) => x.e)
}

/**
 * Whitelist for `orca bot item show --json`: a new object is built from named fields only.
 * `ownerBotId` and `ownerBotName` are returned apart, for the owner check; never part of what is shown.
 */
export function parseTaskDetail(result: unknown): { detail: TaskDetail; ownerBotId: string; ownerBotName: string } | null {
  const r = obj(result)
  const item = obj(r.item)
  if (typeof item.number !== 'number' || typeof item.title !== 'string') return null
  const q = obj(item.question)
  const questionString = typeof item.question === 'string' ? item.question.trim() : ''
  const decisions: TaskDecision[] = (Array.isArray(q.decisions) ? q.decisions : []).map((d) => ({
    question: str(obj(d).question),
    replies: (Array.isArray(obj(d).replies) ? (obj(d).replies as unknown[]) : [])
      .map((x) => ({ label: str(obj(x).label), recommended: obj(x).recommended === true }))
      .filter((x) => x.label)
  }))
  const rawLinks = Array.isArray(item.links) ? item.links : []
  const qText = str(q.gist) || str(q.text) || questionString
  const detail: TaskDetail = {
    number: item.number,
    title: item.title,
    status: str(item.status),
    ...(textOf(item.description) ? { description: textOf(item.description) } : {}),
    ...(textOf(item.doneMeans) ? { doneMeans: textOf(item.doneMeans) } : {}),
    ...(textOf(item.wait) ? { wait: textOf(item.wait) } : {}),
    ...(textOf(item.closeNote) ? { closeNote: textOf(item.closeNote) } : {}),
    ...(qText || decisions.length ? { question: { eventId: /^[A-Za-z0-9_-]{1,12}$/.test(str(q.eventId)) ? str(q.eventId) : '', text: qText, decisions } } : {}),
    links: (Array.isArray(item.links) ? item.links : [])
      .map((l) => ({ title: str(obj(l).title), state: str(obj(l).state), agent: str(obj(l).agent) }))
      .filter((l) => l.title),
    events: mergeWorkers(rawLinks, Array.isArray(r.events) ? r.events : [])
  }
  return { detail, ownerBotId: str(obj(item.owner).botId), ownerBotName: str(obj(item.owner).name) }
}

const MAX_DECISIONS = 3
const MAX_OPTIONS = 8
export const DETAIL_WINDOW = 10
export const DETAIL_BUDGET = 3800
const DETAIL_HARD_LIMIT = 4000
const EVENT_TEXT_CHARS = 400
// Characters of text the rich detail may hold (the doc limit is 32768; the rest is headroom).
const RICH_BUDGET = 30000

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}
/** `MM-DD HH:mm` in the bridge machine's local time. */
export function formatEventTime(at: number): string {
  const d = new Date(at)
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function statusLabel(status: string, l: DetailLabels): string {
  const n = normalizeStatus(status) as keyof DetailLabels['status']
  const icon = GROUP_ICON[groupOfStatus(status)]
  return `${icon} ${l.status[n] ?? status.replace(/[_-]+/g, ' ')}`
}

/** [time, what]: the plain line is `time what`; the rich table has one column each. */
function eventParts(
  e: TaskEvent,
  safe: (text: string, max: number) => string,
  l: DetailLabels,
  max: { text: number; note: number; field: number },
  // shown: the comment text to show instead of the whole question comment (the pending question is shown apart);
  // inlineOptions: an answered question's options go in the same cell (a rich table cannot hold a list).
  mode: { shown?: string; inlineOptions?: boolean } = {}
): [string, string] {
  const who = e.actor === 'bot' ? l.actorBot : e.actor === 'owner' ? l.actorOwner : l.actorOther
  const time = formatEventTime(e.at)
  const w = e.what
  const st = (s: string) => l.status[normalizeStatus(s) as keyof DetailLabels['status']] ?? s.replace(/[_-]+/g, ' ')
  switch (w.kind) {
    case 'made':
      return [time, `🆕 ${l.created}`]
    case 'linked':
      return [
        time,
        `🔗 ${w.linkKinds.map((k) => (k === 'dispatch' ? l.linkedWorker : k === 'pr' ? l.linkedPr : l.linkedOther(safe(k, 20)))).join(', ')}`
      ]
    case 'workerStarted':
      return [time, `🤖 ${l.workerStarted}: ${safe(w.title, max.note)}`]
    case 'workerDone':
      return [time, `🏁 ${l.workerDone}${w.state ? ` (${safe(w.state, 20)})` : ''}${w.subject ? `: ${safe(w.subject, max.note)}` : ''}`]
    case 'status':
      return [time, `🔄 ${st(w.from)} → ${st(w.to)}${w.note ? ` — ${safe(w.note, max.note)}` : ''}`]
    case 'commented':
      return [
        time,
        `💬 ${who}${w.answered ? ` (${l.answered})` : ''}: ${
          mode.shown !== undefined
            ? safe(mode.shown, max.text)
            : w.ask
              ? mode.inlineOptions
                ? `${safe(w.ask.lead, max.text)} ▸ ${w.ask.options.slice(0, MAX_OPTIONS * 2).map((o) => `${safe(o.label, 100)}${o.recommended ? ' ⭐' : ''}`).join(' · ')}`
                : safe(w.ask.lead, max.text)
              : safe(w.text, max.text)
        }`
      ]
    case 'edited':
      return [time, `✏️ ${w.changes.map((c) => `${l.fields[c.field]}: "${safe(c.from, max.field)}" → "${safe(c.to, max.field)}"`).join('; ')}`]
  }
}

/** Option labels of a question comment, one per entry, the recommended marker shown once (⭐, as in the summary). */
function eventOptions(e: TaskEvent, safe: (text: string, max: number) => string): string[] {
  return e.what.kind === 'commented' && e.what.ask ? e.what.ask.options.slice(0, MAX_OPTIONS * 2).map((o) => `${safe(o.label, 100)}${o.recommended ? ' ⭐' : ''}`) : []
}

/**
 * The question comment that is still pending is shown once, as the question (below the activity in the rich
 * detail, in the summary in the plain one); its row keeps only the comment's context, or a bare ❓. Only when the
 * comment parsed as a question (defensive: otherwise the text is shown unchanged) and it is the item's open question.
 */
function pendingShown(d: TaskDetail, e: TaskEvent): string | undefined {
  const q = d.question
  if (!q || !q.eventId || q.eventId !== e.id || e.what.kind !== 'commented' || !e.what.ask || e.what.answered) return undefined
  if (normalizeStatus(d.status) !== 'needs_you') return undefined
  return q.text || '❓'
}

const PLAIN_EVENT_MAX = { text: EVENT_TEXT_CHARS, note: 200, field: 60 }
const RICH_EVENT_MAX = { text: 1500, note: 400, field: 200 }

function eventLine(e: TaskEvent, safe: (text: string, max: number) => string, l: DetailLabels, d: TaskDetail): string {
  const shown = pendingShown(d, e)
  const [time, what] = eventParts(e, safe, l, PLAIN_EVENT_MAX, { shown })
  return [`${time} ${what}`, ...(shown === undefined ? eventOptions(e, safe).map((o) => `   • ${o}`) : [])].join('\n')
}

function summaryText(d: TaskDetail, safe: (text: string, max: number) => string, l: DetailLabels, compact: boolean): string {
  const k = compact ? 150 : 300
  const out = [`#${d.number} ${safe(d.title, 200)}`, statusLabel(d.status, l)]
  if (d.doneMeans) out.push(`🎯 ${safe(d.doneMeans, k)}`)
  if (d.wait) out.push(`⏳ ${safe(d.wait, k)}`)
  if (d.closeNote) out.push(`📝 ${safe(d.closeNote, k)}`)
  if (d.description && !compact) out.push(`📄 ${safe(d.description, 400)}`)
  for (const link of d.links.slice(0, 5)) {
    out.push(`🔗 ${safe(link.title, 80)}${link.state ? ` — ${safe(link.state, 20)}` : ''}${link.agent ? ` (${safe(link.agent, 20)})` : ''}`)
  }
  if (d.question) {
    if (d.question.text) out.push(`❓ ${safe(d.question.text, compact ? 200 : 500)}`)
    if (d.question.decisions.length === 0 && normalizeStatus(d.status) === 'needs_you') out.push(`   ${l.freeTextHint}`)
    for (const dec of d.question.decisions.slice(0, MAX_DECISIONS)) {
      if (dec.question) out.push(`   ${safe(dec.question, 140)}`)
      dec.replies.slice(0, MAX_OPTIONS).forEach((r, oi) => out.push(`   ${oi + 1}. ${safe(r.label, 60)}${r.recommended ? ' ⭐' : ''}`))
    }
  }
  return out.join('\n')
}

/** The summary as blocks. Every user-controlled string is a plain-string leaf. */
function summaryBlocks(d: TaskDetail, safe: (text: string, max: number) => string, l: DetailLabels): RichBlock[] {
  const out: RichBlock[] = [paragraph(statusLabel(d.status, l))]
  if (d.doneMeans) out.push(paragraph(`🎯 ${safe(d.doneMeans, 600)}`))
  if (d.wait) out.push(paragraph(`⏳ ${safe(d.wait, 600)}`))
  if (d.closeNote) out.push(paragraph(`📝 ${safe(d.closeNote, 600)}`))
  if (d.description) out.push(paragraph(`📄 ${safe(d.description, 1500)}`))
  for (const link of d.links.slice(0, 5)) {
    out.push(paragraph(`🔗 ${safe(link.title, 120)}${link.state ? ` — ${safe(link.state, 20)}` : ''}${link.agent ? ` (${safe(link.agent, 20)})` : ''}`))
  }
  return out
}

/**
 * Whether an option is a button in a table cell (a `RichText` may hold a `button`, so a cell may: docs, "RichText" and
 * "RichTextButton"; never seen live) or the fallback layout: a numbered list in the box and numbered buttons
 * (`1 · Red`) right under it. One switch, so it can be flipped.
 */
export const OPTION_BUTTONS_IN_TABLE = true

/**
 * The box at the end of the rich detail: ONE blockquote with the status, done-means, wait, close note, description
 * and links lines, then the pending question (each decision's question in bold) with its options. Returns the box
 * and, in the fallback layout, the buttons that go directly under it. `inline` is empty when an answer button is
 * invalid (callback over 64 bytes): the options are then plain numbered lines and the buttons stay in the bottom
 * keyboard, so no action is lost. `showContext`: the comment context is not in a visible table row, so it is here.
 */
function detailBox(
  d: TaskDetail,
  safe: (text: string, max: number) => string,
  l: DetailLabels,
  inline: { text: string; callback_data: string; label: string }[][],
  showContext: boolean,
  inTable: boolean
): RichBlock[] {
  const inner: RichBlock[] = summaryBlocks(d, safe, l)
  const under: RichBlock[] = []
  const q = d.question
  if (q) {
    const freeText = q.decisions.length === 0
    if (q.text && showContext) inner.push(paragraph(freeText ? `❓ ${safe(q.text, 1000)}` : safe(q.text, 1000)))
    if (freeText && normalizeStatus(d.status) === 'needs_you') inner.push(paragraph(l.freeTextHint))
    q.decisions.slice(0, MAX_DECISIONS).forEach((dec, di) => {
      if (dec.question) inner.push(paragraph([{ type: 'bold', text: `❓ ${safe(dec.question, 300)}` }]))
      const labels = dec.replies.slice(0, MAX_OPTIONS).map((r) => `${safe(r.label, 100)}${r.recommended ? ' ⭐' : ''}`)
      const buttons = inline[di] ?? []
      if (buttons.length > 0 && inTable) {
        inner.push(
          table(buttons.map((b, oi) => [cell(String(oi + 1)), cell({ type: 'button', button: { text: labels[oi] ?? b.label, callback_data: b.callback_data, style: 'link' } })]))
        )
      } else {
        labels.forEach((t, oi) => inner.push(paragraph(`${oi + 1}. ${t}`)))
        if (buttons.length > 0) buttons.forEach((b, oi) => under.push(...buttonRows([{ text: `${oi + 1} · ${labels[oi] ?? b.label}`, callback_data: b.callback_data }])))
      }
    })
  }
  return [quote(inner), ...under]
}

/** The first event of the window ending at `end`: at most DETAIL_WINDOW, and short enough for `room`. */
function windowStart(lengths: number[], end: number, room: number): number {
  let lo = Math.max(0, end - DETAIL_WINDOW + 1)
  let size = 0
  for (let i = lo; i <= end; i++) size += lengths[i] + 1
  while (lo < end && size > room) size -= lengths[lo++] + 1
  return lo
}

/** The window shown (`lo`..`a`) for an anchor (null or unknown = the latest event). */
function pickWindow(lengths: number[], anchor: string | null, d: TaskDetail, room: number): { lo: number; a: number } {
  const n = d.events.length
  const found = anchor ? d.events.findIndex((e) => e.id === anchor) : -1
  const a = found >= 0 ? found : n - 1
  return { lo: n === 0 ? 0 : windowStart(lengths, a, room), a }
}

/** The answer options of a waiting question as callback buttons, one list per decision; empty when it cannot be answered. */
function answerButtons(d: TaskDetail, where: { group: TaskGroup; page: number }, opts: { redact: (text: string) => string }): { text: string; callback_data: string; label: string }[][] {
  const q = d.question
  if (!q || !q.eventId || normalizeStatus(d.status) !== 'needs_you') return []
  return q.decisions.slice(0, MAX_DECISIONS).map((dec, di) =>
    dec.replies.slice(0, MAX_OPTIONS).map((r, oi) => ({
      text: `${q.decisions.length > 1 ? `${di + 1}. ` : ''}${clip(opts.redact(r.label), 40)}`,
      label: clip(opts.redact(r.label), 100),
      callback_data: tasksAnswerData('ask', d.number, where.group, where.page, q.eventId as string, di, oi)
    }))
  )
}

/** The Done / Cancel buttons of an open item. */
function actionButtons(d: TaskDetail, where: { group: TaskGroup; page: number }, labels: TasksLabels): RichButton[] {
  const a = labels.detail.actions
  return [
    { text: a.done, callback_data: tasksActionData('ask', 'done', d.number, where.group, where.page), style: 'success' },
    { text: a.cancelItem, callback_data: tasksActionData('ask', 'cancel', d.number, where.group, where.page), style: 'danger' }
  ]
}

/** Buttons under the detail: answer options, `‹ older` / `newer ›`, Refresh and Back. */
function detailKeyboard(
  d: TaskDetail,
  where: { group: TaskGroup; page: number },
  lengths: number[],
  win: { lo: number; a: number },
  room: number,
  opts: { redact: (text: string) => string },
  labels: TasksLabels,
  includeAnswers = true,
  includeActions = false
): Keyboard {
  const l = labels.detail
  const n = d.events.length
  const { lo, a } = win
  const rows: Keyboard['inline_keyboard'] = []
  if (n > 0) {
    const nav: Keyboard['inline_keyboard'][number] = []
    if (lo > 0) nav.push({ text: l.older, callback_data: tasksDetailData(d.number, where.group, where.page, d.events[lo - 1].id) })
    if (a < n - 1) {
      // The newest anchor whose window still starts at or before the event after this one: no gap.
      let next = Math.min(n - 1, a + DETAIL_WINDOW)
      while (next > a + 1 && windowStart(lengths, next, room) > a + 1) next--
      nav.push({ text: l.newer, callback_data: tasksDetailData(d.number, where.group, where.page, next === n - 1 ? null : d.events[next].id) })
    }
    if (nav.length) rows.push(nav)
  }
  const answerRows: Keyboard['inline_keyboard'] = []
  if (includeAnswers) for (const dec of answerButtons(d, where, opts)) for (const b of dec) answerRows.push([{ text: b.text, callback_data: b.callback_data }])
  rows.unshift(...answerRows)
  if (includeActions) rows.push(actionButtons(d, where, labels).map((b) => ({ text: b.text, callback_data: b.callback_data })))
  const refreshAnchor = n > 0 && a < n - 1 ? d.events[a].id : null
  rows.push([
    { text: l.refresh, callback_data: tasksDetailData(d.number, where.group, where.page, refreshAnchor) },
    { text: labels.back, callback_data: tasksGroupData(where.group, where.page) }
  ])
  return { inline_keyboard: rows }
}

/**
 * The detail of one task, the same for everyone with `tasks`. `anchor` is the newest event of the
 * window (null or unknown = the latest). Events are shown oldest first, newest last. The plain text
 * stays under Telegram's 4096: the oldest events drop out of a window that does not fit, and the
 * `‹ older` / `newer ›` buttons, anchored on event ids, continue exactly where it stopped. The rich
 * rendering has 32768 characters, so its window is always the latest 10 events (a guard drops the
 * oldest if they ever exceed RICH_BUDGET).
 */
export function detailView(
  d: TaskDetail,
  anchor: string | null,
  where: { group: TaskGroup; page: number },
  opts: { redact: (text: string) => string; optionsInTable?: boolean; actions?: boolean },
  labels: TasksLabels
): TasksView & { keyboard: Keyboard } {
  const l = labels.detail
  const withActions = opts.actions === true && isOpenStatus(d.status)
  // Redact the whole text first, then clip: a clip before redacting could leave a secret's prefix unmasked.
  const safe = (text: string, max: number) => clip(opts.redact(text), max)
  const n = d.events.length

  // Plain
  let summary = summaryText(d, safe, l, false)
  if (summary.length > 2800) summary = summaryText(d, safe, l, true)
  const lines = d.events.map((e) => eventLine(e, safe, l, d))
  const lengths = lines.map((x) => x.length)
  const room = DETAIL_BUDGET - summary.length - 60 // the activity header
  const win = pickWindow(lengths, anchor, d, room)
  const body: string[] = [summary, '']
  if (n === 0) {
    body.push(l.noActivity)
  } else {
    body.push(l.activity(win.lo + 1, win.a + 1, n))
    for (let i = win.lo; i <= win.a; i++) body.push(i === win.a && lines[i].length > Math.max(room, 200) ? clip(lines[i], Math.max(room, 200)) : lines[i])
  }
  const keyboard = detailKeyboard(d, where, lengths, win, room, opts, labels, true, withActions)
  let text = opts.redact(body.join('\n'))
  if (text.length > DETAIL_HARD_LIMIT) text = `${text.slice(0, DETAIL_HARD_LIMIT - 1)}…`

  // Rich
  const inline = answerButtons(d, where, opts)
  // Content buttons replace the bottom answer rows only when every answer button is valid (else all stay at the bottom).
  const inlineOk = inline.every((dec) => dec.every(isValidCallbackButton))
  const title = heading(`#${d.number} ${safe(d.title, 300)}`, 3)
  // the title and the box are measured together for the room left to the events table
  const parts = d.events.map((e) => eventParts(e, safe, l, RICH_EVENT_MAX, { shown: pendingShown(d, e), inlineOptions: true }))
  const richLengths = parts.map(([t, w]) => t.length + w.length + 1)
  const boxFor = (showContext: boolean) => detailBox(d, safe, l, inlineOk ? inline : [], showContext, opts.optionsInTable ?? OPTION_BUTTONS_IN_TABLE)
  const richRoom = RICH_BUDGET - richChars([title, ...boxFor(true)]) - 200
  const richWin = pickWindow(richLengths, anchor, d, richRoom)
  // Title, Activity heading, ONE events table (a cell holds text only, so nothing may interrupt it), then the box.
  const blocks: RichBlock[] = [title]
  if (n === 0) {
    blocks.push(paragraph(l.noActivity))
  } else {
    blocks.push(heading(l.activity(richWin.lo + 1, richWin.a + 1, n), 5))
    blocks.push(table(parts.slice(richWin.lo, richWin.a + 1).map(([t, w]) => [cell(t), cell(w)])))
  }
  // the comment context is in the pending comment's table row when that row is in the window; else it moves into the box
  const q = d.question
  const rowShown = !!q && q.eventId !== '' && d.events.slice(richWin.lo, richWin.a + 1).some((e) => e.id === q.eventId)
  blocks.push(...boxFor(!rowShown))
  if (withActions) blocks.push(...buttonRows(actionButtons(d, where, labels)))
  const richKeyboard = detailKeyboard(d, where, richLengths, richWin, richRoom, opts, labels, !inlineOk)

  return { text, keyboard, rich: { blocks, keyboard: richKeyboard } }
}

/** Shown when the task is gone, or belongs to another bot. */
export function goneView(where: { group: TaskGroup; page: number }, labels: TasksLabels): TasksView & { keyboard: Keyboard } {
  return {
    text: labels.detail.gone,
    rich: { blocks: paragraphs(labels.detail.gone) },
    keyboard: { inline_keyboard: [[{ text: labels.back, callback_data: tasksGroupData(where.group, where.page) }]] }
  }
}

// ---- Answering a question (relayed to the Orca bot as a chat message) ----

export type AnswerTarget = Extract<TasksCallback, { kind: 'answer' }>

/**
 * The answer check, run on both the confirmation and the confirm tap: the question must still be
 * the one the button was made for, still waiting, and the option must still exist.
 * `ownerOk` is the caller's owner-bot comparison.
 */
export function checkAnswer(
  detail: TaskDetail,
  ownerOk: boolean,
  target: AnswerTarget
): { ok: true; option: string; prompt: string; decisions: number } | { ok: false; why: 'gone' | 'stale' } {
  if (!ownerOk || detail.number !== target.number) return { ok: false, why: 'gone' }
  const q = detail.question
  if (!q || !q.eventId || q.eventId !== target.eventId || normalizeStatus(detail.status) !== 'needs_you') return { ok: false, why: 'stale' }
  const dec = q.decisions.slice(0, MAX_DECISIONS)[target.decision]
  const reply = dec?.replies.slice(0, MAX_OPTIONS)[target.option]
  if (!dec || !reply) return { ok: false, why: 'stale' }
  return { ok: true, option: reply.label, prompt: dec.question, decisions: q.decisions.length }
}

/** The message the Orca bot receives: one line, with the item number, a markup-free title and the exact option label. */
export function answerMessage(detail: TaskDetail, option: string, prompt: string, decisions: number): string {
  const one = (t: string, max: number) => clip(t.replace(/\s+/g, ' ').trim(), max)
  const about = decisions > 1 && prompt ? ` — "${one(prompt, 140)}"` : ''
  return `Answer to the question on item #${detail.number} (${plainTitle(detail.title, 100)})${about}: ${option.replace(/\s+/g, ' ').trim()}. Please record it on the item.`
}

/** A title as one line of plain words for the relayed message: no line breaks, markup or quoting characters. */
function plainTitle(title: string, max: number): string {
  return clip(title.replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/[\\`*_~|<>()[\]{}"'#@]/g, ' ').replace(/\s+/g, ' ').trim(), max)
}

/**
 * The message the Orca bot receives for a confirmed Done / Cancel. Fixed English text; only the number and the
 * redacted, clipped, markup-free title vary. It does not claim the owner sent it: the bot sees the real sender's label
 * and role, and the tapper may be any role with `taskActions`. The CLI writes only from the bot's own chat, so the bot runs the command.
 */
export function closeMessage(detail: TaskDetail, op: 'done' | 'cancel', redact: (text: string) => string): string {
  const title = plainTitle(redact(detail.title), 80)
  return op === 'done'
    ? `Confirmed in Telegram: mark item #${detail.number} (${title}) as done. If the CLI refuses because of linked open work, tell me and do not force.`
    : `Confirmed in Telegram: cancel item #${detail.number} (${title}). Reason: canceled from Telegram.`
}

export function confirmView(
  detail: TaskDetail,
  option: string,
  target: AnswerTarget,
  opts: { redact: (text: string) => string },
  labels: TasksLabels
): TasksView & { keyboard: Keyboard } {
  const l = labels.detail
  const text = opts.redact(l.confirmAnswer(clip(option, 100), detail.number, clip(opts.redact(detail.title), 120)))
  return {
    text,
    // Rich: Confirm / Cancel are buttons in the content; the bottom keeps nothing.
    rich: {
      blocks: [
        ...paragraphs(text),
        ...buttonRows([
          { text: l.confirm, callback_data: tasksAnswerData('confirm', target.number, target.group, target.page, target.eventId, target.decision, target.option), style: 'success' },
          { text: l.cancel, callback_data: tasksDetailData(target.number, target.group, target.page, null) }
        ])
      ],
      keyboard: { inline_keyboard: [] }
    },
    keyboard: {
      inline_keyboard: [
        [
          { text: l.confirm, callback_data: tasksAnswerData('confirm', target.number, target.group, target.page, target.eventId, target.decision, target.option) },
          { text: l.cancel, callback_data: tasksDetailData(target.number, target.group, target.page, null) }
        ]
      ]
    }
  }
}

/** Shown right after the answer was handed to the bot; one button back to the detail. */
export function sentView(option: string, target: AnswerTarget, opts: { redact: (text: string) => string }, labels: TasksLabels): TasksView & { keyboard: Keyboard } {
  const text = opts.redact(labels.detail.sentAnswer(clip(option, 100)))
  return {
    text,
    rich: { blocks: paragraphs(text) },
    keyboard: { inline_keyboard: [[{ text: labels.detail.refresh, callback_data: tasksDetailData(target.number, target.group, target.page, null) }]] }
  }
}

// ---- Done / Cancel of an item ----

export type ActionTarget = Extract<TasksCallback, { kind: 'action' }>

/** The confirmation: names the action and the item; Confirm writes, Back returns to the detail. */
export function confirmActionView(detail: TaskDetail, target: ActionTarget, opts: { redact: (text: string) => string }, labels: TasksLabels): TasksView & { keyboard: Keyboard } {
  const a = labels.detail.actions
  const title = clip(opts.redact(detail.title), 120)
  const text = target.op === 'done' ? a.confirmDone(detail.number, title) : a.confirmCancel(detail.number, title)
  const confirm: RichButton = { text: labels.detail.confirm, callback_data: tasksActionData('confirm', target.op, target.number, target.group, target.page), style: target.op === 'cancel' ? 'danger' : 'success' }
  const back: RichButton = { text: labels.back, callback_data: tasksDetailData(target.number, target.group, target.page, null) }
  return {
    text,
    rich: { blocks: [...paragraphs(text), ...buttonRows([confirm, back])], keyboard: { inline_keyboard: [] } },
    keyboard: { inline_keyboard: [[{ text: confirm.text, callback_data: confirm.callback_data }, { text: back.text, callback_data: back.callback_data }]] }
  }
}

/** After Confirm: says the request was sent to the bot (not that the item is closed), with Back (the list is re-read on tap). */
export function actionResultView(detail: TaskDetail, target: ActionTarget, opts: { redact: (text: string) => string }, labels: TasksLabels): TasksView & { keyboard: Keyboard } {
  const a = labels.detail.actions
  const title = clip(opts.redact(detail.title), 120)
  const text = a.sent(detail.number, title)
  const back = { text: labels.back, callback_data: tasksGroupData(target.group, target.page) }
  return { text, rich: { blocks: paragraphs(text) }, keyboard: { inline_keyboard: [[back]] } }
}
