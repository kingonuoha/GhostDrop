# Step 16: v0.19 Text Fidelity and Honest Connection Copy

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - backend task complete - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - ui-polish sections 1 and 2 landed, visual review held - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - web task complete, version 0.19 - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - ui-polish visual review and motion pass, 5 fixes - 2026-12-13

## 1. Goal

Fix two user facing problems that do not need a relay provider:

1. A note pasted with new lines, blank lines, leading spaces, or tabs must arrive exactly as written and must render that way without a manual expand.
2. A failed connection must stop telling the user that the other screen closed the page when the real cause is the network. The recovery card must point at the same Wi-Fi path.

Cross network relay is **deferred**. Do not add `/api/turn`, TURN providers, an ICE resolver, or a `Direct link` / `Safe relay` chip in this step. See `plans/deferred-cross-network-relay.md`.

Version `0.18` to `0.19`. Zero new dependencies.

Read `plans/ux-connection-recovery-master-plan.md` sections 2, 4, 6 and 8 first.

---

## 2. What Is Broken And Why

### 2.1 Text is destroyed before it is sent

`web/src/components/room/TextComposer.tsx` uses `<input type="text">`. The HTML value sanitization algorithm strips line breaks from an input on paste. The content that reaches `sendText` is already one line.

Then `web/src/lib/format.ts` `shortenText()` calls `replace(/\s+/g, ' ')`. Every remaining newline, tab, and repeated space collapses to one space in the feed card. The formatted branch only appears when the note is longer than 72 characters and the user taps `Show full note`.

The fix is at the source. The `TEXT` wire shape does not change.

### 2.2 The failure card blames the wrong thing

`web/src/hooks/useGhostRoom.ts` `feedbackKeyForError` maps `CONNECT_TIMEOUT` and `SIGNALING_ERROR` to:

- `ERR_ROOM_NOT_FOUND` for a guest, which suggests a bad code.
- `ERR_PEER_DISCONNECTED` for a host, which says the other screen closed the page.

Neither is true when the network cannot reach the other device. The user sees a confident but wrong explanation, and the only recovery action is `Reconnect`.

---

## 3. Text Fidelity Contract

1. The wire packet `TEXT` does not change. Document that the string is exact plain text with new lines, tabs, and spaces preserved.
2. Add `web/src/lib/text.ts`:
   ```ts
   export const MAX_TEXT_BYTES = 65536
   export function normalizeTextPayload(value: string): string
   export function textByteLength(value: string): number
   export function isTextWithinBudget(value: string): boolean
   export function textLineCount(value: string): number
   ```
3. `normalizeTextPayload`:
   - converts `\r\n` and `\r` to `\n`
   - removes leading and trailing blank lines only
   - preserves every leading space, trailing space, tab, and internal blank line
   - returns an empty string for a whitespace only value
4. `sendText` calls `normalizeTextPayload`. It returns `false` for an empty result. It checks `isTextWithinBudget` before touching the engine and raises `ERR_NOTE_TOO_LONG` when the note exceeds 64 KiB.
5. The composer becomes a textarea with `rows={1}` and auto grow to a maximum height of `160px`.
   - Fine pointer: `Enter` sends, `Shift + Enter` inserts a new line.
   - Coarse pointer: `Enter` inserts a new line, the Send button sends.
   - Detect with `window.matchMedia('(pointer: coarse)')` once per mount.
6. Keep the typed value until the send succeeds. Never clear on failure.
7. `TransferCard` text branch:
   - always uses `whitespace-pre-wrap break-words [tab-size:2]`
   - starts with `line-clamp-6`, not a character slice
   - shows `Show full note` when `textLineCount(value) > 6` or `value.length > 240`
   - expanded removes the clamp but keeps `pre-wrap`, `break-words`, and tab size
   - the `Open` link action still only accepts `http:` and `https:` URLs
   - Copy always uses the original normalized text
8. Remove `shortenText` usage from `TransferCard`. Delete the helper if no other caller remains.

---

## 4. Connection Failure Copy

Add `ERR_LINK_BLOCKED` to the copy deck:

- Title: `That network is being shy`
- Body: `We tried to reach your other screen but the network blocked us. Try again, or put both screens on the same Wi-Fi.`
- Action: `Try Again`

Rules:

1. `feedbackKeyForError` returns `ERR_LINK_BLOCKED` for `CONNECT_TIMEOUT` and `SIGNALING_ERROR` for both roles.
2. `INVALID_ROOM_CODE` and `ROOM_CODE_UNAVAILABLE` stay `ERR_ROOM_NOT_FOUND`.
3. `ERR_PEER_DISCONNECTED` stays for a peer that leaves after a successful link.
4. Do not show the new card while a guest rejoin budget is still running or while an offline handshake is in progress. Keep the existing gates.
5. Add a secondary quiet action `Use same Wi-Fi instead` under the failure card, only when the room is not linked. It calls `activateOfflineDirect()` and opens the scanner.
6. Add a `Connection help` disclosure with two honest lines:
   - `Same Wi-Fi is the fastest route.`
   - `A VPN or office firewall can block the link. Try turning it off for a moment.`
7. Do not promise a relay. Do not mention TURN, STUN, ICE, NAT, relay, or candidate in visible copy.
8. The raw cause stays in the console only.

---

## 5. Ownership And Order

1. `@ghostdrop-backend`:
   - `web/src/lib/text.ts`
   - `web/test/text.test.ts`
   - `web/tsconfig.test.json` include
   - no TURN, no ICE, no protocol change
2. `@ghostdrop-ui-polish`:
   - `ERR_NOTE_TOO_LONG`, `ERR_LINK_BLOCKED`, `COMPOSER_HINT`, `CONNECTION_HELP_*`, `CONNECTION_OFFLINE_CTA`
   - `docs/02-brand-persona-and-copy.md` rows
   - visual review of the textarea, formatted card, and failure disclosure
3. `@ghostdrop-web`:
   - textarea composer and ref types
   - `sendText` normalization and budget
   - `TransferCard` preview
   - `feedbackKeyForError`, secondary action, help disclosure
   - version `0.19`, changelog
4. `@ghostdrop-qa`:
   - text fidelity matrix
   - connection failure copy
   - same Wi-Fi regression
   - build and tests

No agent starts step 17 until the step 16 QA report has zero P0 and zero P1.

---

## 6. Version And Changelog

- `web/package.json` version `0.19`.
- `web/package-lock.json` root version `0.19`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.19'`.
- `web/src/lib/changelog.ts` new top entry, `isCurrent: true`, previous entry loses `isCurrent`.
- Date marker: actual completion date, `DD MMM YYYY, H:MM AM/PM`.
- Headline: `Notes keep their shape, and connection help tells the truth.`
- Items:
  - `Notes keep their line breaks` / `Paste a list or a poem and it arrives exactly as you wrote it.`
  - `Clearer connection help` / `When a network blocks the link, GhostDrop now says so and shows the same Wi-Fi route.`
  - `Big notes stay safe` / `A very large note gets a gentle warning instead of a broken send.`
- Zero jargon. Do not mention textarea, clamp, TURN, STUN, ICE, NAT, WebRTC, or relay.
- After QA PASS, the orchestrator updates the baseline version in `AGENTS.md` section 5 and the step status in `docs/07-build-order.md`. The specialist does not edit `AGENTS.md`.

---

## 7. Tests

Add to the existing zero dependency harness:

- `web/test/text.test.ts`
  - CRLF to LF
  - leading spaces on every line survive
  - tabs survive
  - internal blank lines survive
  - outer blank lines are removed
  - whitespace only becomes empty
  - exactly 65,536 UTF-8 bytes passes
  - 65,537 bytes fails
  - multi byte characters count by bytes
  - line count
- Extend `web/tsconfig.test.json` includes with `src/lib/text.ts`.
- No TURN, ICE, network, or real `RTCPeerConnection` test.

Manual:

1. Paste a 20 line note with two leading spaces, one tab, and a blank line. Send.
2. The receiver shows six lines, then `Show full note` reveals the rest with the same layout.
3. Copy returns the exact normalized text.
4. Paste a screenshot while the composer is focused. It uploads, not text.
5. Paste a screenshot while the page body is focused. It uploads.
6. A 65,537 byte paste raises `ERR_NOTE_TOO_LONG` and the text stays in the composer.
7. Disconnect one screen. The failure card says `That network is being shy`, not `Your other screen closed the page`.
8. Tap `Use same Wi-Fi instead`. The offline view and scanner open.
9. Same Wi-Fi direct connection still works exactly as before.

---

## 8. Acceptance

- [ ] Textarea preserves new lines, indentation, tabs, and blank lines.
- [ ] The receiving card is formatted by default at every length.
- [ ] Copy returns the exact text.
- [ ] 64 KiB budget is enforced with a playful notice.
- [ ] `ERR_LINK_BLOCKED` replaces the wrong blame copy for timeouts and signaling errors.
- [ ] `Use same Wi-Fi instead` opens the offline recovery path.
- [ ] Connection help has two honest lines and no relay promise.
- [ ] No TURN, ICE resolver, path chip, or provider code ships in this step.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.
- [ ] Version `0.19` synchronized in all three places plus the changelog.

---

## 9. Risks

1. **Textarea Enter behavior.** A wrong choice sends half a note or inserts a new line when the user wanted to send. Cover both pointer types in QA.
2. **Line clamp support.** `line-clamp-6` with `pre-wrap` must be verified at 360px. If it fails, use a measured height clamp instead of removing `pre-wrap`.
3. **Failure card over trigger.** `ERR_LINK_BLOCKED` must not replace the guest rejoin flow or the offline handshake. Keep the existing gates.
4. **Scope creep.** Cross network relay is deferred. Do not add it back through a "small" ICE change. The deferred plan is the only place for that work.

---

## 10. Backend Completion Notes (2026-12-13)

### Files changed

1. `web/src/lib/text.ts` (new). Exports `MAX_TEXT_BYTES = 65536`, `normalizeTextPayload`, `textByteLength`, `isTextWithinBudget`, `textLineCount`. Pure module, no React, no DOM global at module scope, no PeerJS.
2. `web/test/text.test.ts` (new). Zero dependency `node:test` suite in the same style as `compactSdp.test.ts`. No network, no `RTCPeerConnection`.
3. `web/tsconfig.test.json` (modified). Added `src/lib/text.ts` to the include list. `test/**/*.ts` already covered the new suite.

No other file was touched. `web/src/types/protocol.ts`, `fileStreamer.ts`, `chunkReceiver.ts`, `peerjsEngine.ts`, and every React component are unchanged by this task.

### Behavior shipped

1. `normalizeTextPayload` converts `CRLF` and bare `CR` to `LF`, removes blank or whitespace only lines at the start and end only, and keeps every internal line, leading space, trailing space, and tab. A whitespace only value returns `''`. The input is never mutated and the function is idempotent.
2. `textByteLength` counts UTF-8 bytes, never UTF-16 code units.
3. `isTextWithinBudget` passes at exactly `65,536` bytes and fails at `65,537`.
4. `textLineCount` returns `0` for an empty string, otherwise the LF separated line count.

### Test count

12 new tests in `web/test/text.test.ts`. Full harness result: 43 tests, 43 pass, 0 fail, 0 skipped.

Covered cases: CRLF and CR to LF, leading spaces on every line, tabs, trailing spaces, two internal blank lines, outer blank lines removed, whitespace only, non mutation and idempotence, exactly 65,536 bytes passes, 65,537 bytes fails, multi byte characters counted by bytes (65,536 code units carrying 65,537 bytes fails), and line count for empty, one line, and three lines with a blank line.

### Command results (from `web/`)

| Command | Exit |
| :--- | ---: |
| `npm test` | 0 |
| `npm run type-check` | 0 |
| `npm run lint` | 0 |
| `npm run build` | 0 |

### Node `TextEncoder` caveat

`TextEncoder` is a Node global from Node 11 onward; this workspace runs Node `v26.15.0`, so the primary path is always used and no test depends on the fallback. The `encodeURIComponent` based byte counter is a guard for a harness without the global, and it matches the percent encoded UTF-8 length for well formed text.

### TURN and ICE confirmation

No TURN or ICE file was added. There is no `web/src/lib/p2p/iceConfig.ts`, no `web/api/turn.ts`, no `peer:path` event, no path chip, and no ICE resolver change. The existing `iceUnmask.ts` and the same Wi-Fi offline path are untouched.

### Caveat

The first `npm run type-check` of this task failed with `FeedbackNotice.tsx` missing the `ERR_LINK_BLOCKED` and `ERR_NOTE_TOO_LONG` icons. That file is owned by `@ghostdrop-ui-polish` and was being written at that moment. The file on disk was already correct when inspected, and the rerun passed with no change from this task. No `OUT-OF-CONTRACT REPAIR` was needed.


---

## 10. Completion Notes

### 10.1 `@ghostdrop-ui-polish`, sections 1 and 2 only

- **Date:** 2026-12-13
- **Scope run:** Section 1 (copy deck keys) and Section 2 (docs update) of `ui-polish-task.md`. Section 3 (visual review) is not run yet, because the `@ghostdrop-web` component work has not landed.
- **Files changed:**
  1. `web/src/lib/copyDeck.ts`
     - `RoomFeedbackKey` gains `ERR_LINK_BLOCKED` and `ERR_NOTE_TOO_LONG`.
     - `buildFeedback` gains both cases, tone `error`, with the exact strings in `docs/02-brand-persona-and-copy.md` section 4.
     - New exported constants: `CONNECTION_HELP_CTA`, `CONNECTION_HELP_SAME_WIFI`, `CONNECTION_HELP_FIREWALL`, `CONNECTION_OFFLINE_CTA`, `COMPOSER_HINT`.
  2. `docs/02-brand-persona-and-copy.md`
     - Section 2.3 `Composer Hint and Connection Help` and both section 4 rows were already present and were verified string by string against the deck. No row was duplicated and no row was rewritten.
     - Added the missing note budget note under the section 4 table: 64 KiB of UTF-8 text, no silent truncation, text stays in the composer.
  3. `web/src/components/room/FeedbackNotice.tsx`
     - `ICONS` is `Record<RoomFeedbackKey, LucideIcon>`, so the two new keys fail type-check until they are mapped. Added `ShieldAlert` for `ERR_LINK_BLOCKED` and `FileWarning` for `ERR_NOTE_TOO_LONG`, both names already published in the section 4 table. This is the only file touched outside the assigned pair and it is required for `type-check` to exit 0. `FileWarning` exists in the installed `lucide-react`, so no substitution was needed.
- **No TURN and no relay copy was added.** The deck has no `LINK_DIRECT_LABEL`, `LINK_RELAY_LABEL`, `LINK_RELAY_HELPER`, or `CONNECTION_HELP_RELAY`. No new user facing string names TURN, STUN, ICE, NAT, relay, candidate, socket, buffer, WebRTC, or P2P. Cross network relay stays deferred under D-024 and `plans/deferred-cross-network-relay.md`.
- **Zero em dashes and zero emojis** in every added string and doc line. The two new icons are `lucide-react` SVGs.
- **Commands, run from `web/`:**
  - `npm run type-check` exit `0`.
  - `npm run lint` exit `0`.
  - `npm run build` deliberately not run, because the web component work is still in progress.
- **Still open for `@ghostdrop-ui-polish`:** section 3 visual review of the textarea composer, the formatted note card, and the failure disclosure, once `@ghostdrop-web` lands the component changes at 360px, 768px, and 1440px.

### 10.2 `@ghostdrop-ui-polish`, section 3 visual review and section 4 motion

- **Date:** 2026-12-13
- **Scope run:** Section 3 and section 4 of `ui-polish-task.md`, against the landed `@ghostdrop-web` work, with no viewport available (code inspection only). Section 3.2 of the note card needed no change; the three fixes below are all in 3.1, 3.3 and the failure state.
- **Fixes, with file and reason:**
  1. `web/src/components/room/TextComposer.tsx` - the textarea carried `outline-none`, which suppressed the app wide `:focus-visible` outline in `src/index.css` (`2px solid var(--color-cobalt-400)`, the documented focus ring token). Removed `outline-none`, so the field now shows the same ring as every other control. Cobalt 400 on the white composer shell measures 4.06:1, over the 3:1 bar for a non text indicator.
  2. `web/src/components/room/TextComposer.tsx` - added `break-words` to the textarea so one unbroken token, such as a very long link, wraps inside the field instead of forcing a sideways scrollbar at 360px. This closes the one open allowance in section 3.1; no internal horizontal scroll is needed.
  3. `web/src/components/room/TextComposer.tsx` - the sr-only `COMPOSER_HINT` said `Press Enter to send`, but on a coarse pointer Enter inserts a line break. The hint and its `aria-describedby` are now rendered only when the primary pointer is fine, so a phone screen reader is never told the wrong key does the send. The label and the Send button stay.
  4. `web/src/pages/MobileJoin.tsx` - the quiet stone pill under the failure card still read `Link Offline (QR or Code)` while the desktop workspace had already renamed it. It now reads `CONNECTION_OFFLINE_CTA` (`Use same Wi-Fi instead`) whenever a failure is showing, so the card body, the action and the desktop copy agree. One path, one name.
  5. `web/src/components/room/ConnectionHelp.tsx` - the chevron rotation and the label colour transition now carry `motion-reduce:transition-none`, so `prefers-reduced-motion: reduce` leaves the disclosure with an instant state change. No new squiggly line and no new continuous animation was added anywhere in this step.
- **Verified by inspection, no change needed:**
  - Composer: `shrink-0` and `min-h-[44px]` on Send, `min-w-0` on the field, radius switches `rounded-full` to `rounded-[24px]` at `PILL_MAX_HEIGHT = 48` or on a newline, field capped at `160px`. Placeholder uses `brand-ink-muted` (`--color-ink-500`, `#5A6270`), which measures 6.19:1 on `brand-surface`.
  - Note card: `line-clamp-6` only while collapsed, full `whitespace-pre-wrap break-words [tab-size:2]` when expanded, `min-w-0` down the line so no sideways scroll, `Copy`, `Open`, `Remove` and `Show full note` all at 44px.
  - Disclosure: real `button` with `aria-expanded` and `aria-controls`, `min-h-[44px]`, `Wifi` and `ShieldAlert` SVG icons, two lines only, in normal flow so it cannot cover the QR or the pending card, no relay promise.
  - Failure state: `ShieldAlert` for `ERR_LINK_BLOCKED` on both pages, `Reconnect` keeps the filled cobalt pill, the same Wi-Fi route stays a quiet stone pill, and no `Direct link` or `Safe relay` string renders. The only occurrences of those words are an engine status `detail` that no consumer reads.
- **Commands, from `web/` (app version `0.19`):**

  | Command | Exit |
  | :--- | ---: |
  | `npm run type-check` | 0 |
  | `npm run lint` | 0 |
  | `npm run build` | 0 |

- **Checks that still need a real viewport (not performed here):** pixel measurement of the composer and the note card at 360, 768 and 1440; the clamp with real blank lines and tabs in Blink, WebKit and Gecko; whether the focus outline clips on the composer at 360 with a ball notched phone; whether the open disclosure pushes the pending card below the fold on a 640px tall screen; the coarse pointer branch on a physical phone; and the reduced motion state on a device with the OS setting on.
- **Constraints held:** no TURN or ICE file, no wire protocol change, no text helper change, no new dependency, zero em dashes, zero emojis.

---

## 11. Web Completion Notes (2026-12-13)

- **Agent:** `@ghostdrop-web`
- **Date:** 2026-12-13, 21:54.
- **Scope run:** sections 1 to 5 of `web-task.md`, plus the completion notes in section 6.

### 11.1 Files changed

New files:

1. `web/src/lib/paste.ts` (new). Exports `readClipboardFiles(data: DataTransfer): File[]` and `namePastedFile(file: File, index: number): File`. One shared clipboard file reader, so the global paste hook and the composer paste path can never drift on the `pasted-1.png` naming rule.
2. `web/src/components/room/ConnectionHelp.tsx` (new). One `Connection help` disclosure, closed by default, `aria-expanded` and `aria-controls`, 44px tall button, two lines with a `Wifi` icon and a `ShieldAlert` icon. Copy comes from `CONNECTION_HELP_CTA`, `CONNECTION_HELP_SAME_WIFI`, and `CONNECTION_HELP_FIREWALL`. Shared by the workspace and the mobile join page.

Modified files:

3. `web/src/components/room/TextComposer.tsx`. `<textarea rows={1}>` with auto grow to 160px, `resize-none`, `min-h-[44px]`, `leading-snug`, contact form shell that switches `rounded-full` to `rounded-[24px]` when the value contains a newline or the measured height passes 48px. Enter sends on a fine pointer, `Shift + Enter` inserts a newline, Enter inserts a newline on a coarse pointer, and the Send button is the send. `Escape` is untouched. Coarse pointer is read once per mount with a `window.matchMedia` guard for SSR and tests. `aria-describedby` points at an `sr-only` `COMPOSER_HINT`. `inputRef` is now `RefObject<HTMLTextAreaElement | null>`. New optional `onFilesPaste`, wired through `onPaste`, so a screenshot pasted into the field uploads instead of landing in the note. The value is passed to `onSend` as typed, never trimmed, and the disabled state uses `normalizeTextPayload(value).length === 0`.
4. `web/src/hooks/useClipboardPaste.ts`. Local `readClipboardFiles` removed in favour of `web/src/lib/paste.ts`. The typing target guard is unchanged, so a text paste into the textarea is still not stolen.
5. `web/src/hooks/useGhostRoom.ts`. `sendText` normalizes with `normalizeTextPayload`, returns `false` on an empty result, raises `ERR_NOTE_TOO_LONG` through `isTextWithinBudget` before touching the engine, and sends and stores the normalized value. No `trim()` after normalizing. `feedbackKeyForError` returns `ERR_LINK_BLOCKED` for `CONNECT_TIMEOUT` and `SIGNALING_ERROR` for both roles, keeps `ERR_ROOM_NOT_FOUND` for `INVALID_ROOM_CODE` and `ROOM_CODE_UNAVAILABLE`, and keeps `ERR_CHUNK_INTERRUPTED` as the default. The guest rejoin budget gate and the offline handshake gate are untouched, and `ERR_PEER_DISCONNECTED` still fires for a peer that leaves after a successful link.
6. `web/src/components/room/TransferCard.tsx`. Text branch now uses `textLineCount`. `canExpand` is `lineCount > 6 || value.length > 240`. Collapsed renders `line-clamp-6 whitespace-pre-wrap break-words [tab-size:2]`, expanded renders the same paragraph without the clamp. The toggle renders only when `canExpand` and keeps `aria-expanded`, `Show full note`, and `Show less`. The `shortenText` import and call are gone. `trimmed` survives only for the single `new URL` check, and a multi line note is only offered `Open` when the whole trimmed value parses as one `http:` or `https:` URL. Copy still reads `item.text`.
7. `web/src/lib/format.ts`. `shortenText` deleted. It had no remaining caller in `web/src`, `web/test`, or `web/scripts`.
8. `web/src/pages/ConnectedWorkspace.tsx`. `onFilesPaste={handleFiles}` on the composer. The single offline action under the failure card now reads `CONNECTION_OFFLINE_CTA` (`Use same Wi-Fi instead`) whenever a failure is present, and keeps `Link Offline (QR or Code)` in the plain offline state. It calls `room.activateOfflineDirect()` then `openScanner('join')`. A `ConnectionHelp` disclosure is added directly below it. The `FeedbackCard` action stays `Reconnect`. `failureIcon` now maps `ERR_LINK_BLOCKED` to `ShieldAlert` so the card icon matches the copy deck row.
9. `web/src/pages/MobileJoin.tsx`. `noteRef` is `useRef<HTMLTextAreaElement>(null)`, `onFilesPaste={handleFiles}` on the composer, the same `ConnectionHelp` disclosure, and the same `ShieldAlert` mapping. The existing `Link Offline` button is kept and no second offline button was added.
10. `web/src/pages/HomeHub.tsx`. `onFilesPaste={handleFiles}` on the composer.
11. `web/src/lib/constants.ts`. `APP_VERSION = '0.19'`, doc comment updated to `v0.19`.
12. `web/package.json`. `"version": "0.19"`.
13. `web/package-lock.json`. Top level `"version"` and `packages[""].version` both `0.19`. Both were stale at `0.13` before this task, so the lock root is now in step with `package.json` for the first time since 0.13.
14. `web/src/lib/changelog.ts`. New `0.19` entry at the top with `isCurrent: true`, marker `13 Dec 2026, 9:54 PM`, headline `Notes keep their shape, and connection help tells the truth.`, and the three items from brief section 6. The `0.18` entry no longer carries `isCurrent`. No entry names a textarea, a clamp, TURN, STUN, ICE, NAT, WebRTC, or relay.

Nothing outside the assigned set was edited. `web/src/lib/text.ts`, `web/src/lib/copyDeck.ts`, `web/src/components/room/FeedbackNotice.tsx`, `web/src/types/protocol.ts`, `web/src/lib/p2p/**`, and `web/src/sw.ts` are not touched by this task.

### 11.2 Behaviour shipped

1. The composer keeps formatting at the source: a textarea never runs the input value sanitization step, so pasted newlines, blank lines, leading spaces, and tabs reach `sendText` intact.
2. `sendText` is the only normalizer. The component passes raw text, the wire carries the normalized string, and the stored item is that same string, so the card, Copy, and the other screen all agree character for character.
3. An oversized note is rejected before any engine call, with the playful `ERR_NOTE_TOO_LONG` notice, and the typed text stays in the field with its height.
4. A timeout or signaling failure now reads `That network is being shy` with `Try Again`, on both roles, with the honest two line help and the same Wi-Fi recovery action beside it.
5. No path chip, no relay promise, no new animation. The composer auto grow is instant and adds nothing to `prefers-reduced-motion`.

### 11.3 Deviations, all deliberate and inside the task text

1. `feedbackKeyForError` lost its `role` parameter, because both roles now return the same key and an unused last argument fails lint. Both call sites were updated in the same file.
2. On `ConnectedWorkspace` the failure state renames the existing stone pill to `Use same Wi-Fi instead` instead of rendering a second pill with the same action. The action, the icon, and the handler are exactly the ones the task names, and one lead action per state is kept. The disclosure shows whenever that pill shows.
3. The offline action and the disclosure are both gated on `!isLinked && (failure || room.isOfflineDirect)`, which is the pill's pre-existing condition, so the help can never appear without the route it explains.
4. `failureIcon` was corrected to `ShieldAlert` for `ERR_LINK_BLOCKED` on both pages. Without it the new card would have shown the closed page `Unplug` icon beside the network words, which contradicts the section 4 deck row.

### 11.4 Command results (from `web/`)

| Command | Exit |
| :--- | ---: |
| `npm test` | 0 |
| `npm run type-check` | 0 |
| `npm run lint` | 0 |
| `npm run build` | 0 |

Test count: 43 tests, 43 pass, 0 fail, 0 skipped, 0 todo. The 12 `web/test/text.test.ts` cases from the backend task are unchanged and still pass. No new test file was added by this task, because the changed surfaces are React components and the harness is zero dependency by design.

Build output check: `-webkit-line-clamp:6` and `tab-size:2` are both present in the emitted production CSS, so the collapsed window and the tab stop are real utilities and not silently dropped classes.

### 11.5 TURN and ICE confirmation

No TURN or ICE file was added. There is no `web/api/turn.ts`, no `api/turn.ts`, no `web/src/lib/p2p/iceConfig.ts`, no `peer:path` event, and no `Direct link` or `Safe relay` chip. `web/src/lib/p2p/iceUnmask.ts` and `offlineDirectEngine.ts` are untouched. Cross network relay stays deferred under `decisions.md` D-024 and `plans/deferred-cross-network-relay.md`. No new dependency was added, and no file uses `any`.

### 11.6 Manual checks still needed

The ten checks in `web-task.md` section 6 are still open, because they need two real browsers. Highest value first:

1. Fine pointer `Enter` sends, `Shift + Enter` adds a line, and the field clears on success (check 1).
2. Coarse pointer `Enter` adds a line and the Send button sends (check 2).
3. A 20 line paste with leading spaces, a tab, and a blank line: six lines collapsed, `Show full note` reveals the rest with the same layout, Copy returns the exact text (check 3).
4. A screenshot pasted while the composer has focus goes through `onFilesPaste`, not into the text (check 4), and a screenshot pasted with focus on the page body still goes through the global handler (check 5).
5. A 65,537 byte paste raises `ERR_NOTE_TOO_LONG` and the text stays in the field (check 7).
6. One screen disconnects: the card says `That network is being shy`, `Use same Wi-Fi instead` opens the offline view and the scanner, and the same Wi-Fi direct link still works (checks 8, 9, 10).
7. `@ghostdrop-ui-polish` section 3 visual review at 360px, 768px, and 1440px: the growing composer must not push Send off screen, and the card must never scroll sideways.
