import { assert, test } from 'orca/testing'
import { bulletList, cell, fitsRichLimits, heading, paragraph, paragraphs, quote, richChars, table, type RichBlock, type RichText } from './rich-message'

test('builders make plain-string text leaves; paragraphs splits label lines', () => {
  assert.deepEqual(paragraph('a *b* [c](tg://user?id=1)'), { type: 'paragraph', text: 'a *b* [c](tg://user?id=1)' })
  assert.deepEqual(heading('H', 3), { type: 'heading', text: 'H', size: 3 })
  assert.deepEqual(paragraphs('one\n\ntwo\n'), [paragraph('one'), paragraph('two')])
  assert.deepEqual(bulletList(['x']), { type: 'list', items: [{ blocks: [paragraph('x')] }] })
})

test('limits: characters, blocks, nesting, table columns, empty', () => {
  assert.ok(fitsRichLimits([paragraph('x'.repeat(32768))]))
  assert.ok(!fitsRichLimits([paragraph('x'.repeat(32769))]))
  assert.ok(fitsRichLimits(Array.from({ length: 500 }, () => paragraph('a'))))
  assert.ok(!fitsRichLimits(Array.from({ length: 501 }, () => paragraph('a'))))
  assert.ok(!fitsRichLimits([]))
  // table rows count as blocks
  assert.ok(!fitsRichLimits([table(Array.from({ length: 500 }, () => [cell('a')]))]))
  assert.ok(fitsRichLimits([table([Array.from({ length: 20 }, () => cell('a'))])]))
  assert.ok(!fitsRichLimits([table([Array.from({ length: 21 }, () => cell('a'))])]))
  let nested: RichBlock = paragraph('deep')
  for (let i = 0; i < 15; i++) nested = quote([nested])
  assert.ok(fitsRichLimits([nested])) // 16 levels
  assert.ok(!fitsRichLimits([quote([nested])])) // 17
  // characters are counted in code points (UTF-8 characters), not UTF-16 units
  assert.equal(richChars([paragraph('😀😀')]), 2)
})

test('limits count formatting inside RichText and table cells toward nesting depth, and overflow in any text field', () => {
  const wrap = (t: RichText, n: number): RichText => (n === 0 ? t : { type: 'bold', text: wrap(t, n - 1) })
  assert.ok(fitsRichLimits([paragraph(wrap('x', 15))])) // 1 + 15 = 16
  assert.ok(!fitsRichLimits([paragraph(wrap('x', 16))])) // 17
  // a table adds table > row > cell
  assert.ok(fitsRichLimits([table([[cell(wrap('x', 13))]])])) // 1 + 2 + 13 = 16
  assert.ok(!fitsRichLimits([table([[cell(wrap('x', 14))]])]))
  // a quote inside a quote plus a long text overflowing characters in an array RichText
  assert.ok(!fitsRichLimits([quote([paragraph(['y'.repeat(20000), { type: 'italic', text: 'z'.repeat(12769) }])])]))
  assert.ok(!fitsRichLimits([table([[cell('a'.repeat(32769))]])]))
})
