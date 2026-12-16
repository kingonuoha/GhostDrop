/**
 * Zero dependency tests for the room preserving share return path
 * (decisions.md D-028, docs/06-protocol-and-tech-spec.md section 4).
 * Runner: `npm test` from `web/`, which compiles this file to CommonJS in
 * `.test-build` and then runs the built in Node test runner.
 * No emojis, no em dashes.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { chooseShareReturnPath } from '../src/lib/shareReturn'

const ORIGIN = 'https://ghostdrop.app'

function countSharedParams(path: string): number {
  return new URL(path, ORIGIN).searchParams.getAll('shared').length
}

/* -------------------------------------------------------------------------- */
/* Live client preference                                                      */
/* -------------------------------------------------------------------------- */

test('a live host room keeps its path and its host flag', () => {
  const path = chooseShareReturnPath([`${ORIGIN}/room/ABCDEF?host=1`], ORIGIN, '1')
  assert.equal(path, '/room/ABCDEF?host=1&shared=1')
})

test('a live guest join page keeps its room code', () => {
  const path = chooseShareReturnPath([`${ORIGIN}/join?room=ABCDEF`], ORIGIN, '1')
  assert.equal(path, '/join?room=ABCDEF&shared=1')
})

test('a room client wins over a join client wherever it sits in the list', () => {
  const path = chooseShareReturnPath(
    [`${ORIGIN}/join?room=ZZZZZZ`, `${ORIGIN}/room/ABCDEF?host=1`],
    ORIGIN,
    '1',
  )
  assert.equal(path, '/room/ABCDEF?host=1&shared=1')
})

test('a room path with a trailing slash still wins', () => {
  const path = chooseShareReturnPath([`${ORIGIN}/room/ABCDEF/`], ORIGIN, '1')
  assert.equal(path, '/room/ABCDEF/?shared=1')
})

/* -------------------------------------------------------------------------- */
/* Fallbacks                                                                   */
/* -------------------------------------------------------------------------- */

test('a plain hub client returns to the root flag', () => {
  assert.equal(chooseShareReturnPath([`${ORIGIN}/`], ORIGIN, '1'), '/?shared=1')
})

test('no live client at all returns to the root flag', () => {
  assert.equal(chooseShareReturnPath([], ORIGIN, '1'), '/?shared=1')
})

test('a share target client is ignored', () => {
  assert.equal(chooseShareReturnPath([`${ORIGIN}/share-target`], ORIGIN, '1'), '/?shared=1')
})

test('a cross origin client is ignored', () => {
  const path = chooseShareReturnPath(['https://evil.example/room/ABCDEF?host=1'], ORIGIN, '1')
  assert.equal(path, '/?shared=1')
})

test('an unparseable client url is ignored', () => {
  assert.equal(chooseShareReturnPath(['not a url'], ORIGIN, '1'), '/?shared=1')
})

/* -------------------------------------------------------------------------- */
/* The shared flag itself                                                      */
/* -------------------------------------------------------------------------- */

test('an existing shared value is replaced, never duplicated', () => {
  const path = chooseShareReturnPath(
    [`${ORIGIN}/room/ABCDEF?host=1&shared=old`],
    ORIGIN,
    '1',
  )
  assert.equal(path, '/room/ABCDEF?host=1&shared=1')
  assert.equal(countSharedParams(path), 1)
})

test('the error flag produces shared=error', () => {
  assert.equal(chooseShareReturnPath([], ORIGIN, 'error'), '/?shared=error')
})

test('the error flag replaces a stale value on a live room too', () => {
  const path = chooseShareReturnPath(
    [`${ORIGIN}/room/ABCDEF?shared=1`],
    ORIGIN,
    'error',
  )
  assert.equal(path, '/room/ABCDEF?shared=error')
  assert.equal(countSharedParams(path), 1)
})
