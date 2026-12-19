// Telegram rich messages (Bot API 10.3+): the `blocks` form of `InputRichMessage`, builders, and the
// limits check. User-controlled text goes into a block only as a plain string `RichText`, which is text
// by construction: no markdown/HTML syntax is ever parsed from it, so nothing needs escaping.

export type RichText = string | RichText[] | { type: 'bold' | 'italic' | 'code'; text: RichText } | { type: 'button'; button: RichButton }
export type RichTableCell = { text?: RichText; is_header?: true; align?: 'left' | 'center' | 'right' }
export type RichListItem = { blocks: RichBlock[] }
export type RichBlock =
  | { type: 'paragraph'; text: RichText }
  | { type: 'heading'; text: RichText; size: 1 | 2 | 3 | 4 | 5 | 6 }
  | { type: 'footer'; text: RichText }
  | { type: 'divider' }
  | { type: 'list'; items: RichListItem[] }
  | { type: 'blockquote'; blocks: RichBlock[] }
  | { type: 'buttons'; buttons: RichButton[]; align?: 'left' | 'center' | 'right' }
  | { type: 'table'; cells: RichTableCell[][]; is_bordered?: true; is_striped?: true; is_compact?: true }

// RichMessageButton, callback buttons only: `text` is plain text (no formatting), `style` "link" is allowed only for callback buttons.
export type RichButton = { text: string; callback_data: string; style?: 'primary' | 'success' | 'danger' | 'link' }

export type InputRichMessage = {
  blocks: RichBlock[]
  skip_entity_detection?: boolean
}

// The limits of the Bot API docs ("Rich Message Limits").
export const RICH_MAX_CHARS = 32768
export const RICH_MAX_BLOCKS = 500
export const RICH_MAX_DEPTH = 16
export const RICH_MAX_TABLE_COLUMNS = 20
export const RICH_MAX_BUTTONS_PER_ROW = 8
export const CALLBACK_DATA_MAX_BYTES = 64

export const paragraph = (text: RichText): RichBlock => ({ type: 'paragraph', text })
export const heading = (text: RichText, size: 1 | 2 | 3 | 4 | 5 | 6 = 3): RichBlock => ({ type: 'heading', text, size })
export const quote = (blocks: RichBlock[]): RichBlock => ({ type: 'blockquote', blocks })
export const bulletList = (items: RichText[]): RichBlock => ({ type: 'list', items: items.map((t) => ({ blocks: [paragraph(t)] })) })
export const cell = (text: RichText, header = false): RichTableCell => ({ text, ...(header ? { is_header: true as const } : {}) })
export const table = (cells: RichTableCell[][]): RichBlock => ({ type: 'table', cells, is_bordered: true, is_compact: true })

/** A callback button is valid with 1-64 bytes of callback data and a non-empty text. */
export function isValidCallbackButton(b: RichButton): boolean {
  const bytes = Buffer.byteLength(b.callback_data, 'utf8')
  return bytes >= 1 && bytes <= CALLBACK_DATA_MAX_BYTES && b.text.trim().length > 0
}

/** Buttons as `buttons` blocks, at most 8 per block (one block is one row), in order. */
export function buttonRows(buttons: RichButton[], align: 'left' | 'center' | 'right' = 'left'): RichBlock[] {
  const out: RichBlock[] = []
  for (let i = 0; i < buttons.length; i += RICH_MAX_BUTTONS_PER_ROW) {
    out.push({ type: 'buttons', buttons: buttons.slice(i, i + RICH_MAX_BUTTONS_PER_ROW), align })
  }
  return out
}

/** One paragraph per non-empty line of a label that may hold line breaks. */
export function paragraphs(text: string): RichBlock[] {
  return text.split('\n').filter((l) => l.trim()).map((l) => paragraph(l))
}

function textLength(t: RichText | undefined): number {
  if (t === undefined) return 0
  if (typeof t === 'string') return [...t].length
  if (Array.isArray(t)) return t.reduce((n, x) => n + textLength(x), 0)
  if (t.type === 'button') return textLength(t.button.text)
  return textLength(t.text)
}

/** Levels of formatting inside a RichText: a plain string is 0, each bold/italic/code wrapper adds one. */
function textDepth(t: RichText | undefined): number {
  if (t === undefined || typeof t === 'string') return 0
  if (Array.isArray(t)) return t.reduce((n, x) => Math.max(n, textDepth(x)), 0)
  if (t.type === 'button') return 1
  return 1 + textDepth(t.text)
}

type Measure = { chars: number; blocks: number; depth: number; columns: number; badButtons: boolean }

function measure(blocks: RichBlock[], depth: number, m: Measure): void {
  m.depth = Math.max(m.depth, depth)
  for (const b of blocks) {
    m.blocks++
    switch (b.type) {
      case 'paragraph':
      case 'heading':
      case 'footer':
        m.chars += textLength(b.text)
        m.depth = Math.max(m.depth, depth + textDepth(b.text))
        break
      case 'blockquote':
        measure(b.blocks, depth + 1, m)
        break
      case 'list':
        for (const item of b.items) {
          m.blocks++
          measure(item.blocks, depth + 2, m)
        }
        break
      case 'table':
        for (const row of b.cells) {
          m.blocks++
          m.columns = Math.max(m.columns, row.length)
          for (const c of row) {
            m.chars += textLength(c.text)
            // table > row > cell > formatting
            m.depth = Math.max(m.depth, depth + 2 + textDepth(c.text))
          }
        }
        break
      case 'buttons':
        if (b.buttons.length < 1 || b.buttons.length > RICH_MAX_BUTTONS_PER_ROW) m.badButtons = true
        m.chars += b.buttons.reduce((n, x) => n + textLength(x.text), 0)
        break
      case 'divider':
        break
    }
  }
}

/** True when the blocks are within the documented limits; a view that is not goes out as plain text. */
export function fitsRichLimits(blocks: RichBlock[]): boolean {
  const m: Measure = { chars: 0, blocks: 0, depth: 1, columns: 0, badButtons: false }
  measure(blocks, 1, m)
  return blocks.length > 0 && !m.badButtons && m.chars <= RICH_MAX_CHARS && m.blocks <= RICH_MAX_BLOCKS && m.depth <= RICH_MAX_DEPTH && m.columns <= RICH_MAX_TABLE_COLUMNS
}

/** The characters of the text of a block list (what the 32768 limit counts); for the window budget. */
export function richChars(blocks: RichBlock[]): number {
  const m: Measure = { chars: 0, blocks: 0, depth: 1, columns: 0, badButtons: false }
  measure(blocks, 1, m)
  return m.chars
}
