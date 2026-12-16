/**
 * Zero dependency tests for the plain text note rules (decisions.md D-025).
 * Runner: `npm test` from `web/`, which compiles this file to CommonJS in
 * `.test-build` and then runs the built in Node test runner.
 * No emojis, no em dashes.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import {
  MAX_TEXT_BYTES,
  isTextWithinBudget,
  normalizeTextPayload,
  textByteLength,
  textLineCount,
} from '../src/lib/text'

/* -------------------------------------------------------------------------- */
/* Line endings                                                                */
/* -------------------------------------------------------------------------- */

test('normalizeTextPayload converts CRLF and a bare CR to LF', () => {
  assert.equal(normalizeTextPayload('first\r\nsecond\r\nthird'), 'first\nsecond\nthird')
  assert.equal(normalizeTextPayload('first\rsecond\rthird'), 'first\nsecond\nthird')
  assert.equal(normalizeTextPayload('mixed\r\none\rtwo'), 'mixed\none\ntwo')
})

/* -------------------------------------------------------------------------- */
/* Indentation and tabs                                                        */
/* -------------------------------------------------------------------------- */

test('leading spaces on the first and every following line survive', () => {
  const note = '  first\n    second\n  third'
  assert.equal(normalizeTextPayload(note), note)
})

test('a tab survives, including on an indented line', () => {
  assert.equal(normalizeTextPayload('a\tb'), 'a\tb')
  assert.equal(normalizeTextPayload('\tindented\n\t\tdouble'), '\tindented\n\t\tdouble')
})

test('trailing spaces inside a kept line survive', () => {
  assert.equal(normalizeTextPayload('  keep me  \nnext  '), '  keep me  \nnext  ')
})

/* -------------------------------------------------------------------------- */
/* Blank lines                                                                 */
/* -------------------------------------------------------------------------- */

test('two internal blank lines survive', () => {
  const note = 'one\n\n\nthree'
  assert.equal(normalizeTextPayload(note), note)
  assert.equal(textLineCount(normalizeTextPayload(note)), 4)
})

test('outer blank lines are removed and nothing else changes', () => {
  const note = '\n\n \t\n  first line  \n\n  second line\n\n\n'
  assert.equal(normalizeTextPayload(note), '  first line  \n\n  second line')
})

test('whitespace only becomes an empty string', () => {
  assert.equal(normalizeTextPayload(''), '')
  assert.equal(normalizeTextPayload('   '), '')
  assert.equal(normalizeTextPayload('  \n\t\n   \n'), '')
  assert.equal(normalizeTextPayload('\r\n \r\n'), '')
})

test('normalizeTextPayload never mutates its input and is idempotent', () => {
  const input = '\r\n  kept\r\n\r\n  tail  \r\n'
  const copy = `${input}`

  const once = normalizeTextPayload(input)
  assert.equal(input, copy)
  assert.equal(once, '  kept\n\n  tail  ')
  assert.equal(normalizeTextPayload(once), once)
})

/* -------------------------------------------------------------------------- */
/* Byte budget                                                                 */
/* -------------------------------------------------------------------------- */

test('a note of exactly 65,536 UTF-8 bytes passes', () => {
  const note = 'a'.repeat(MAX_TEXT_BYTES)

  assert.equal(MAX_TEXT_BYTES, 65536)
  assert.equal(textByteLength(note), 65536)
  assert.equal(isTextWithinBudget(note), true)
})

test('a note of 65,537 UTF-8 bytes fails', () => {
  const note = 'a'.repeat(MAX_TEXT_BYTES + 1)

  assert.equal(textByteLength(note), 65537)
  assert.equal(isTextWithinBudget(note), false)
})

test('a multi byte character counts by bytes, not code units', () => {
  // U+00E9 is one UTF-16 code unit and two UTF-8 bytes.
  assert.equal('\u00e9'.length, 1)
  assert.equal(textByteLength('\u00e9'), 2)

  // U+20AC is one UTF-16 code unit and three UTF-8 bytes.
  assert.equal('\u20ac'.length, 1)
  assert.equal(textByteLength('\u20ac'), 3)

  // 65,536 code units that carry 65,537 bytes is over budget.
  const oversize = `${'a'.repeat(MAX_TEXT_BYTES - 1)}\u00e9`
  assert.equal(oversize.length, MAX_TEXT_BYTES)
  assert.equal(textByteLength(oversize), MAX_TEXT_BYTES + 1)
  assert.equal(isTextWithinBudget(oversize), false)
})

/* -------------------------------------------------------------------------- */
/* Line count                                                                  */
/* -------------------------------------------------------------------------- */

test('textLineCount reports zero, one and the three line case', () => {
  assert.equal(textLineCount(''), 0)
  assert.equal(textLineCount('one line'), 1)
  assert.equal(textLineCount('one\n\nthree'), 3)
  assert.equal(textLineCount('one\n'), 2)
})
