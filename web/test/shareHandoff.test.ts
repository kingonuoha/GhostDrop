/**
 * Zero dependency tests for `sharePayloadText` (decisions.md D-028,
 * docs/06-protocol-and-tech-spec.md section 4).
 * Runner: `npm test` from `web/`, which compiles this file to CommonJS in
 * `.test-build` and then runs the built in Node test runner.
 *
 * Only the pure helper is imported. No IndexedDB, no Blob, no DOM.
 * No emojis, no em dashes.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { sharePayloadText } from '../src/lib/shareHandoff'
import type { ShareHandoffPayload } from '../src/lib/shareHandoff'

function payload(overrides: Partial<ShareHandoffPayload>): ShareHandoffPayload {
  return {
    id: 'latest',
    files: [],
    text: null,
    title: null,
    url: null,
    totalBytes: 0,
    createdAt: 0,
    expiresAt: 0,
    ...overrides,
  }
}

/* -------------------------------------------------------------------------- */
/* One source at a time                                                        */
/* -------------------------------------------------------------------------- */

test('text only comes back unchanged', () => {
  assert.equal(sharePayloadText(payload({ text: 'a quick note' })), 'a quick note')
})

test('url only becomes the note', () => {
  assert.equal(
    sharePayloadText(payload({ url: 'https://example.com/thing' })),
    'https://example.com/thing',
  )
})

test('title only is a note, never a missed share', () => {
  assert.equal(sharePayloadText(payload({ title: 'Holiday photos' })), 'Holiday photos')
})

test('nothing at all returns null', () => {
  assert.equal(sharePayloadText(payload({})), null)
})

test('blank and whitespace only fields return null', () => {
  assert.equal(
    sharePayloadText(payload({ text: '   ', url: '  ', title: '   ' })),
    null,
  )
})

/* -------------------------------------------------------------------------- */
/* Text plus link                                                              */
/* -------------------------------------------------------------------------- */

test('a link not already in the text is appended on its own line', () => {
  assert.equal(
    sharePayloadText(
      payload({ text: 'look at this', url: 'https://example.com/thing' }),
    ),
    'look at this\nhttps://example.com/thing',
  )
})

test('a link already inside the text is never repeated', () => {
  const text = 'read https://example.com/thing before bed'
  assert.equal(
    sharePayloadText(payload({ text, url: 'https://example.com/thing' })),
    text,
  )
})

test('a trailing whitespace url is trimmed before the append', () => {
  assert.equal(
    sharePayloadText(payload({ text: 'look', url: '  https://example.com/thing  ' })),
    'look\nhttps://example.com/thing',
  )
})

/* -------------------------------------------------------------------------- */
/* Fidelity                                                                    */
/* -------------------------------------------------------------------------- */

test('inner new lines survive a text plus url share', () => {
  assert.equal(
    sharePayloadText(
      payload({
        text: 'first\n\n  indented third',
        url: 'https://example.com/thing',
      }),
    ),
    'first\n\n  indented third\nhttps://example.com/thing',
  )
})

test('the outer edges of a note are trimmed and inner spacing is kept', () => {
  // The share rule trims the whole value, so a leading space on the first line
  // goes with the outer edge. Inner lines keep their exact spacing.
  assert.equal(
    sharePayloadText(payload({ text: '\n\n  two  \n  three\n\n' })),
    'two  \n  three',
  )
})
