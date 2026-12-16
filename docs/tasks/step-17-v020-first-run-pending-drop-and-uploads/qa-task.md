# Step 17: QA Task - First Run, Pending Drop and Upload Audit

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-qa` (read only across the repository)

## Write Scope

Only `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/qa-report.md`.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `docs/08-qa-checklist.md`
- `docs/02-brand-persona-and-copy.md`
- `docs/01-wireframe-and-pages.md` screens 1 and 3
- `decisions.md` D-006, D-008, D-009, D-016, D-023
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/web-task.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/ui-polish-task.md`

## Evidence Rules

1. Every pass needs a file and line reference, a command output, or a manual observation with device, browser, viewport, and timestamp.
2. A first run claim needs an empty `localStorage` and `sessionStorage` for `ghostdrop.*` keys. Record the exact key list and the clear method.
3. A two device test is `MANUAL REQUIRED` until evidence is attached.
4. No em dashes, no emojis, no raw transport strings in the report.

---

## Gate 1: Brand Tokens, Laroka, Navigation Split and Squiggles

- [ ] Pending card uses Warm Stone or Surface, not Cobalt.
- [ ] `Your drop is ready` renders in `Laroka`.
- [ ] The compact send card, pending card, and drop highlight use token classes only.
- [ ] Desktop `>= 768px` still has the floating top pill bar. Mobile `< 768px` still has the status header and bottom dock.
- [ ] The QR ring is not a squiggle and does not animate any squiggly path.
- [ ] Existing squiggles still draw only with `stroke-dashoffset: 1 -> 0`.
- [ ] `prefers-reduced-motion: reduce` disables the QR ring animation and all continuous motion.

## Gate 2: Copy Compliance

- [ ] Grep for the em dash character in `web/src`, the step 17 folder, and `docs/02-brand-persona-and-copy.md` returns zero.
- [ ] Grep for emoji ranges in the changed files returns zero.
- [ ] All new constants exist and match the docs table exactly.
- [ ] `pendingMoreFilesLabel(1)` returns `and 1 more file`.
- [ ] `pendingMoreFilesLabel(4)` returns `and 4 more files`.
- [ ] No visible queue, buffer, observer, state, flush, socket, or protocol words.
- [ ] No raw error and no `alert()`.
- [ ] The pending card does not use an exclamation mark in its title or body.

## Gate 3: Wire Protocol and Chunk Streaming

- [ ] `CHUNK_SIZE_BYTES` is still `16384`.
- [ ] `FILE_CHUNK` header plus binary pairing is unchanged.
- [ ] Auto send uses the existing `sendFiles` and `sendText` paths, not a new sender.
- [ ] A 5MB file sent from the pending card arrives with the exact byte size and MIME type.
- [ ] A pending note arrives with its formatting intact.
- [ ] No pending payload is written to the wire before a peer is linked.

## Gate 4: TTL, Memory and Pending Privacy

- [ ] `pendingDrop.ts` imports no storage API. Grep for `localStorage`, `sessionStorage`, and `indexedDB` in the file returns zero.
- [ ] The pending slot is module memory only.
- [ ] `takePendingDrop()` clears before send, so only one consumer can flush.
- [ ] A page remount does not send the same drop twice.
- [ ] A reload clears the pending slot and the hub does not claim a queued file after reload.
- [ ] Removing a file from the pending card removes it from the send list.
- [ ] Clearing the note does not clear the files.
- [ ] TTL countdowns still work after the auto send.

## Gate 5: PWA, Share Target and QR

- [ ] The existing share target still installs and the QR scanner still opens.
- [ ] `Scan to connect` on the pending card opens the scanner in join mode.
- [ ] The QR ring stops when a peer joins.
- [ ] The offline QR view still renders and the quiet link still returns to the online view.
- [ ] The service worker is unchanged in this step.

## Gate 6: Accessibility, Responsive Viewports and Build Health

- [ ] The compact send card is a real button with `aria-expanded` and `aria-controls`.
- [ ] On `/` and `/room/*`, the mobile dock Send tab focuses the note field and does not navigate away. On `/how-it-works`, the fallback to `/` still works.
- [ ] Tapping Send on a room route does not change a guest into a hub host.
- [ ] The full send card has `id="hub-send-card"`.
- [ ] The `Hide` action is 44px and keyboard operable.
- [ ] The pending card file remove buttons have names such as `Remove holiday.png`.
- [ ] The pending status is `aria-live="polite"` and does not read the whole card.
- [ ] The drop zone highlight has a visible focus state and the file input still works.
- [ ] Layout at 360px, 768px, 1024px, 1440px has zero horizontal scroll.
- [ ] `npm test`, `npm run type-check`, `npm run lint`, `npm run build` exit 0.
- [ ] No new dependency in `package.json`.

---

## New Step 17 Checks

### A. First run at 360px

1. Clear `localStorage` and `sessionStorage` keys starting with `ghostdrop.`.
2. Open `/` at 360 x 640.
3. The pairing card is the first card after the H1 and is visually primary.
4. The send area is a compact card with `Pick something to send first`, not the full blue card.
5. Tap it. The blue card appears, `aria-expanded` becomes true, and the page does not navigate.
6. Tap `Hide`. The compact card returns.
7. Repeat at 768px and 1440px. The compact card and Hide action must not exist.

Attach screenshots for 360 and 1440.

### B. Pending drop and QR pulse

1. At 360px, pick one image and one PDF before linking.
2. The user stays on `/`. The pending card appears above the pairing card.
3. Both file names and sizes are visible.
4. The QR ring pulses. `chrome://settings` reduced motion or the OS setting stops it.
5. The status pill reads `Waiting for a connection`.
6. Remove one file. Only one remains.
7. Add a note. The note preview shows its line breaks in the three line clamp.
8. Clear the note. The files stay.
9. Clear the drop. The pending card disappears and the QR ring stops.

### C. Auto send

1. Stage a file and a note on the hub.
2. Scan the QR with a second device.
3. The hub navigates to the room.
4. Exactly one file transfer and one note arrive.
5. The pending card is gone.
6. Reload the receiver. It does not receive a duplicate.
7. Reload the sender and re-stage a file while the room is linked on another route. The flush runs without a manual send.
8. Stage a file while linked on the hub. It sends immediately and never enters the pending card.
9. Open `/room/CODE` with no peer. Type a note. It stages in the pending card, shows `Waiting for a connection`, and does not show `ERR_PEER_DISCONNECTED`.
10. Open `/join?room=CODE` with no peer. Add a file. It stages in the pending card. Link the host. The file sends once.

Record the toast text for each arrival.

### D. Upload paste and drop

| Case | Expected |
| :--- | :--- |
| Drag a file over the card | Lime border, `Drop it right here`, no navigation |
| Drop on the card | Exactly one transfer |
| Drop outside the card | Window overlay and exactly one transfer |
| Paste a screenshot while the note field is focused | Upload, not text |
| Paste text while the note field is focused | Text stays in the field, not a note send |
| Paste a screenshot while the page body is focused | Upload through the global handler |
| Pick the same file twice in a row | The picker resets and sends twice |
| Drop a folder | No crash. If the browser provides files, send the files. If not, nothing happens. |

Attach network or feed evidence that the file count is exactly one per action.

### E. Regression checks

- [ ] The hub still auto navigates to the room when a peer joins.
- [ ] The workspace still sends a normal drop when linked.
- [ ] The TTL picker still works from the hub and the dock.
- [ ] The install card still renders below the send card.
- [ ] The feedback modal still opens.
- [ ] The offline two scan handshake still works.
- [ ] The text formatting from step 16 still works in the pending note preview and after send.

---

## Report Format

Write `qa-report.md` with:

1. Executive summary: P0, P1, P2, P3 counts, build command results, and version.
2. Gate table for gates 1 to 6 with PASS, FAIL, BLOCKED, or MANUAL REQUIRED.
3. New check tables A to E with evidence.
4. Findings with severity, file and line, reproduction, and the applied or requested fix.
5. A final verdict: `PASS` or `FAIL`.

Do not mark the step complete while any P0 or P1 finding is open.
