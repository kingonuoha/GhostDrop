# Step 19: QA Task - Share Target and Teleport Counter Audit

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-qa` (read only across the repository)

## Write Scope

Only `docs/tasks/step-19-v022-share-target-and-teleport-counter/qa-report.md`.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `docs/08-qa-checklist.md`
- `docs/06-protocol-and-tech-spec.md` sections 4 and 5
- `docs/02-brand-persona-and-copy.md`
- `decisions.md` D-004, D-009, D-011, D-017
- `plans/ux-connection-recovery-master-plan.md` sections 2, 3.4, 4, 6, 8
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/brief.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/backend-task.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/web-task.md`

## Evidence Rules

1. Every pass needs a file and line reference, a command output, or a manual observation with device, Android version, browser, PWA install state, and timestamp.
2. The share target must be tested on a real Android device with the PWA installed as a WebAPK. A browser tab or a home screen shortcut is `BLOCKED`, not a pass.
3. The counter must be verified against the PostHog SQL editor and the `/api/stats` response. A screenshot of the badge alone is not enough.
4. No em dashes, no emojis, no raw strings in the report.

---

## Gate 1: Brand Tokens, Laroka, Navigation Split and Squiggles

- [ ] `ShareHintCard` and the pending card on room routes use tokens only.
- [ ] `Laroka` still renders on headings, room codes, and toast titles.
- [ ] Desktop `>= 768px` keeps the top pill bar. Mobile `< 768px` keeps the status header and dock.
- [ ] No new squiggle animation. Existing squiggles draw only.
- [ ] Reduced motion still stops all continuous motion.

## Gate 2: Copy Compliance

- [ ] Grep for the em dash character in `web/src`, the step 19 folder, and `docs/02-brand-persona-and-copy.md` returns zero.
- [ ] Grep for emoji ranges in the changed files returns zero.
- [ ] `SUCCESS_SHARE_SENT`, `SUCCESS_SHARE_CAUGHT`, `ERR_SHARE_MISSED`, and the `SHARE_HINT_*` strings exist in `copyDeck.ts` and docs.
- [ ] The badge says `files and notes teleported safely`, and a note is counted beside a file.
- [ ] No visible `service worker`, `IndexedDB`, `PostHog`, `HogQL`, `WebRTC`, `TURN`, or `P2P`. The approved footnote may name the operating system feature `share targets` in plain English.
- [ ] No raw error and no `alert()`.

## Gate 3: Wire Protocol and Chunk Streaming

- [ ] `CHUNK_SIZE_BYTES` is still `16384`.
- [ ] A shared 5MB photo arrives with the exact byte size and MIME type.
- [ ] A shared 20 line note keeps its formatting.
- [ ] A share with three files sends all three.
- [ ] No binary frame is larger than 16,384 bytes.
- [ ] The share path uses the existing `sendFiles` and `sendText`, not a new sender.

## Gate 4: TTL, Memory and Share Privacy

- [ ] The share handoff record is deleted after the claim. A second claim returns null.
- [ ] A reload before the claim does not resend an old record.
- [ ] A reload after the claim does not resend.
- [ ] The pending store still uses memory only.
- [ ] The share payload is not written to localStorage or sessionStorage.
- [ ] The share payload is not sent to PostHog. Only the teleport count and bucket leave the device.
- [ ] No file name, note text, title, URL, or room code appears in the analytics payload. Inspect the network request.
- [ ] TTL countdowns still work on a shared item after it lands.

## Gate 5: PWA, Share Target and QR

- [ ] The installed PWA appears in the Android share sheet.
- [ ] A share while the app is closed opens the pending flow.
- [ ] A share while a host room is open returns to the host room.
- [ ] A share while a guest join page is open returns to the join page.
- [ ] A share while linked sends immediately.
- [ ] A share over 100MB shows the friendly error.
- [ ] The QR scanner opens from the pending card.
- [ ] The `ShareHintCard` states Android, ChromeOS, and Edge support and says iPhone and Firefox do not.
- [ ] The service worker still serves the app shell offline.

## Gate 6: Accessibility, Responsive Viewports and Build Health

- [ ] The pending card on a room route is keyboard reachable and does not trap focus.
- [ ] The `ShareHintCard` text is readable at 360px and 1440px.
- [ ] The badge aria label says files and notes and the visible text matches.
- [ ] No horizontal overflow at 360px, 768px, 1024px, or 1440px.
- [ ] `npm test`, `npm run type-check`, `npm run lint`, `npm run build` exit 0.
- [ ] No new dependency in `package.json`.
- [ ] The package version is `0.22` in `package.json`, `package-lock.json`, and `constants.ts`.

---

## New Step 19 Checks

### A. Share return URL

Test the pure helper through `npm test` and the live app.

| Case | Expected |
| :--- | :--- |
| Active `/room/ABCDEF?host=1` | Redirect to `/room/ABCDEF?host=1&shared=1` |
| Active `/join?room=ABCDEF` | Redirect to `/join?room=ABCDEF&shared=1` |
| Active `/` | Redirect to `/?shared=1` |
| No window client | Redirect to `/?shared=1` |
| Active `/share-target` | Ignored, fall back to `/` |
| Cross origin client | Ignored |
| Error payload | Same base path with `shared=error` |
| Existing `shared` value | Replaced, not duplicated |

Attach the test output and at least one live `Location` header from the service worker.

### B. Share scenarios on a real Android PWA

Record the device model, Android version, Chrome version, and install state.

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| App closed, share one photo | Opens `/` with pending card and QR | `MANUAL REQUIRED` |
| App closed, share three photos | Pending card lists three files | `MANUAL REQUIRED` |
| Host room open, share one photo | Returns to host room, pending card, QR open | `MANUAL REQUIRED` |
| Guest join page open, share one photo | Returns to join page, pending card | `MANUAL REQUIRED` |
| Linked room, share one photo | Sends immediately, success toast, no pending card | `MANUAL REQUIRED` |
| Share a link from Chrome | Note contains the URL | `MANUAL REQUIRED` |
| Share a title only payload | Note contains the title | `MANUAL REQUIRED` |
| Share a 101MB file | Friendly `share slipped away` toast, no crash | `MANUAL REQUIRED` |
| Share then reload before linking | Pending is gone, no send | `MANUAL REQUIRED` |
| Share then reload after linking | No duplicate send | `MANUAL REQUIRED` |
| Share twice in a row | Both shares are handled, no stale overwrite | `MANUAL REQUIRED` |

If the real device is not available, mark every row `BLOCKED (DEVICE)` and do not sign the step.

### C. Counter query

1. In the PostHog SQL editor, run:
   ```sql
   SELECT sum(ifNull(toFloat(properties.count), 1)) AS total
   FROM events
   WHERE event IN ('file_teleported', 'note_teleported')
   ```
2. Record the total before the test.
3. Send three files in one batch from a test room.
4. Send one note.
5. Run the query again. The total must Increase by 4.
6. Call `/api/stats` after the cache window. The `totalTeleports` must match the query.
7. Confirm an old `file_teleported` event without `count` is counted as 1.
8. Confirm a `note_teleported` event adds 1.
9. Confirm a page view, room creation, or peer connection does not change the total.
10. Confirm the badge is hidden below 100 and shows `Over N+ files and notes teleported safely` above 100.

Attach the query output before and after, and the `/api/stats` JSON.

### D. Privacy inspection

1. Open DevTools Network.
2. Filter for `posthog` or `/capture`.
3. Trigger a file send and a note send.
4. Inspect the request bodies.
5. Confirm they contain `file_teleported` or `note_teleported`, `count`, `total_bytes`, `size_bucket_mb`, and `ttl`.
6. Confirm they do not contain a file name, note text, room code, URL, or device name.
7. Inspect `/api/stats`. It must return only `totalTeleports` and `activeRooms`.
8. Inspect localStorage and sessionStorage. No share content, no pending drop, no note text.
9. Inspect IndexedDB `ghostdrop-share-handoff`. The record is gone after the claim.

### E. Regression checks

- [ ] The room still auto navigates when a peer joins.
- [ ] The pending flush from step 17 still sends a hub picked file.
- [ ] The QR pulse and first run hierarchy still work.
- [ ] The tour from step 18 still opens and replays.
- [ ] The textarea and formatted note still work.
- [ ] No TURN, ICE, or path chip code was added. Cross network relay remains deferred.
- [ ] The offline two scan handshake still works.
- [ ] The install card still appears when installable.
- [ ] The feedback modal still opens.

---

## Report Format

Write `qa-report.md` with:

1. Executive summary: P0, P1, P2, P3 counts, build results, version, and device details.
2. Gate table for gates 1 to 6 with PASS, FAIL, BLOCKED, or MANUAL REQUIRED.
3. New check tables A to E with evidence.
4. Findings with severity, file and line, reproduction, and the applied or requested fix.
5. The exact HogQL query and the before and after totals.
6. A final verdict: `PASS`, `PASS WITH DEVICE ACTION`, or `FAIL`.

Do not mark the step complete while any P0 or P1 finding is open. A missing Android device is a blocker for the share target portion, not a pass.
