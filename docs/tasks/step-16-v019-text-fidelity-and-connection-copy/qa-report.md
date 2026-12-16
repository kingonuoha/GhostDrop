# Step 16: QA Report - v0.19 Text Fidelity and Honest Connection Copy

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

**Auditor:** `@ghostdrop-qa` (read only audit, this file is the only write)
**Scope:** `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-task.md`, gates 1 to 6 and checks A to D
**Repository state:** commit `531a6ca`, app version `0.19`, Node `v26.15.0`, npm `11.21.3`, Windows (win32)
**Audit run:** 2026-12-13 22:15 WCAST
**Verdict:** PASS WITH MANUAL CHECKS, 0 P0, 0 P1, 3 P2, 2 P3

---

## 1. Executive Summary

Step 16 shipped the textarea composer, the shared plain text helper, the formatted note card, the `ERR_LINK_BLOCKED` failure copy, the same Wi-Fi recovery action, the two line connection help, version `0.19` and the changelog entry. Zero dependencies were added, and no relay work leaked into the step.

The strongest part is the text path. `normalizeTextPayload` is pure, idempotent, and proven at the byte boundary: exactly 65,536 UTF-8 bytes passes, 65,537 fails, and a 65,536 code unit string that carries 65,537 bytes also fails. Leading spaces, tabs, trailing spaces and internal blank lines survive unchanged. The sender normalizes once, the receiver stores `packet.text` verbatim, the card renders it with `pre-wrap`, `break-words` and `tab-size: 2`, and Copy reads the stored string. Nothing truncates.

The connection copy is honest in the code. `feedbackKeyForError` returns `ERR_LINK_BLOCKED` for `CONNECT_TIMEOUT` and `SIGNALING_ERROR` and no longer takes a role, so host and guest read the same card. `ERR_ROOM_NOT_FOUND` is kept for a bad or unavailable code. The card body names the network and never a closed page, the action handler is the reconnect path, and the quiet same Wi-Fi pill and the two line help sit under it.

The remaining risk is environmental, not structural: the two device, viewport and installed PWA evidence is not attached yet. This report marks those items `MANUAL REQUIRED` and supplies the exact script, so `PASS WITH MANUAL CHECKS` is the honest verdict. No P0 or P1 is open.

### 1.1 Build and test results, run from `web/`

| Command | Exit | Result |
| :--- | ---: | :--- |
| `npm test` | 0 | 43 tests, 43 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo, `941ms` to `1060ms` across two runs |
| `npm run type-check` | 0 | `tsc --noEmit` for `tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.sw.json`, no output |
| `npm run lint` | 0 | `eslint .`, no output |
| `npm run build` | 0 | `tsc -b` then `vite build`, entry `258.63 kB` raw and `74.00 kB` gzip, CSS `57.46 kB`, PWA precache 18 entries `774.39 KiB` |

Notes on the build log. The only warning is the pre-existing `inlineDynamicImports` deprecation from `vite-plugin-pwa`, not a project error. The entry chunk is `258.63 kB`, well under the `< 500 kB` bar recorded in `docs/tasks/step-11-improvements/qa-task.md:33`, and no Vite chunk size warning appears. The 12 `web/test/text.test.ts` cases are included in the 43, beside 15 acoustic and 16 compact SDP tests.

---

## 2. Gate Table

| Gate | Status | Evidence |
| :--- | :--- | :--- |
| 1. Tokens, Laroka, navigation split, squiggles | PASS | No raw hex and no arbitrary colour class in any changed surface. `type-h3` (Laroka) still titles the failure card. `MobileStatusHeader.tsx:31` and `MobileBottomDock.tsx:90` are `md:hidden`, `DesktopTopPillBar.tsx:60` is `hidden md:block`. New files contain no squiggle. Reduced motion block `index.css:502` and `tokens.css:121` unchanged and still sets `stroke-dashoffset: 0`. |
| 2. Copy compliance | PASS | Zero em dashes and zero emojis by grep. Seven required keys exist in `copyDeck.ts` and `docs/02-brand-persona-and-copy.md`. No `LINK_*` label in active code. No visible transport word. No `alert()`. `ERR_LINK_BLOCKED` body is the honest network wording. `ERR_NOTE_TOO_LONG` is raised before the engine call and the field is kept. |
| 3. Wire protocol and 16KB streaming | MANUAL REQUIRED | Constants, `TEXT` shape, `FILE_CHUNK` pairing and all size guards verified unchanged. No TURN endpoint, ICE resolver, `peer:path` or path chip. The same Wi-Fi 5 MB transfer is a two device check and is not run. |
| 4. TTL, memory and connection cleanup | PASS | Janitor, `beforeunload` and `pagehide` untouched. Composer clears only when `onSend` returns true. `sendText` rejects an oversized note before touching the engine. No storage write and no analytics field for note text, file name or room code. Disclosure is local state, no scroll lock. |
| 5. PWA, share target and QR | MANUAL REQUIRED | Manifest and service worker untouched, `share_target` and both icons present in the built manifest. Scanner denial maps to `ERR_CAMERA_DENIED`. Failure card same Wi-Fi pill calls `activateOfflineDirect()` then `openScanner('join')`. Installed PWA, live camera and offline navigation need a device. |
| 6. Accessibility, viewports and build health | MANUAL REQUIRED | Label, 44px targets, keyboard operability, `aria-expanded`, Enter rules and the focus ring are verified in code. `-webkit-line-clamp:6` and `tab-size:2` are in the emitted CSS. Four commands exit 0 and no dependency changed. Pixel and pointer evidence at 360, 768 and 1440 is not attached. |

---

## 3. Check A: Text Fidelity Matrix

Helper level results were executed against the compiled `web/.test-build/src/lib/text.js` with Node `v26.15.0`, so the before and after strings below are exact, not described.

| # | Input | Expected | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- |
| A1 | 20 lines, two leading spaces each | Every line keeps its spaces | PASS at helper, MANUAL on screen | Input `"  alpha\n  beta\n  gamma"` returned byte identical. 20 line fixture: line count 20, first line `"  line 1"`, last line `"  line 20"`. Render check in P2-2. |
| A2 | One tab indented line | Tab renders at size 2, no collapse | PASS at helper, MANUAL on screen | `"\tindented\n\t\tdouble"` returned byte identical. `[tab-size:2]` and `tab-size:2` are in `TransferCard.tsx:282,286` and in `dist/assets/index-tL1vWyNt.css`. |
| A3 | Two blank lines between paragraphs | Both blank lines remain | PASS at helper, MANUAL on screen | `"one\n\n\nthree"` returned byte identical, line count 4. |
| A4 | Windows CRLF paste | Sends as LF, same line breaks | PASS | `"first\r\nsecond\r\nthird"` returned `"first\nsecond\nthird"`. Bare CR also normalized. `text.ts:17,28`. |
| A5 | Short note with one newline | Two lines, no `Show full note` | PASS | `canExpand = lineCount > 6 || value.length > 240` is false for two short lines, so no toggle renders. `TransferCard.tsx:249-252,291-300`. |
| A6 | Note longer than 240 characters | `Show full note` appears, expands without losing format | PASS at code, MANUAL on screen | `TransferCard.tsx:252` true for over 240. Expanded branch keeps `whitespace-pre-wrap break-words [tab-size:2]` at `:286`. |
| A7 | Copy on a formatted note | Clipboard matches normalized text exactly | PASS at code, MANUAL for clipboard | `copyItem` reads `item.text` (`useGhostRoom.ts:1859-1860`), the stored value is the normalized send value (`:1674`), and the receiver stores `packet.text` verbatim (`:825-832`). |
| A8 | 65,537 byte paste | `ERR_NOTE_TOO_LONG`, text stays | PASS at helper and code, MANUAL for live paste | `isTextWithinBudget` false at 65,537 (`text.ts:47-49`), `sendText` announces `ERR_NOTE_TOO_LONG` and returns false before the engine (`useGhostRoom.ts:1647-1650`), composer clears only on `sent` true (`TextComposer.tsx:107-108`). |
| A9 | Whitespace only paste | Send stays disabled | PASS | `isEmpty` is `normalizeTextPayload(value).length === 0` (`TextComposer.tsx:99`), used in `disabled` at `:198`. Whitespace only normalizes to empty. |
| A10 | Screenshot pasted in the focused composer | File path runs, not text | PASS at code, MANUAL live | `TextComposer.tsx:132-144` reads clipboard files, prevents default and calls `onFilesPaste`. Shared reader in `paste.ts`. Wired in all three pages. |
| A11 | Screenshot pasted on the page body | Existing global paste path runs | PASS at code, MANUAL live | `useClipboardPaste` keeps its typing target guard and now imports the shared `readClipboardFiles`; `HomeHub.tsx:90-95` and `ConnectedWorkspace.tsx:100` unchanged in behaviour. |

Outer blank line behaviour is included because it is part of the contract. Input `"\n\n  keep me  \n  second  \n\n"` returned `"  keep me  \n  second  "`. Whitespace only returned `""`. The helper never mutates its input and is idempotent, proven in `web/test/text.test.ts:69-77`.

---

## 4. Check B: Connection Failure Copy

| # | Case | Status | Evidence |
| :--- | :--- | :--- | :--- |
| B1 | Disconnect one screen after a link | PASS at code, MANUAL live | Endpoint departure keeps `ERR_PEER_DISCONNECTED` (`useGhostRoom.ts:1384` host, `:1391` guest, `:964` offline direct). Card reads `Screen disconnected`, `Your other screen closed the page. Tap below to reconnect!`, `Reconnect` (`copyDeck.ts:220-225`). |
| B2 | Wrong or unreachable room | PASS at code, MANUAL live | `INVALID_ROOM_CODE` and `ROOM_CODE_UNAVAILABLE` map to `ERR_ROOM_NOT_FOUND`. `CONNECT_TIMEOUT` and `SIGNALING_ERROR` map to `ERR_LINK_BLOCKED` for both roles (`useGhostRoom.ts:328-339`, no role parameter, call sites `:1396` and `:1471`). Rejoin budget and offline handshake gates kept at `:1399` and `ConnectedWorkspace.tsx:105-112`. |
| B3 | Body names the network, not a closed page | PASS | Title `That network is being shy`. Body `We tried to reach your other screen but the network blocked us. Try again, or put both screens on the same Wi-Fi.` (`copyDeck.ts:233-235`, matches `docs/02-brand-persona-and-copy.md:243`). Word for word match. |
| B4 | Primary action | PASS, wording superseded | The step brief section 4 and the copy deck name the label `Try Again` (`copyDeck.ts:235`); the button runs the reconnect handler (`ConnectedWorkspace.tsx:161`). The qa-task line `Reconnect` is the older label. See P3-2. |
| B5 | `Use same Wi-Fi instead` is a quiet secondary | PASS at code, MANUAL tap | Stone pill, not a filled cobalt button, `min-h-[44px]`, calls `room.activateOfflineDirect()` then `openScanner('join')` (`ConnectedWorkspace.tsx:171-183`, `MobileJoin.tsx:284-296`). |
| B6 | Connection help opens with two lines only | PASS | Real `button` with `aria-expanded` and `aria-controls`, one `Wifi` line and one `ShieldAlert` line, no third line (`ConnectionHelp.tsx:29-71`). Copy from `CONNECTION_HELP_SAME_WIFI` and `CONNECTION_HELP_FIREWALL`. |
| B7 | No relay promise visible | PASS | No `TURN`, `STUN`, `ICE`, `NAT`, `candidate`, `relay`, `socket`, `buffer`, `WebRTC` or `P2P` in any string literal of the changed components or the deck. The only hits are code comments (`ConnectionHelp.tsx:18-19`, `copyDeck.ts:488-489`) and one unread engine status detail (`offlineDirectEngine.ts:655`). |

The failure card renders only when a connection error exists, the room is not reconnecting and no offline handshake is running. The help and the same Wi-Fi pill render only when the room is not linked and either a failure or the offline mode is present, so the route is never shown without a reason.

---

## 5. Check C: Same Wi-Fi Regression

| # | Case | Status | Evidence |
| :--- | :--- | :--- | :--- |
| C1 | Two devices on one Wi-Fi still connect | MANUAL REQUIRED | Script P2-1. |
| C2 | Direct path with no relay or public STUN dependency | PASS at code, MANUAL live | `buildIceServers` returns `[]` on a private LAN, offline or hotspot origin unless the static manual `VITE_TURN_URL` is set (`peerjsEngine.ts:170-185`, unchanged this step). `isPrivateLanHost` and `iceUnmask.ts` untouched. |
| C3 | File transfer and formatted note both pass | MANUAL REQUIRED | Script P2-1. |
| C4 | Offline two scan handshake still works | MANUAL REQUIRED | Script P2-1. |
| C5 | QR scanner opens from the hub and from the failure card | MANUAL REQUIRED | Handler verified at `ConnectedWorkspace.tsx:174-177`. Live camera check in P2-3. |

---

## 6. Check D: Build and Scope

| # | Case | Status | Evidence |
| :--- | :--- | :--- | :--- |
| D1 | `npm test` includes the text suite and passes | PASS | 43 of 43 pass, 12 in `web/test/text.test.ts`, `text.ts` in `tsconfig.test.json:20`. |
| D2 | `type-check`, `lint`, `build` exit 0 | PASS | Exit `0`, `0`, `0` in section 1.1. |
| D3 | No new dependency | PASS | `package.json` diff is the version line only. Lock diff is two version lines. Dependency list unchanged: `jsqr`, `lucide-react`, `peerjs`, `qrcode.react`, `react`, `react-dom`. |
| D4 | No `/api/turn`, `iceConfig.ts`, `peer:path`, or path chip file | PASS | `web/api/turn.ts` and `api/turn.ts` absent. `web/api` holds only the pre-existing `og.ts` and `stats.ts`; root `api` holds only `stats.ts`. `web/src/lib/p2p/iceConfig.ts` absent. `peer:path` appears only in the deferred plan and task text. No path chip component or string. |
| D5 | Deferred relay plan exists and is marked deferred | PASS | `plans/deferred-cross-network-relay.md:5` reads `Status: DEFERRED by owner on 2026-12-13`. |
| D6 | Version `0.19` in all three places plus changelog | PASS | `web/package.json:4`, `web/package-lock.json:3` and `:9`, `web/src/lib/constants.ts:8`, `web/src/lib/changelog.ts:34-57` top entry with `isCurrent: true`, marker `13 Dec 2026, 9:54 PM`, and the `0.18` entry no longer current. Changelog wording is grandma level and names no textarea, clamp, TURN, STUN, ICE, NAT, WebRTC or relay. |

---

## 7. Findings

### P2-1: Two device functional regression is not attached

- **Severity:** P2 (evidence owed, not a code defect)
- **Files:** whole flow, `web/src/pages/ConnectedWorkspace.tsx`, `web/src/pages/MobileJoin.tsx`, `web/src/lib/p2p/fileStreamer.ts`
- **Reproduction:** none yet. No second physical device was available in this audit.
- **Requested fix:** run this script and attach the results.
  1. On the laptop, `cd web`, then `npm run build`, then `npm run preview`. The server binds every interface (`vite.config.ts:143,148`). Note the `Network:` URL.
  2. For camera work use `VITE_HTTPS=1 npm run dev` on the laptop, because a phone camera needs a secure context on a LAN origin.
  3. Device A opens the network URL on the hub. Device B opens `http://<laptop-ip>:4173/join?room=<CODE>` or scans the QR. Confirm the linked pill and no failure card.
  4. Send a 5 MB file. Compare the byte size on the card and on disk with the source file, and confirm the saved file keeps its type.
  5. Send a 20 line note with two leading spaces on every line, one tab line and two blank lines. Confirm six lines collapsed, `Show full note` reveals all 20 with the same indentation, and Copy pasted into a text editor matches the normalized source exactly.
  6. Send a note under 72 characters with one newline. Confirm two lines and no `Show full note`.
  7. Paste 65,537 bytes into the composer. Confirm `That note is a little big`, `Got It`, and the full text still in the field.
  8. Close device B. Confirm device A reads `Screen disconnected` with `Reconnect`.
  9. Open a third tab as guest with a valid but unreachable code. Confirm `That network is being shy`, not `Hmm, check that code` and not `Screen disconnected`.
  10. Enter a code with an excluded letter or wrong length. Confirm `Hmm, check that code` only for that case.
  11. Tap `Use same Wi-Fi instead`. Confirm the offline view and the scanner open. Open `Connection help`. Confirm exactly two lines and no relay promise.
  12. Repeat the offline two scan handshake and send one file and one formatted note over it.

### P2-2: Viewport, pointer and focus measurement is not attached

- **Severity:** P2 (evidence owed)
- **Files:** `web/src/components/room/TextComposer.tsx`, `web/src/components/room/TransferCard.tsx`, `web/src/components/room/ConnectionHelp.tsx`
- **Reproduction:** code inspection only. No 360, 768 or 1440 pixel capture was taken.
- **Requested fix:** capture the following in Chrome and in one WebKit or Gecko browser.
  1. At `360x640`, `768x1024` and `1440x900`, on the hub, the workspace and the mobile join page, record `document.documentElement.scrollWidth` and `window.innerWidth`. The first must not exceed the second.
  2. At 360, type a three line note. Confirm Send stays visible, the shell is `rounded-[24px]`, and the focus outline on the textarea is not clipped by the shell edge.
  3. With a real 20 line note, capture the six line window and the expanded card. Confirm the blank line is a real gap, tabs advance to two spaces, and a long unbroken URL wraps instead of adding a sideways scrollbar.
  4. Fine pointer: `Enter` sends, `Shift + Enter` adds a line, the field clears on success. Coarse pointer: `Enter` adds a line and Send sends. Use a real phone for the coarse case because DevTools pointer emulation does not reliably flip `(pointer: coarse)`.
  5. Emulate `prefers-reduced-motion: reduce`. Confirm squiggles are fully drawn immediately, the progress wave stops, and the help disclosure changes state instantly.

### P2-3: Installed PWA, camera denial and offline navigation are not attached

- **Severity:** P2 (evidence owed)
- **Files:** `web/vite.config.ts` (manifest), `web/src/sw.ts`, `web/src/components/qr/QrScannerModal.tsx`
- **Reproduction:** none yet. Requires an installed PWA and a camera capable device.
- **Requested fix:**
  1. Install the built PWA. Confirm it opens to the hub with the icon set and no install error.
  2. Load `/`, `/room/<CODE>`, `/join` and `/how-it-works` with the network offline. Confirm the service worker serves the app shell each time.
  3. Deny camera permission. Confirm `No camera? No problem!` plus the six letter field, and finish a join by typing a code.
  4. Allow camera permission. Confirm the scanner opens from the hub and from the failure card `Use same Wi-Fi instead`.
  5. Record the current Android share target behaviour only. Full share target acceptance belongs to step 19 (`0.22`).

### P3-1: A note sent from an unlinked workspace still blames a closed page

- **Severity:** P3 (pre-existing, not introduced by step 16, outside the step gate list)
- **Files:** `web/src/hooks/useGhostRoom.ts:1652-1655`, `web/src/pages/ConnectedWorkspace.tsx:212-217`
- **Reproduction:** open `/room/<CODE>` as host with no peer, type `hello` in the note field and press Enter. The toast reads `Screen disconnected` with `Your other screen closed the page. Tap below to reconnect!`, which is the same wrong blame this step removed from the connection error path.
- **Why it is not blocking:** the line is unchanged from `0.18`. The hub stages a pending drop before link (`HomeHub.tsx:76-86`), so the reachable path is the workspace only. The step brief scoped the copy change to `feedbackKeyForError`.
- **Requested fix:** in step 17 (`0.20`), either stage the note in the pending drop from the workspace, or announce a waiting key that names the missing link. Do not change the connection error mapping.

### P3-2: The QA task names the wrong action label in check B4

- **Severity:** P3 (documentation only)
- **Files:** `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-task.md:120`
- **Reproduction:** read B4 (`The primary action is Reconnect`) beside the brief section 4 (`Action: Try Again`) and `web/src/lib/copyDeck.ts:235` (`Try Again`).
- **Resolution applied:** the brief and the locked copy deck win. The shipped label is `Try Again`, and the handler is the reconnect path. No code change is requested.
- **Requested fix:** at the next doc touch, reword B4 to `Try Again` so the QA task and the deck agree.

---

## 8. Cross Network Relay

Cross network relay is deferred by owner decision, not missing work and not a failure of this step. `decisions.md` D-024 records the deferral for `0.19` to `0.22`, and `plans/deferred-cross-network-relay.md:5` states it plainly. This audit confirms that the deferred design did not leak in: no `/api/turn` or `web/api/turn.ts`, no `iceConfig.ts`, no `peer:path` member, no path chip, no `Direct link` or `Safe relay` string in any rendered surface, no new dependency, and no change to `types/protocol.ts`, `fileStreamer.ts`, `chunkReceiver.ts` or `sw.ts`. The pre-existing static `VITE_TURN_*` env hook in `peerjsEngine.ts` is unchanged and remains a manual test escape hatch, documented in `docs/06-protocol-and-tech-spec.md` section 2.

---

## 9. Scope Notes

- This report is the only file written by the audit. No application code, design file or configuration was modified.
- `docs/08-qa-checklist.md` Gate 6 also carries the public counter sentence for `file_teleported` and `note_teleported`. That work is scheduled in step 19 (`0.22`) and was not part of the step 16 gate list.
- Grep scope for the character checks was `web/src`, `docs/tasks/step-16-v019-text-fidelity-and-connection-copy`, and `plans/deferred-cross-network-relay.md`: 0 em dashes, 0 emojis in all three. `web/src` also has 0 en dashes.
- Test harness count is stable across two runs: 43 of 43, with 12 text cases.

---

## 10. Final Verdict

`PASS WITH MANUAL CHECKS`

0 P0 and 0 P1 are open, so the step may proceed to its next gate. Three P2 evidence bundles remain owed, each with a script in section 7: two device same Wi-Fi regression, viewport and pointer measurement, and installed PWA plus camera plus offline navigation. Two P3 items are recorded, one pre-existing copy path for step 17 and one wording fix in the QA task. No finding requires a change to the code shipped by this step.
