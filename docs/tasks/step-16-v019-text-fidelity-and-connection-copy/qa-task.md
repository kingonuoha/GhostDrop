# Step 16: QA Task - Text Fidelity and Connection Copy Audit

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-qa` (read only across the repository)

## Write Scope

Only `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-report.md`.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `docs/08-qa-checklist.md` in full
- `docs/06-protocol-and-tech-spec.md` sections 3 and 5
- `docs/02-brand-persona-and-copy.md`
- `decisions.md` D-002, D-006, D-008, D-009, D-011, D-016, D-017, D-023, D-024 (deferred), D-025
- `plans/ux-connection-recovery-master-plan.md` sections 3, 6, 8, 9
- `plans/deferred-cross-network-relay.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/brief.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/web-task.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/ui-polish-task.md`

## Evidence Rules

1. Every pass needs a file and line reference, a command output, or a manual observation with device, browser, and timestamp.
2. A claim that cannot be reproduced is a fail, not a pass.
3. Cross network relay is deferred. Do not fail this step for a missing TURN provider. Confirm that no TURN code or relay promise shipped.
4. A manual test that needs two physical devices is marked `MANUAL REQUIRED` until the evidence is attached.
5. No raw transport strings, no em dashes, no emojis in the report.

---

## Gate 1: Brand Tokens, Laroka, Navigation Split and Squiggles

- [ ] The textarea, formatted note card, and failure disclosure use token classes only.
- [ ] `Laroka` still renders on every H1, H2, H3, room code, and toast title.
- [ ] Desktop `>= 768px` still renders the floating top pill bar. Mobile `< 768px` still renders the status header and bottom dock.
- [ ] No squiggle was added in this step. Existing squiggles still draw only with `stroke-dashoffset: 1 -> 0`.
- [ ] `prefers-reduced-motion: reduce` still stops all continuous motion.

## Gate 2: Copy Compliance

- [ ] Grep for the em dash character in `web/src`, the step 16 folder, and `plans/deferred-cross-network-relay.md` returns zero.
- [ ] Grep for emoji ranges in the changed files returns zero.
- [ ] `ERR_LINK_BLOCKED`, `ERR_NOTE_TOO_LONG`, `CONNECTION_HELP_CTA`, `CONNECTION_HELP_SAME_WIFI`, `CONNECTION_HELP_FIREWALL`, `CONNECTION_OFFLINE_CTA`, and `COMPOSER_HINT` exist in `copyDeck.ts` and `docs/02-brand-persona-and-copy.md`.
- [ ] No `LINK_DIRECT_LABEL`, `LINK_RELAY_LABEL`, `LINK_RELAY_HELPER`, or `CONNECTION_HELP_RELAY` in the active deck.
- [ ] No visible `TURN`, `STUN`, `ICE`, `NAT`, `candidate`, `relay`, `socket`, `buffer`, `WebRTC`, or `P2P`.
- [ ] No raw error string and no `alert()` in the changed paths.
- [ ] `ERR_LINK_BLOCKED` says the network blocked the link, not that the other screen closed the page.
- [ ] `ERR_NOTE_TOO_LONG` is raised for an oversized note and the typed text stays in the composer.

## Gate 3: Wire Protocol and Chunk Streaming

- [ ] `CHUNK_SIZE_BYTES` is still `16384`.
- [ ] `BUFFERED_LOW_THRESHOLD` is still `65536`.
- [ ] `FILE_CHUNK` header plus binary frame pairing is unchanged.
- [ ] `TEXT` still carries one string and the wire shape is unchanged.
- [ ] `normalizeTextPayload` does not alter the wire packet type, the chunk budget, or the ACK flow.
- [ ] A 5MB file transfer on the same Wi-Fi completes with the exact byte size and MIME type.
- [ ] No binary frame is larger than 16,384 bytes.
- [ ] No TURN endpoint, ICE resolver, `peer:path` event, or path chip was added.

## Gate 4: TTL, Memory and Connection Cleanup

- [ ] TTL presets still count down and revoke object URLs on expiry.
- [ ] The textarea value is cleared only after a successful send.
- [ ] A failed note send keeps the full text in the composer.
- [ ] The 64 KiB cap does not truncate or send a partial note.
- [ ] No note text, file name, or room code is written to storage or analytics.
- [ ] The connection help disclosure opens and closes without leaving the page in a locked state.

## Gate 5: PWA, Share Target and QR

- [ ] The existing `share_target` manifest is unchanged in this step and the installed PWA still opens.
- [ ] The QR scanner still opens and the six letter fallback still works.
- [ ] The failure card `Use same Wi-Fi instead` opens the offline view and the scanner.
- [ ] The service worker still handles a navigation offline.

## Gate 6: Accessibility, Responsive Viewports and Build Health

- [ ] The textarea is labelled, 44px minimum, keyboard operable, and shows a visible focus ring.
- [ ] Enter sends on a fine pointer and inserts a newline on a coarse pointer.
- [ ] `Shift + Enter` inserts a newline on desktop.
- [ ] The formatted note card has no horizontal overflow at 360px.
- [ ] `line-clamp-6` collapsed and full pre-wrap expanded are both verified with a 20 line note.
- [ ] The connection help disclosure is keyboard operable with `aria-expanded`.
- [ ] `npm test`, `npm run type-check`, `npm run lint`, `npm run build` all exit 0.
- [ ] The entry chunk stays under the existing threshold and no new dependency appears in `package.json`.

---

## New Step 16 Checks

### A. Text fidelity matrix

| Input | Expected |
| :--- | :--- |
| 20 lines with two leading spaces on each line | Every line keeps its leading spaces on the receiver |
| One tab indented line | Tab renders at size 2, no collapse |
| Two blank lines between paragraphs | Both blank lines remain |
| Windows CRLF paste | Sends as LF and renders with the same line breaks |
| Note shorter than 72 characters with one newline | Renders on two lines, no `Show full note` button |
| Note longer than 240 characters | `Show full note` appears and expands without losing formatting |
| Copy on a formatted note | Clipboard text matches the original normalized text exactly |
| 65,537 byte paste | `ERR_NOTE_TOO_LONG`, text remains in the composer |
| Whitespace only paste | Send stays disabled |
| Screenshot pasted while the composer is focused | File path runs, not text |
| Screenshot pasted while the page body is focused | Existing global paste path runs |

Attach the exact before and after text. A visual screenshot alone is not enough for the copy check.

### B. Connection failure copy

1. Disconnect one screen after a successful link. The card may use `ERR_PEER_DISCONNECTED`, because the peer really left.
2. Start a room with a wrong code or an unreachable room. A timeout or signaling error must show `ERR_LINK_BLOCKED`, not `ERR_ROOM_NOT_FOUND` or `ERR_PEER_DISCONNECTED`.
3. The body must say the network blocked the link, not that the other screen closed the page.
4. The primary action is `Try Again`, which runs the reconnect handler.
5. `Use same Wi-Fi instead` is a quiet secondary action. Tapping it opens the offline view and the scanner.
6. `Connection help` opens with two lines only, one about same Wi-Fi and one about a VPN or firewall.
7. No relay promise is visible.

Record the exact card title, body, and buttons for each case.

### C. Same Wi-Fi regression

- [ ] Two devices on one Wi-Fi still connect.
- [ ] The direct path still works with no relay or public STUN dependency.
- [ ] A file transfer and a formatted note both pass.
- [ ] The offline two scan handshake still works.
- [ ] The QR scanner still opens from the hub and the failure card.

### D. Build and scope

- [ ] `npm test` includes the new text suite and passes.
- [ ] `type-check`, `lint`, and `build` exit 0.
- [ ] No new dependency in `package.json`.
- [ ] No `/api/turn`, `iceConfig.ts`, `peer:path`, or path chip file was added.
- [ ] `plans/deferred-cross-network-relay.md` exists and is marked deferred.
- [ ] The version is `0.19` in `package.json`, `package-lock.json`, and `constants.ts`.

---

## Report Format

Write `qa-report.md` with:

1. Executive summary: P0, P1, P2, P3 counts and the build commands.
2. Gate table for gates 1 to 6 with PASS, FAIL, BLOCKED, or MANUAL REQUIRED.
3. New check tables A to D with evidence.
4. Findings with severity, file and line, reproduction, and the exact fix that was applied or is requested.
5. A note that cross network relay is deferred by owner decision, not a failure of this step.
6. A final verdict: `PASS` or `FAIL`.

Do not mark the step complete while any P0 or P1 finding is open.
