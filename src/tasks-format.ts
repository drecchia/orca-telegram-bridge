// /tasks: the pure parts. Groups the statuses of `orca bot item list --json`, parses its answer
// through a whitelist, and builds the texts and inline keyboards of the two levels. No state: every
// button carries what it needs in its callback data (`t:l`, `t:s:<group>:<page>`).

/** The one page of `orca bot item list --json` the bridge keeps: only what may ever be shown. */
export type BotItem = { number: number; title: string; status: string; question?: string }
export type BotItemPage = { counts: Record<string, number>; items: BotItem[]; nextCursor: string | null }

export const TASK_GROUPS = ['needs_you', 'in_progress', 'waiting', 'planned', 'closed', 'other'] as const
export type TaskGroup = (typeof TASK_GROUPS)[number]

export const TASKS_PAGE_SIZE = 10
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
      ...(typeof i.question === 'string' && i.question.trim() ? { question: i.question } : {})
    })
  }
  return { counts, items, nextCursor: typeof r.nextCursor === 'string' && r.nextCursor ? r.nextCursor : null }
}

export type TasksCallback = { kind: 'overview' } | { kind: 'group'; group: TaskGroup; page: number }

export const tasksOverviewData = 't:l'
export const tasksGroupData = (group: TaskGroup, page: number) => `t:s:${group}:${page}`

/** Null when the data is not a /tasks button, or malformed (an unknown group is not guessed). */
export function parseTasksCallback(data: string): TasksCallback | null {
  if (data === tasksOverviewData) return { kind: 'overview' }
  const m = /^t:s:([a-z_]+):(\d{1,4})$/.exec(data)
  if (!m || !(TASK_GROUPS as readonly string[]).includes(m[1])) return null
  return { kind: 'group', group: m[1] as TaskGroup, page: Number(m[2]) }
}

export type TasksLabels = {
  title: (botName: string) => string
  groups: Record<TaskGroup, string>
  page: (page: number, pages: number) => string
  back: string
  empty: string
  groupEmpty: string
}

export type Keyboard = { inline_keyboard: { text: string; callback_data: string }[][] }

export function overviewView(
  botName: string,
  counts: Record<string, number>,
  labels: TasksLabels
): { text: string; keyboard?: Keyboard } {
  const grouped = groupCounts(counts)
  const rows = TASK_GROUPS.filter((g) => grouped[g] > 0).map((g) => [
    { text: `${GROUP_ICON[g]} ${labels.groups[g]} (${grouped[g]})`, callback_data: tasksGroupData(g, 0) }
  ])
  if (rows.length === 0) return { text: labels.empty }
  return { text: labels.title(botName), keyboard: { inline_keyboard: rows } }
}

export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

/** The items of one group, from a status-filtered list (Other: from an --all list). */
export function itemsOfGroup(group: TaskGroup, items: BotItem[]): BotItem[] {
  return group === 'other' ? items.filter((i) => groupOfStatus(i.status) === 'other') : items
}

/**
 * One page of one group. `redact` is the bridge's secret masker. Only number and title are shown,
 * plus the question of a Needs you item when `showQuestion`. A page past the end is clamped.
 */
export function groupView(
  group: TaskGroup,
  items: BotItem[],
  page: number,
  opts: { showQuestion: boolean; redact: (text: string) => string },
  labels: TasksLabels
): { text: string; keyboard: Keyboard } {
  const back = [{ text: labels.back, callback_data: tasksOverviewData }]
  if (items.length === 0) {
    return { text: `${GROUP_ICON[group]} ${labels.groups[group]}\n\n${labels.groupEmpty}`, keyboard: { inline_keyboard: [back] } }
  }
  const pages = Math.ceil(items.length / TASKS_PAGE_SIZE)
  const current = Math.min(Math.max(0, page), pages - 1)
  const lines = items.slice(current * TASKS_PAGE_SIZE, (current + 1) * TASKS_PAGE_SIZE).map((item) => {
    const line = `• #${item.number} ${clip(opts.redact(item.title), TASK_TITLE_CHARS)}`
    if (opts.showQuestion && group === 'needs_you' && item.question) {
      return `${line}\n  ❓ ${clip(opts.redact(item.question), TASK_QUESTION_CHARS)}`
    }
    return line
  })
  const nav: Keyboard['inline_keyboard'][number] = []
  if (current > 0) nav.push({ text: '‹', callback_data: tasksGroupData(group, current - 1) })
  if (current < pages - 1) nav.push({ text: '›', callback_data: tasksGroupData(group, current + 1) })
  const header = `${GROUP_ICON[group]} ${labels.groups[group]} (${items.length})${pages > 1 ? ` · ${labels.page(current + 1, pages)}` : ''}`
  return {
    text: `${header}\n\n${lines.join('\n')}`,
    keyboard: { inline_keyboard: [...(nav.length ? [nav] : []), back] }
  }
}
