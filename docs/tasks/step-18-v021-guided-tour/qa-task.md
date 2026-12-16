# Step 18: QA Task - Guided Tour Audit

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-qa` (read only across the repository)

## Write Scope

Only `docs/tasks/step-18-v021-guided-tour/qa-report.md`.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `docs/08-qa-checklist.md`
- `docs/02-brand-persona-and-copy.md`
- `docs/05-motion-spec.md`
- `decisions.md` D-006, D-008, D-009, D-015
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-18-v021-guided-tour/brief.md`
- `docs/tasks/step-18-v021-guided-tour/web-task.md`
- `docs/tasks/step-18-v021-guided-tour/ui-polish-task.md`

## Evidence Rules

1. Every pass needs a file and line reference, a command output, or a manual observation with device, browser, viewport, and timestamp.
2. A first run test needs a clean `localStorage` for `ghostdrop.tour.v1.completed`. Record the exact clear command or DevTools action.
3. A keyboard test needs the full key sequence and the focused element before and after.
4. No em dashes, no emojis, no raw strings in the report.

---

## Gate 1: Brand Tokens, Laroka, Navigation Split and Squiggles

- [ ] The tour uses only token classes and CSS variables.
- [ ] Step titles render in `Laroka`.
- [ ] The spotlight ring is Acid Lime and the scrim is Jet Ink.
- [ ] Desktop `>= 768px` keeps the top pill bar. Mobile `< 768px` keeps the status header and dock.
- [ ] No squiggly line was added to the tour.
- [ ] Existing squiggles still draw only with `stroke-dashoffset: 1 -> 0`.
- [ ] `prefers-reduced-motion: reduce` removes the tour transitions.

## Gate 2: Copy Compliance

- [ ] Grep for the em dash character in `web/src`, the step 18 folder, and `docs/02-brand-persona-and-copy.md` returns zero.
- [ ] Grep for emoji ranges in the changed files returns zero.
- [ ] All `TOUR_*` constants match the docs table exactly.
- [ ] Step titles are 3 to 5 words.
- [ ] Step bodies are one sentence and under 16 words.
- [ ] `tourStepCounter(1, 4)` returns `1 of 4`.
- [ ] No raw error, no `alert()`, no transport words.
- [ ] The tour does not use an exclamation mark.

## Gate 3: Wire Protocol and Chunk Streaming

- [ ] No wire protocol file changed in this step.
- [ ] `CHUNK_SIZE_BYTES` is still `16384`.
- [ ] The tour does not touch a room, a channel, or a transfer.
- [ ] Opening the tour during a transfer does not pause, cancel, or duplicate the transfer.
- [ ] The turn and text behavior from step 16 still passes its smoke checks.

## Gate 4: TTL, Memory and Persistence

- [ ] The only persisted key is `ghostdrop.tour.v1.completed`.
- [ ] No user drop, room code, device name, or note text is written by the tour.
- [ ] `localStorage` failure in private mode does not break the tour.
- [ ] Closing the tour restores body overflow, touch action, and scroll position.
- [ ] The tour removes its scroll, resize, and ResizeObserver listeners on close and unmount.
- [ ] A reload after `Done`, `Skip tour`, or `Escape` does not auto show the tour.

## Gate 5: PWA, Share Target and QR

- [ ] The tour does not auto open on `/?shared=1` or `/?shared=error`.
- [ ] The tour does not auto open on `/join` or `/room/*`.
- [ ] The QR scanner opens after the tour is closed.
- [ ] The install nudge and feedback modal are closed when the tour opens, or the tour is refused while they are open.
- [ ] The service worker is unchanged in this step.

## Gate 6: Accessibility, Responsive Viewports and Build Health

- [ ] The dialog has `role="dialog"` and `aria-modal="true"`.
- [ ] The dialog is labelled by the step title.
- [ ] Focus moves into the dialog on open and returns to the opener on close.
- [ ] `Tab` and `Shift + Tab` cycle inside the dialog and never reach the page behind it.
- [ ] `Escape` closes.
- [ ] `ArrowRight` and `ArrowLeft` move steps.
- [ ] The step counter is visible text.
- [ ] The focus ring is visible on every control.
- [ ] Layout at 320px, 360px, 768px, 1024px, and 1440px has zero horizontal scroll.
- [ ] `npm test`, `npm run type-check`, `npm run lint`, `npm run build` exit 0.
- [ ] No new dependency in `package.json`.

---

## New Step 18 Checks

### A. Auto show

1. Clear `localStorage` key `ghostdrop.tour.v1.completed`.
2. Open `/` at 360px. Wait 1 to 2 seconds.
3. The tour opens on step 1. The pairing card is highlighted. The tooltip does not cover the highlighted card.
4. The first focus is the primary control.
5. Reload. The tour does not auto open.
6. Clear the key again. Open `/?shared=1`. The tour does not auto open.
7. Clear the key again. Open `/join?room=GHST48`. The tour does not auto open.
8. Clear the key again. Link a peer, then return to `/`. The tour does not auto open.
9. Clear the key again. Stage a pending drop, then reload. The tour does not auto open while the drop exists.
10. Clear the key again. Set `prefers-reduced-motion: reduce`. The tour opens with no transition.

Record the exact key value before and after.

### B. Step navigation and highlight

| Step | Anchor present | Expected |
| :--- | :--- | :--- |
| 1 | `[data-tour="pairing"]` | Ring around the pairing card, body scrolled into view |
| 2 | `[data-tour="send"]` | Ring around the send wrapper, compact or expanded |
| 3 | `[data-tour="ttl"]` | Ring around the TTL picker |
| 4 | `[data-tour="offline-link"]` | Ring around the quiet offline link |

1. Resize the window while each step is open. The ring follows the anchor within one frame.
2. Scroll the page while the tour is open. The body does not scroll. The ring stays aligned.
3. Open the tour from `/how-it-works`. Steps with no anchor render centered and are readable.
4. Disable an anchor in DevTools or navigate to a route without it. The step renders centered, no crash.

### C. Replay entry points

1. Desktop 1024px: click `Show me around` in the top bar. The tour opens on step 1.
2. Mobile 360px: tap `Show me around` in the header. The tour opens on step 1.
3. `/how-it-works`: click `Show me around` in the footer. The tour opens.
4. After a replay, `Done` and `Skip tour` still leave the key set and the tour closed.
5. The replay must work even after the tour was completed on a previous visit.

### D. Keyboard and focus

1. Open the tour from the desktop help button.
2. Confirm focus is on `Next`.
3. Press `Tab` repeatedly. Focus cycles through every control and returns to `Next`. It never reaches the page behind.
4. Press `Shift + Tab`. Focus cycles backward.
5. Press `ArrowRight` three times. Reach step 4, where `Next` reads `Done`.
6. Press `ArrowLeft`. Return to step 3.
7. Press `Escape`. The tour closes and focus returns to the help button.
8. Open again and press `Skip tour`. Focus returns to the help button.
9. Open with a screen reader if available. The dialog title and body are announced once per step.

### E. Persistence and layout

- [ ] `Done` writes `ghostdrop.tour.v1.completed = '1'`.
- [ ] `Skip tour` writes the same value.
- [ ] `Escape` writes the same value.
- [ ] No other `ghostdrop.tour.*` key exists.
- [ ] The mobile bottom sheet clears the safe area inset.
- [ ] At 320px, the primary button is full width and the text does not overlap.
- [ ] At 1440px, the tooltip is 380px wide and near the highlight.
- [ ] The scrim does not cover the tooltip.
- [ ] The dimmed page is not interactive.

### F. Regression checks

- [ ] The hub still auto navigates when a peer joins.
- [ ] The pending card, QR pulse, and auto send from step 17 still work after the tour is dismissed.
- [ ] The textarea and formatted note from step 16 still work.
- [ ] The text fidelity and connection help from step 16 still render. Cross network relay remains deferred.
- [ ] The mobile dock still opens the scanner and the timer.
- [ ] The feedback modal still opens.
- [ ] The install nudge still appears on its own schedule.

---

## Report Format

Write `qa-report.md` with:

1. Executive summary: P0, P1, P2, P3 counts, build results, and version.
2. Gate table for gates 1 to 6 with PASS, FAIL, BLOCKED, or MANUAL REQUIRED.
3. New check tables A to F with evidence.
4. Findings with severity, file and line, reproduction, and the applied or requested fix.
5. A final verdict: `PASS` or `FAIL`.

Do not mark the step complete while any P0 or P1 finding is open.
