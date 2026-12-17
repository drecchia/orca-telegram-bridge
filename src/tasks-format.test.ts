import { assert, test } from 'orca/testing'
import {
  groupCounts,
  groupOfStatus,
  groupView,
  normalizeStatus,
  overviewView,
  parseBotItemPage,
  parseTasksCallback,
  tasksGroupData,
  type BotItem,
  type TasksLabels
} from './tasks-format'

const labels: TasksLabels = {
  title: (bot) => `Tasks ${bot}`,
  groups: { needs_you: 'Needs you', in_progress: 'In progress', waiting: 'Waiting', planned: 'Planned', closed: 'Closed', other: 'Other' },
  page: (p, n) => `page ${p}/${n}`,
  back: 'Back',
  empty: 'No tasks',
  groupEmpty: 'Nothing here'
}
const redact = (t: string) => t.replace(/SECRET/g, '***')

test('statuses are normalized and grouped; unknown ones fall in Other', () => {
  assert.equal(normalizeStatus('In-Progress'), 'in_progress')
  assert.equal(normalizeStatus('needs-you'), 'needs_you')
  assert.equal(normalizeStatus('cancelled'), 'canceled')
  assert.equal(groupOfStatus('in_progress'), 'in_progress')
  assert.equal(groupOfStatus('done'), 'closed')
  assert.equal(groupOfStatus('canceled'), 'closed')
  assert.equal(groupOfStatus('on-hold'), 'other')
  assert.deepEqual(groupCounts({ done: 10, canceled: 2, in_progress: 1, parked: 3, blocked: 1 }), {
    needs_you: 0,
    in_progress: 1,
    waiting: 0,
    planned: 0,
    closed: 12,
    other: 4
  })
})

test('the parser keeps only number, title, status and question', () => {
  const page = parseBotItemPage({
    counts: { done: 2, bad: 'x', zero: 0 },
    nextCursor: 'abc',
    items: [
      {
        uid: 'u1',
        number: 5,
        title: 'T',
        status: 'needs_you',
        question: 'Q?',
        description: 'D',
        doneMeans: 'DM',
        closeNote: 'CN',
        wait: 'W',
        links: [{ report: { body: 'R' } }],
        chat: { id: 'c' },
        owner: { name: 'o' }
      },
      { number: 'x', title: 'bad' }
    ]
  })
  assert.deepEqual(page, { counts: { done: 2 }, nextCursor: 'abc', items: [{ number: 5, title: 'T', status: 'needs_you', question: 'Q?' }] })
  assert.deepEqual(parseBotItemPage(null), { counts: {}, items: [], nextCursor: null })
})

test('callback data is tiny and strictly parsed', () => {
  assert.deepEqual(parseTasksCallback('t:l'), { kind: 'overview' })
  assert.deepEqual(parseTasksCallback('t:s:in_progress:3'), { kind: 'group', group: 'in_progress', page: 3 })
  assert.equal(parseTasksCallback('t:s:bogus:1'), null)
  assert.equal(parseTasksCallback('t:s:waiting:x'), null)
  assert.equal(parseTasksCallback('r:1'), null)
  assert.ok(tasksGroupData('in_progress', 9999).length <= 64)
})

test('overview: one button per non-empty category with its count; nothing at all is a plain line', () => {
  const view = overviewView('Bot', { needs_you: 2, in_progress: 1, done: 5, canceled: 1, odd: 2 }, labels)
  assert.equal(view.text, 'Tasks Bot')
  assert.deepEqual(
    view.keyboard?.inline_keyboard.map((r) => [r[0].text, r[0].callback_data]),
    [
      ['🔴 Needs you (2)', 't:s:needs_you:0'],
      ['🟡 In progress (1)', 't:s:in_progress:0'],
      ['✅ Closed (6)', 't:s:closed:0'],
      ['❔ Other (2)', 't:s:other:0']
    ]
  )
  assert.deepEqual(overviewView('Bot', {}, labels), { text: 'No tasks' })
})

test('group view pages, clamps, redacts, truncates and shows the question only when allowed', () => {
  const items: BotItem[] = Array.from({ length: 25 }, (_, i) => ({
    number: i + 1,
    title: i === 0 ? `Fix SECRET ${'x'.repeat(200)}` : `Item ${i + 1}`,
    status: 'needs_you',
    question: `Which SECRET? ${'q'.repeat(300)}`
  }))
  const first = groupView('needs_you', items, 0, { showQuestion: true, redact }, labels)
  assert.match(first.text, /^🔴 Needs you \(25\) · page 1\/3\n\n• #1 Fix \*\*\* x+…/)
  assert.ok(!first.text.includes('SECRET'))
  assert.equal(first.text.split('\n').filter((l) => l.startsWith('• ')).length, 10)
  const q = first.text.split('\n').find((l) => l.startsWith('  ❓'))!
  assert.ok(q.length <= 4 + 120)
  assert.deepEqual(first.keyboard.inline_keyboard.map((r) => r.map((b) => b.callback_data)), [['t:s:needs_you:1'], ['t:l']])
  assert.ok(first.text.length < 4096)

  const last = groupView('needs_you', items, 99, { showQuestion: false, redact }, labels)
  assert.match(last.text, /page 3\/3/)
  assert.ok(!last.text.includes('❓') && !last.text.includes('Which'))
  assert.deepEqual(last.keyboard.inline_keyboard.map((r) => r.map((b) => b.callback_data)), [['t:s:needs_you:1'], ['t:l']])

  // The question belongs to Needs you only.
  const waiting = groupView('waiting', items.slice(0, 1), 0, { showQuestion: true, redact }, labels)
  assert.ok(!waiting.text.includes('❓'))
  const empty = groupView('planned', [], 0, { showQuestion: false, redact }, labels)
  assert.match(empty.text, /Nothing here/)
  assert.deepEqual(empty.keyboard.inline_keyboard, [[{ text: 'Back', callback_data: 't:l' }]])
})
