# Step 16: Backend Task - Text Normalization Helper and Tests

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-backend`

## Workspace Target

`web/src/lib/text.ts`, `web/test/text.test.ts`, `web/tsconfig.test.json`.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`
- `docs/06-protocol-and-tech-spec.md` section 3
- `decisions.md` D-009, D-011, D-024 (deferred), D-025
- `plans/ux-connection-recovery-master-plan.md` sections 4 and 6
- `plans/deferred-cross-network-relay.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/brief.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/web-task.md`
- `web/src/lib/p2p/fileStreamer.ts` for the existing code style

## Objective

Add one pure module for note normalization and size checks, plus Node tests. Do not touch PeerJS, ICE, TURN, the wire packet shapes, or the 16 KiB chunk rule.

## 1. New File: `web/src/lib/text.ts`

```ts
export const MAX_TEXT_BYTES = 65536

export function normalizeTextPayload(value: string): string
export function textByteLength(value: string): number
export function isTextWithinBudget(value: string): boolean
export function textLineCount(value: string): number
```

Behavior:

1. `normalizeTextPayload`:
   - Convert `\r\n` and `\r` to `\n`.
   - Split on `\n`.
   - Remove empty or whitespace only lines at the start and end only.
   - Join with `\n`.
   - Preserve every internal line, including leading spaces, trailing spaces, and tabs.
   - Return an empty string when nothing but whitespace remains.
   - Never mutate the input.
2. `textByteLength`:
   - Use `TextEncoder` when available.
   - Fallback to a UTF-8 byte count that matches `encodeURIComponent` behavior for the Node harness.
   - Count bytes, not UTF-16 code units.
3. `isTextWithinBudget`:
   - `<= MAX_TEXT_BYTES`.
4. `textLineCount`:
   - `0` for an empty string.
   - Otherwise the number of `\n` separated lines.

Do not import React, DOM globals at module scope, or PeerJS. The Node harness must compile it.

## 2. Tests: `web/test/text.test.ts`

Use the existing Node test runner style from `web/test/compactSdp.test.ts`.

Cases:

1. CRLF becomes LF.
2. Leading spaces on the first and every following line survive.
3. A tab survives.
4. Two internal blank lines survive.
5. Outer blank lines are removed.
6. Whitespace only becomes empty.
7. Exactly 65,536 UTF-8 bytes passes.
8. 65,537 bytes fails.
9. A multi byte character is counted by bytes, not code units.
10. Line count for empty, one line, and three lines with a blank line.

## 3. Test Config

Update `web/tsconfig.test.json` include list with `src/lib/text.ts`. `test/**/*.ts` already covers the new test.

## 4. Commands

From `web/`:

```text
npm test
npm run type-check
npm run lint
npm run build
```

All four exit 0.

## 5. Scope Guard

- Do not add `/api/turn`.
- Do not add `iceConfig.ts`.
- Do not add a `peer:path` event or a path chip.
- Do not change `types/protocol.ts`.
- Do not change `fileStreamer.ts` or `chunkReceiver.ts`.

## 6. Completion Notes

Append to the step brief:

- exact files changed
- test count
- any Node version caveat for `TextEncoder`
- confirmation that no TURN or ICE file was added
