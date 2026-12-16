# Step 17 QA Report: v0.20 First Run, Pending Drop and Upload Ergonomics

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

**Auditor:** `@ghostdrop-qa` (read only). Quick facts: version `0.20`, zero new dependencies, cross network relay still deferred.

---

## 1. Executive Summary

| Severity | Open | Notes |
| :--- | :--- | :--- |
| P0 | 0 | No brand, privacy, protocol or build breach found |
| P1 | 0 | No acceptance blocker found |
| P2 | 0 | No non blocking defect that needs a code change |
| P3 | 4 | Dead copy branch, DOM residual compact card, hardcoded `aria-expanded`, missing store test |

**Verdict:** `PASS WITH MANUAL CHECKS`. Zero P0 and zero P1 are open. Fourteen checks are `MANUAL REQUIRED` because they need a second screen, a real clipboard, or a real pointer, and their exact scripts are in section 7.

### 1.1 Build and test results (run from `web/`)

| Command | Exit | Result |
| :--- | :--- | :--- |
| `npm test` | `0` | `tests 43`, `pass 43`, `fail 0`, `skipped 0`, `cancelled 0`, `duration_ms 776.3048` |
| `npm run type-check` | `0` | `tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.sw.json` all clean |
| `npm run lint` | `0` | `eslint .` produced no findings |
| `npm run build` | `0` | `2043 modules transformed`, client bundle written, PWA `precache 18 entries (787.03 KiB)`, `dist/sw.js` generated |

Build note: the PWA step prints one `WARN inlineDynamicImports option is deprecated, please use codeSplitting: false instead`. It is a dependency level warning from `vite-plugin-pwa` plus Vite 8, it is not an error, and it does not come from this step.

### 1.2 Automated audits

| Audit | Command basis | Result |
| :--- | :--- | :--- |
| Version sync | `web/package.json`, `web/package-lock.json` root and `packages[""]`, `constants.ts:8` | `0.20`, `0.20`, `0.20`, `APP_VERSION = '0.20'` |
| Changelog top entry | `web/src/lib/changelog.ts` | `0.20`, `13 Dec 2026, 10:35 PM`, headline `One clear first step, and files that wait for you.`, `isCurrent: true` |
| New dependency | `git diff web/package.json` | Only the `version` line changed. `6` dependencies and `12` devDependencies, identical to the step 16 set |
| Storage API in the pending store | Node scan of `web/src/lib/pendingDrop.ts` | `0` matches for `localStorage`, `sessionStorage`, `indexedDB`, `Storage`. The file has zero import statements |
| Em dash, en dash, emoji in `web/src` | Node scan of 87 `ts/tsx/css/md/json/html` files | `emDash 0`, `enDash 0`, `emoji 0` |
| Em dash, en dash, emoji in the step 17 folder | 6 files (`brief.md`, `qa-task.md`, `ui-polish-task.md`, `web-task.md`, `docs/02-brand-persona-and-copy.md`, step 16 `qa-report.md`) | `0`, `0`, `0` |
| TURN and path chip work | `grep` of `web/src` for `/api/turn`, `peer:path`, `iceConfig` | `0` matches. No `web/src/lib/p2p/iceConfig.ts` exists |
| Protected wire files | `git status --porcelain` on `src/types/protocol.ts`, `src/lib/p2p/fileStreamer.ts`, `src/lib/p2p/chunkReceiver.ts`, `src/sw.ts`, `vite.config.ts` | Unmodified |
| Raw hex in the step 17 files | `grep` for `#rrggbb` in the 9 new or changed step 17 source files | `0` matches, token classes only |

### 1.3 Evidence environment

- Host `ASUS-LAPTOP-DNLA241D`, Windows, session between 2026-12-13 22:30 and 23:10 WCAST.
- Real browser run (Chrome family through the browse extension) against `npm run dev` on `http://localhost:5199`, then the tab was closed and the server stopped. No repository file was written by the browser pass.
- Exact viewports confirmed by `window.innerWidth`: `360`, `768`, `1024`, `1440`. The first desktop sweep was scaled by the host browser zoom to `853`, `1137`, `1600`; it was re-run at exact widths and those exact numbers are the ones quoted.
- The prelaunch wall was passed by writing `ghostdrop.launch.unlocked = '1'` for `localhost:5199` only. That is the one storage key this audit wrote.
- First run storage snapshot after that write and a reload: `localStorage` = `ghostdrop.analytics.distinct_id`, `ghostdrop.launch.unlocked`; `sessionStorage` = `ghostdrop.analytics.session_id`, `ghostdrop.analytics.session_last_active`. No `ghostdrop.pending*` or drop content key exists at any point, before or after staging a file, and none appears after a reload.

---

## 2. Gate Table

| Gate | Result | Evidence |
| :--- | :--- | :--- |
| **1. Brand tokens, Laroka, navigation split, squiggles** | `PASS` | Pending card background measured `rgb(235, 234, 228)` (`#EBEAE4` Warm Stone) at 360, never Cobalt (`PendingDropCard.tsx:122`). `Your drop is ready` computed `font-family: Laroka, "Bricolage Grotesque", system-ui, sans-serif` (`type-h2`, `index.css:151-152`). Desktop `1440` renders the floating top pill bar and no dock; mobile `360` renders the status header plus the floating dock (`AppShell.tsx:52-64`). The QR halo is a `box-shadow` keyframe only (`index.css:508-524`), not a squiggle and no squiggly path is animated by it. Every squiggle still draws through `stroke-dasharray: 1` and `stroke-dashoffset` (`index.css:216-232`), zero transform based entrance. Reduced motion holds the halo static (`index.css:576-581`) |
| **2. Copy compliance** | `PASS` | Zero em dashes, en dashes and emojis in `web/src`, the step 17 folder and `docs/02-brand-persona-and-copy.md`. All 15 new constants compared against the docs 2.4 table, 15 of 15 identical (`copyDeck.ts:513-549`). `pendingMoreFilesLabel(1)` returns `and 1 more file`, `(2)` returns `and 2 more files`, `(4)` returns `and 4 more files`, and the real card rendered `and 2 more files` with four files at 360x640. No queue, buffer, observer, state, flush, socket or protocol word is rendered. No `alert()` and no raw transport string in `web/src`. The pending title and body carry no exclamation mark |
| **3. Wire protocol and 16KB streaming** | `PASS`, with 2 rows `MANUAL REQUIRED` | `protocol.ts:6` still `CHUNK_SIZE_BYTES = 16384`, `fileStreamer.ts:81` still sets `bufferedAmountLowThreshold`, both files unmodified. `FILE_CHUNK` header plus binary pairing untouched. Auto send reuses `sendFiles` and `sendText` (`usePendingDropFlush.ts:100,121`), no new sender. A pending payload cannot reach the wire before a link: `HomeHub.tsx:124`, `ConnectedWorkspace.tsx:112`, `MobileJoin.tsx:181` all guard on `isLinked`, and the flush hook returns at `usePendingDropFlush.ts:74`. The 5MB byte and MIME arrival and the formatted note arrival are `MANUAL REQUIRED` |
| **4. TTL, memory and pending privacy** | `PASS` | `pendingDrop.ts` imports nothing and writes no storage. `takePendingDrop()` empties the slot and notifies before any send (`pendingDrop.ts:126-132`), and the only caller is `usePendingDropFlush.ts:87`, so one consumer wins. Browser proof: stage a file, reload, the card is gone and no key was written. Removing one of two files left exactly one row. Clearing the note kept the file row. Clearing the drop removed the card and the ring. TTL presets are applied by the unchanged `sendFiles` and `sendText` path. Duplicate send on remount is structurally blocked by the atomic take and is also listed as a manual confirmation |
| **5. PWA, share target and QR** | `MANUAL REQUIRED` | Static half passes: `dist/manifest.webmanifest` carries `share_target` `POST /share-target`, `multipart/form-data`, and icons `192`, `512`, `512 maskable`; `sw.ts` and `vite.config.ts` are unmodified. `Scan to connect` calls `openScanner('join')` on all three hosts (`HomeHub.tsx:178`, `ConnectedWorkspace.tsx:166`, `MobileJoin.tsx:264`). The ring is bound to `Boolean(pending) && !isLinked` (`HomeHub.tsx:204`) and both QR views carry the class (`RoomCodeCard.tsx:236,292`). The install, the camera open, the denied camera fallback and the ring stopping on a real peer join need real hardware |
| **6. Accessibility, viewports and build health** | `PASS` | Exact viewports `360`, `768`, `1024`, `1440` all measured `scrollWidth - clientWidth = 0`. Compact card is a real `button` with `aria-expanded` and `aria-controls="hub-send-card"` (`HomeHub.tsx:215-240`), the full card carries `id="hub-send-card"` (`:243`), `Hide` measured exactly `44px` tall and is a native button (`:299-307`). Dock Send focuses the note field on `/` (verified: `activeElement` was `hub-note`, path stayed `/`), on `/room/84AUL2` as a guest (path stayed `/room/84AUL2`, `activeElement` was `room-note`), and on `/join?room=84AUL2` (composer registered at `MobileJoin.tsx:167-176`). On `/how-it-works` the fallback still navigates to `/`. Remove buttons read `Remove holiday.png`, `Remove boarding-pass.pdf`, `Remove this note`. Only the status pill is a live region (`PendingDropCard.tsx:144-150`). Drop zone button has a visible `focus-visible` outline (`DropZone.tsx:116`) and its file input was exercised in the browser. All four build commands exit `0` |

---

## 3. Checks A to E

### A. First run at 360px

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| A1 | Clear `ghostdrop.*` storage | `PASS` | Cleared the origin, then wrote only `ghostdrop.launch.unlocked` to pass the wall. Residual keys are the two analytics ids and the unlock flag, listed in 1.3. No drop key exists |
| A2 | Open `/` at 360 x 640 | `PASS` | `innerWidth 360`, `innerHeight 640`, mobile emulation on |
| A3 | Pairing card is the first card after the H1 and visually primary | `PASS` | DOM order `hub-title`, `pairing`, `send`. The lime pairing card fills the first screen, the Cobalt card is not painted |
| A4 | Compact card reads `Pick something to send first`, not the blue card | `PASS` | Compact button text `Pick something to send first / It waits here until your other screen joins.`, `#hub-send-card` display `none` |
| A5 | Tap it: blue card appears, no navigation | `PASS` with note | After the tap: compact card gone, `#hub-send-card` display `flex`, path still `/`, focus moved to `#hub-send-card`. `aria-expanded` cannot become true because the trigger unmounts (P3-4) |
| A6 | Tap `Hide`: compact card returns | `PASS` | Compact card visible again, full card display `none`, path `/`, overflow `0` |
| A7 | Repeat at 768 and 1440: compact card and Hide must not exist | `PASS` with note | At `768`, `1024`, `1440` the compact card and `Hide` are never painted, never focusable (`getClientRects().length` is `0`), and the dock is hidden. The compact button is still present in the DOM behind `md:hidden` (P3-3) |
| A8 | Screenshots at 360 and 1440 | `PASS` | Captured inline and inspected at both widths. They are not saved to the repository because this audit may only write this report. Re-capture from the manual script if an artefact is required |

### B. Pending drop and QR pulse

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| B1 | Pick one image and one PDF before linking | `PASS` | `holiday.png` (100 B) and `boarding-pass.pdf` (192 B) through the hub root picker |
| B2 | Stays on `/`, pending card above the pairing card | `PASS` | Path `/`, order `hub-title`, `pending-drop-title`, `pairing`, `send` |
| B3 | Both names and sizes visible | `PASS` | Rows `holiday.png / 100 B` and `boarding-pass.pdf / 192 B` |
| B4 | QR ring pulses, reduced motion stops it | `PASS` | `animationName: pending-qr-ring` normally; under `prefers-reduced-motion: reduce` it became `animationName: none` with a static `0 0 0 3px rgba(30, 69, 251, 0.22)` halo |
| B5 | Status pill reads `Waiting for a connection` | `PASS` | Live region text exactly that, and it still reads the same under reduced motion |
| B6 | Remove one file, only one remains | `PASS` | After `Remove holiday.png`, the only row left is `boarding-pass.pdf / 192 B` |
| B7 | Add a note, line breaks show in the clamp | `PASS` | Staged `  line one\n\n    indented line\ttabbed\nline four`. Preview text is byte identical, `white-space: pre-wrap`, `tab-size: 2`, and `-webkit-line-clamp` is `2` at 640px tall and `3` above, per the accepted 640px fold deviation |
| B8 | Clear the note, files stay | `PASS` | `Remove this note` present before, absent after, file row unchanged |
| B9 | Clear the drop, card and ring disappear | `PASS` | `#pending-drop-title` absent, `.pending-qr-ring` absent, order back to `hub-title`, `pairing`, `send` |

### C. Auto send

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| C1 | Stage a file and a note on the hub | `PASS` | Both staged in one session, see B |
| C2 | Scan the QR with a second device | `MANUAL REQUIRED` | Script M1 |
| C3 | Hub navigates to the room | `PASS` (code) | `HomeHub.tsx:88-90` navigates on `isLinked`; the live half is inside M1 |
| C4 | Exactly one file transfer and one note arrive | `MANUAL REQUIRED` | Script M1, record both toast texts |
| C5 | Pending card is gone | `PASS` (code) | The atomic take empties the slot before any send (`usePendingDropFlush.ts:87`) |
| C6 | Reload the receiver, no duplicate | `MANUAL REQUIRED` | Script M3 |
| C7 | Reload the sender and re-stage while the room is linked | `MANUAL REQUIRED` | Script M2 |
| C8 | Stage a file while linked on the hub, it never enters the pending card | `PASS` (code) | `HomeHub.tsx:124-126` sends directly through `sendFiles`; the store is untouched |
| C9 | `/room/CODE` with no peer: note stages, `Waiting for a connection`, no `ERR_PEER_DISCONNECTED` | `PASS` | Browser: `/room/84AUL2?host=1`, submitted `hello from the room route\nsecond line`. Pending card appeared with that exact text, `Waiting for a connection` pill, no `Screen disconnected`, no `closed the page`, no error toast. This closes P3-1 of `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-report.md` |
| C10 | `/join?room=CODE` with no peer: file stages, then sends once after the host links | `PASS` for staging, `MANUAL REQUIRED` for the send | Browser: `/join?room=84AUL2`, `join-photo.png` staged, `Waiting for a connection`, no error toast. The second half is script M1 |

### D. Upload paste and drop

| Case | Result | Evidence |
| :--- | :--- | :--- |
| Drag a file over the card | `PASS` (code) | `DropZone.tsx:51-64` sets `over` and stops propagation, `:92-93` swaps to `border-brand-lime` plus `bg-white/20`, `:130` renders `Drop it right here`. Real pointer drag in script M7 |
| Drop on the card, exactly one transfer | `PASS` (code) | `DropZone.tsx:73-82` reads `dataTransfer.files`, resets depth, and calls `onFiles` once after `stopPropagation`. Script M7 confirms the count |
| Drop outside the card: overlay plus one transfer | `PASS` (code) | The window handler and `DropOverlay` are unchanged and still mounted (`HomeHub.tsx:156,328`). Script M7 |
| Paste a screenshot with the note field focused: upload, not text | `PASS` (code) | `TextComposer.tsx:132-144` reads clipboard files and prevents the default only when a file exists. Script M6 |
| Paste text with the note field focused: stays in the field | `PASS` (code) | `TextComposer.tsx:139` returns when no file is present, and `useClipboardPaste.ts:47` skips any typing target. Script M6 |
| Paste a screenshot with the body focused | `PASS` (code) | `useClipboardPaste.ts:52-57` prefers files and prevents the default. Script M6 |
| Pick the same file twice in a row | `PASS` | Input reset in both pickers (`DropZone.tsx:44-49`, `HomeHub.tsx:149-154`) |
| Drop a folder | `PASS` (code) | No directory API is used. `handleFiles` returns on an empty list, so a folder that yields no files is a no op, and one that yields files is treated as that file list. Script M7 |

### E. Regression checks

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| E1 | Hub still auto navigates when a peer joins | `PASS` (code) | `HomeHub.tsx:88-90`; live half in M1 |
| E2 | Workspace still sends a normal drop when linked | `PASS` (code) | `ConnectedWorkspace.tsx:118` after the `isLinked` guard |
| E3 | TTL picker works from the hub and the dock | `PASS` (code) | `HomeHub.tsx:291`, dock panel `MobileBottomDock.tsx:121-148`. Interaction in M9 |
| E4 | Install card still renders below the send card | `PASS` | `HomeHub.tsx:312`, after the two card grid |
| E5 | Feedback modal still opens | `PASS` (code) | `MobileBottomDock.tsx:151-162` calls `openFeedback`, `AppShell` renders `FeedbackModal` |
| E6 | Offline two scan handshake still works | `MANUAL REQUIRED` | Script M8. `OfflineLinkCard` and the offline engine are unmodified this step |
| E7 | Step 16 text formatting in the preview and after send | `PASS` for the preview, `MANUAL REQUIRED` after send | Preview kept the leading spaces, the blank line, the four space indent and the tab exactly. Delivery in M1 |

### 3.1 Step 17 self audits requested by the orchestrator

| # | Confirmation | Result |
| :--- | :--- | :--- |
| 1 | `pendingDrop.ts` imports no storage API | `PASS`. Zero imports, zero storage identifiers |
| 2 | `takePendingDrop()` clears before send, one consumer wins | `PASS`. `pendingDrop.ts:126-132` clears and notifies, then returns the capture; the only call site is `usePendingDropFlush.ts:87` and the `flushingRef` guard blocks a second run |
| 3 | Flush caps attempts and re-stashes exactly the failures | `PASS`. `MAX_AUTO_ATTEMPTS = 2` (`:27`), the content signature blocks an identical retry (`:39-44,79`), every unreported file is treated as failed (`:114-116`), a failed note is kept beside the failed files (`:123-127`), and nothing is re-stashed when everything landed (`:128-132`) |
| 4 | `HomeHub` hidden input exists outside the collapsible card | `PASS`. `HomeHub.tsx:318-326`, a sibling of the grid, not inside `#hub-send-card` |
| 5 | Dock Send registers on `/`, `/room/*`, `/join` | `PASS`. `HomeHub.tsx:107-119`, `ConnectedWorkspace.tsx:98-107`, `MobileJoin.tsx:167-176`. The `/join` start state has no composer, so the documented fallback to `/` applies there and only there |
| 6 | No `sendFiles` or `sendText` when `!isLinked` | `PASS`. `ConnectedWorkspace.tsx:112-121,125-130`, `MobileJoin.tsx:181-187,194-199`. Both stage instead, and both mount the flush hook (`:94` and `:206`) |
| 7 | No TURN or ICE file added | `PASS`. No `iceConfig.ts`, no `/api/turn`, no `peer:path`, no path chip. `peerjsEngine.ts` is unmodified by this step and its pre-existing STUN defaults and `VITE_TURN_*` env read are outside this step |
| 8 | No em dash or emoji in `web/src` and the step 17 folder | `PASS`. `0` in both scans |
| 9 | No new dependency | `PASS`. `git diff web/package.json` shows only the version line |

---

## 4. Findings

### P3-1: The pending store has no automated coverage

- **Severity:** P3
- **Files:** `web/tsconfig.test.json:18-23`, `web/src/lib/pendingDrop.ts`
- **Reproduction:** `npm test` compiles only the `include` list, and `pendingDrop.ts` is not in it. The merge, dedupe, collapse to `null`, `createdAt` carry and atomic take rules have no test.
- **Status:** accepted deviation. Node `v26.15.0` on this host does provide `File`, so the test is possible without a new dependency.
- **Requested fix:** in a batch that owns the harness, add `src/lib/pendingDrop.ts` to `tsconfig.test.json` and a `test/pendingDrop.test.ts` covering take-twice, dedupe by name plus size plus lastModified, and the empty collapse.

### P3-2: The pending card's linked and sending state can never render

- **Severity:** P3
- **Files:** `web/src/components/room/PendingDropCard.tsx:140,149,228-232`, `web/src/pages/ConnectedWorkspace.tsx:162`, `web/src/pages/MobileJoin.tsx:260`, `web/src/pages/HomeHub.tsx:88-90`
- **Reproduction:** link a peer while a drop waits. The hub navigates to the workspace, and both room pages render the card only when `!isLinked`. `PENDING_BODY_SENDING` and `PENDING_STATUS_SENDING` are therefore unreachable, and on the hub the card unmounts as the flush takes the queue.
- **Impact:** none on behaviour. Two copy keys and one branch are dead weight and could mislead a later edit.
- **Requested fix:** either remove the `isLinked` branch from the card and its three call sites, or keep the card mounted while a flush is in flight so `Sending now...` is real.

### P3-3: The compact send card stays in the DOM on desktop

- **Severity:** P3
- **Files:** `web/src/pages/HomeHub.tsx:214-240`
- **Reproduction:** at `1440`, `document.querySelector('button[aria-controls="hub-send-card"]')` still returns the button with `display: none` from `md:hidden`.
- **Impact:** none for a person. The control is never painted, never focusable and never in the tab order, and check A7 passes visually.
- **Requested fix:** none required. If the QA task wording `must not exist` should hold literally, render it only under a `(max-width: 767px)` match instead of `md:hidden`.

### P3-4: `aria-expanded` on the compact send card is hardcoded false

- **Severity:** P3
- **Files:** `web/src/pages/HomeHub.tsx:218`
- **Reproduction:** at `360`, activate the compact card. The button unmounts and focus lands on `#hub-send-card`, so no element ever reports `aria-expanded="true"`. Check A5 asks for that transition.
- **Impact:** Gate 6 only requires the attribute to exist, so the gate passes. A screen reader hears `collapsed`, then the expanded region, which is a coherent but not literal disclosure.
- **Requested fix:** either keep the trigger mounted and toggle the attribute, or drop `aria-expanded` and rely on the focus move into `#hub-send-card`, which the ui-polish note already documents.

---

## 5. Cross Network Relay

Cross network relay stays deferred and no work from this step touched it. There is no `/api/turn`, no ICE resolver file, and no `Direct link` or `Safe relay` chip. The offline direct path still builds `RTCPeerConnection` with an empty `iceServers` list (`offlineDirectEngine.ts:641`). The pre-existing STUN defaults and the optional `VITE_TURN_*` read inside `peerjsEngine.ts` were not modified by this step, so Gate 3 item 7 of `docs/08-qa-checklist.md` is unaffected. See `plans/deferred-cross-network-relay.md`.

---

## 6. Orchestrator Follow Ups Outside This Audit

1. `AGENTS.md` section 5 still records baseline `0.19`. Bump it to `0.20` only after this report is accepted.
2. `docs/07-build-order.md` step 17 status is not yet marked complete.
3. Attach the 360 and 1440 captures to this folder if the step needs stored artefacts. This audit inspected them inline and wrote no binary file.

---

## 7. Manual Checks Still Owed

All of these need two real screens, a real clipboard, or a real pointer. Record device, browser, viewport and timestamp for each.

**M1. Auto send, one shot (C2, C4, C10, E1, E7)**
1. Clear `ghostdrop.*` on both devices. Open `/` on screen A at 360px.
2. Stage `holiday.png` and a three line note with leading spaces and a tab on screen A. Confirm the pending card names both and the ring pulses.
3. Scan the QR on screen B. Expected: screen A moves to `/room/CODE`, the pending card is gone, exactly one file toast and one note toast appear, and screen B shows one file and one note.
4. Record both toast texts.
5. Repeat with `/join?room=CODE` on screen B: add `join-photo.png` with no peer, link from screen A, and confirm exactly one arrival.
6. Confirm screen B's note card still shows the leading space, blank line and tab.

**M2. Flush while already linked (C7)**
1. With both screens linked, reload screen A and land on `/room/CODE?host=1`.
2. Re-stage a file with no manual Send. Expected: it sends without a reload and without a second copy.

**M3. Duplicate send guard (C6)**
1. Send a staged file through the pending path.
2. Reload the receiver, then reload the sender and return to the room. Expected: no replay on either side.

**M4. Share target and install (Gate 5)**
1. Install the PWA on Android or ChromeOS, close it, share a photo from Gallery to GhostDrop. Expected: the app opens on a visible pending card with the QR.
2. Repeat with a room already open. Expected: the share returns to that room and sends when linked.

**M5. QR scanner (Gate 5)**
1. Tap `Scan QR` in the dock, deny the camera. Expected: `No camera? No problem!` and the six letter field, then a successful join by typing.
2. Allow the camera and confirm the scanner opens, including from the pending card `Scan to connect`.

**M6. Clipboard (D4, D5, D6)**
1. Focus the note field and paste a screenshot. Expected: upload, not text.
2. Focus the note field and paste text. Expected: text stays in the field and no note is sent.
3. Focus the page body and paste a screenshot. Expected: one upload.

**M7. Drag and drop (D1, D2, D3, D8)**
1. Drag a file over the upload card. Expected: lime border, `Drop it right here`, no navigation.
2. Drop it. Expected: exactly one transfer in the feed.
3. Drag outside the card. Expected: the window overlay, then exactly one transfer.
4. Drop a folder. Expected: no crash. Files that the browser exposes send, an empty result does nothing.

**M8. Offline handshake (E6)**
1. On both screens, turn off internet but keep the same Wi-Fi or hotspot.
2. Complete the two scan offline handshake and confirm a file still arrives.

**M9. TTL and feedback (E3, E5)**
1. Change the timer from the hub card and again from the dock, on both a hub and a room route.
2. Open the feedback modal from the dock panel and confirm it renders and closes.
3. After an auto send, confirm the arriving items still count down and expire, and that burn on first copy still works.

**M10. Ring stop on link (Gate 5)**
1. With a drop waiting on screen A, join from screen B and confirm the halo is gone as the hub leaves the pairing view.

---

## 8. Final Verdict

**`PASS WITH MANUAL CHECKS`**

Zero P0 open. Zero P1 open. Four P3 findings, none of which changes a shipped behaviour. Version `0.20` is correct in `web/package.json`, `web/package-lock.json` and `web/src/lib/constants.ts`, the changelog top entry is `0.20`, and `npm test` (43 of 43), `npm run type-check`, `npm run lint` and `npm run build` all exit `0`. The step may be marked complete once the manual scripts in section 7 are run and attached, or the owner may accept this report plus those scripts as the gate.
