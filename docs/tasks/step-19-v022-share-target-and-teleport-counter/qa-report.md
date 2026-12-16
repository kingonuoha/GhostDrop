# Step 19: QA Report - v0.22 Share Target End To End and Per Item Teleport Counter

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-15 · `ASUS-LAPTOP-DNLA241D` - final QA pass - 2026-12-15

## 1. Executive Summary

| Item | Value |
| :--- | :--- |
| Version audited | `0.22` |
| Auditor | `@ghostdrop-qa` (read only) |
| Pass | Final. Re-run after the F-01 to F-05 fix batch. |
| Scope | Share target return, share intake on every route, share payload text, per item teleport counter |
| Browser testing | **HALTED by owner request.** Code inspection plus the four commands only. No browser was opened, no server was started, no screenshot was taken, no device was touched. |

### 1.1 Finding Counts

| Severity | Open | Note |
| :--- | ---: | :--- |
| P0 (blocks ship, data loss, privacy breach, crash) | **0** | - |
| P1 (blocks acceptance, broken flow) | **0** | - |
| P2 (contract deviation, no dead end) | **0** | F-01 and F-02 both closed in this pass |
| P3 (polish, drift, housekeeping) | **1** | F-06 only, a device watch item |
| **Total open code findings** | **1** | Plus one non code housekeeping item, H-01 |

All five findings from the previous audit are closed with code evidence in section 3.

### 1.2 Build Results (all run from `web/`)

| Command | Exit | Evidence |
| :--- | ---: | :--- |
| `npm test` | **0** | `tests 65`, `pass 65`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 3737.6433` |
| `npm run type-check` | **0** | `tsc --noEmit -p tsconfig.app.json && -p tsconfig.node.json && -p tsconfig.sw.json`, no diagnostics |
| `npm run lint` | **0** | `eslint .`, no diagnostics |
| `npm run build` | **0** | `built in 4.95s`, `dist/sw.js` generated, `precache 18 entries (805.27 KiB)`, `dist/sw.mjs 19.30 kB` |

Test suite composition, unchanged at 65:

| Suite | Cases |
| :--- | ---: |
| `web/test/acousticModem.test.ts` | 15 |
| `web/test/compactSdp.test.ts` | 16 |
| `web/test/shareHandoff.test.ts` | 10 |
| `web/test/shareReturn.test.ts` | 12 |
| `web/test/text.test.ts` | 12 |
| **Total** | **65** |

The main app chunk grew from `286.85 kB` to `287.33 kB` gzip `81.33 kB`, which is consistent with the small `onAction` wiring on three pages and no new module.

One non-fatal build note, unchanged and not from this step's code: `WARN inlineDynamicImports option is deprecated, please use codeSplitting: false instead`. It comes from the PWA plugin's internal `injectManifest` service worker build, not from `web/vite.config.ts`. Build still exits 0. Not a finding.

### 1.3 Version And Dependency State

| Check | Result | Evidence |
| :--- | :--- | :--- |
| `web/package.json` version | `0.22` | line 4 |
| `web/package-lock.json` version | `0.22` | lines 3 and 9 |
| `web/src/lib/constants.ts` `APP_VERSION` | `'0.22'` | line 8 |
| Changelog top entry | `0.22`, `isCurrent: true` | `web/src/lib/changelog.ts` |
| No new dependency | PASS | `git diff HEAD -- web/package.json` contains only the version line, `0.18` to `0.22`. No dependency block change. |

---

## 2. Gate Table (Gates 1 to 6)

| Gate | Name | State | Basis |
| :--- | :--- | :--- | :--- |
| 1 | Brand tokens, Laroka, navigation split, squiggles | **PASS (CODE)** | Tokens only, `font-display` on `type-h1`/`type-h3`/`type-numeral`, `hidden md:block` vs `md:hidden` nav split, draw only squiggle, reduced motion parks at offset 0. Pixel rendering not observed. |
| 2 | Playful copy, zero em dash, zero emoji | **PASS** | Zero em dash and zero emoji everywhere checked. `ERR_SHARE_MISSED` now present in both `copyDeck.ts` and `docs/02` with matching strings and `Pick a file`. Gate wording corrected for the approved OS feature phrase. |
| 3 | Wire protocol and 16KB chunk streaming | **PASS (CODE)** | `CHUNK_SIZE_BYTES = 16384` untouched, frame cap enforced at both ends, share path reuses `sendFiles` and `sendText`. Live byte fidelity is manual. |
| 4 | TTL, memory and share privacy | **PASS (CODE)** | Claim and delete share one readwrite transaction, pending store is memory only with zero storage references, no share content in `localStorage`/`sessionStorage`, no payload to PostHog. TTL presets untouched. |
| 5 | PWA, share target and QR | **MANUAL REQUIRED** | `share_target` manifest entry valid, SW serves app shell offline, QR opens from the pending card. The installed WebAPK share sheet itself cannot be exercised. |
| 6 | Accessibility, responsive viewports, build health | **PASS (CODE) / MANUAL viewports** | Four commands exit 0, badge aria equals visible text, native buttons with no focus trap, no new dependency, version `0.22` in all three places. `360`/`768`/`1024`/`1440` overflow is manual. |

### Gate 1 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| `ShareHintCard` and the room pending card use tokens only | PASS | `ShareHintCard.tsx:45,57,58,65,66` use `bg-brand-stone`, `border-brand-line`, `bg-brand-lime`, `text-brand-ink`, `text-brand-ink-muted`. Raw hex grep across `ShareHintCard.tsx`, `ShareIntakeHost.tsx`, `TeleportCounterBadge.tsx` returns zero. |
| `Laroka` on headings, room codes, toast titles | PASS | `type-h1` (`index.css:118-124`) and `type-h3` (`index.css:159-165`) both resolve `var(--font-display)`. Badge numerals use `type-numeral`. |
| Desktop `>= 768px` top pill bar, mobile status header and dock | PASS | `DesktopTopPillBar.tsx:61` `hidden ... md:block`; `MobileStatusHeader.tsx:36` `md:hidden`; `MobileBottomDock.tsx:93` `md:hidden`. All three mounted from `AppShell.tsx:60,61,72`. |
| No new squiggle animation, existing squiggles draw only | PASS | `ShareHintCard.tsx:49-54` reuses `SquiggleCardBg` with no new variant. Draw rule is `stroke-dasharray: 1` plus `stroke-dashoffset: 1 -> 0` (`index.css:229-233`, `450-457`). No fly or bounce rule exists. |
| Reduced motion stops continuous motion | PASS | `index.css:526-560` forces `animation-duration: 1ms` and explicitly sets `.squiggle-path-draw`, `.squiggle-path-partial`, `.squiggle-path-static` to `animation: none` with `stroke-dashoffset: 0 !important`. |

### Gate 2 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| Zero em dash in `web/src`, the Step 19 folder, `docs/02` | PASS | Unicode `\x{2014}` grep over all three targets: no matches. Also zero in `api/`, `web/api/`, `decisions.md`, `docs/06`. |
| Zero emoji in the changed files | PASS | Emoji block grep over `web/src`, the Step 19 folder, and `docs/02`: no matches. |
| `SUCCESS_SHARE_SENT`, `SUCCESS_SHARE_CAUGHT`, `ERR_SHARE_MISSED`, `SHARE_HINT_*` in `copyDeck.ts` and docs | **PASS** | `copyDeck.ts:25-27,193-218,572-579`. `docs/02` lines 206-210 for the hint and counter strings, 234-235 for the two success rows, and now **line 256 for `ERR_SHARE_MISSED`**. Previously failing row now closed. |
| Badge says `files and notes teleported safely`, a note counts beside a file | PASS | `copyDeck.ts:579` `TELEPORT_COUNTER_LABEL = 'files and notes teleported safely'`; `TeleportCounterBadge.tsx:93-97` renders `Over` + `N+` + that label. Note event wired at `useGhostRoom.ts:1688-1693`. |
| No visible implementation jargon, approved footnote may name the OS feature | **PASS** | `qa-task.md` Gate 2 row now reads: `No visible service worker, IndexedDB, PostHog, HogQL, WebRTC, TURN, or P2P. The approved footnote may name the operating system feature share targets in plain English.` Grep over `copyDeck.ts` confirms the forbidden terms appear only in a code comment at lines 566 and 568. |
| No raw error, no `alert()` | PASS | `grep -rn "window.alert\|[^.]alert(" web/src` returns zero. |

### Gate 3 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| `CHUNK_SIZE_BYTES` still `16384` | PASS | `web/src/types/protocol.ts:6`, untouched by this step. |
| Shared 5MB photo arrives with exact byte size and MIME | MANUAL REQUIRED | `sharePayloadToFiles` (`shareHandoff.ts:395-400`) rebuilds `File` with the stored `type` and `lastModified`, then hands it to the existing `sendFiles`. Live byte equality needs two devices. |
| Shared 20 line note keeps formatting | MANUAL REQUIRED | `sharePayloadText` preserves inner new lines (`shareHandoff.ts:415-425`); the send path calls the existing `normalizeTextPayload`. Live rendering needs a device. |
| A share with three files sends all three | PASS (CODE) | `ShareIntakeHost.tsx:78` maps every payload file; `sendFiles(files)` iterates all of them (`useGhostRoom.ts:1735`). |
| No binary frame larger than `16,384` | PASS | Sender slices at the cap (`fileStreamer.ts:199`) and re-checks the buffer (`:206`). Receiver rejects an oversized frame (`chunkReceiver.ts:188,322`). Protocol validator enforces `value.byteLength <= CHUNK_SIZE_BYTES` (`protocol.ts:263`). |
| Share path uses existing `sendFiles` and `sendText` | PASS | `ShareIntakeHost.tsx:92,107` call `room.sendFiles` and `room.sendText` from the room context. No new sender module exists and `web/src/lib/p2p/*` is untouched. |

### Gate 4 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| Handoff record deleted after claim, second claim returns null | PASS | `shareHandoff.ts:224-240`: one `readwrite` transaction, `get` then unconditional `store.delete(LATEST_KEY)` even for an expired or malformed record. A second claim finds `undefined` and resolves `null`. |
| Reload before claim does not resend an old record | PASS (CODE) | The flag is stripped synchronously before the first await (`ShareIntakeHost.tsx:65`, before `takeSharePayload()` at `:72`), so a reloaded page has no `shared` flag and never claims. The boot sweep (`AppShell.tsx:39-41`) deletes only expired or malformed records. |
| Reload after claim does not resend | PASS | The record is gone in the same transaction as the read. |
| Pending store uses memory only | PASS | `grep -n "localStorage\|sessionStorage\|indexedDB" web/src/lib/pendingDrop.ts` returns zero matches. Module scoped `let pending` plus a listener set. |
| Share payload not in `localStorage` or `sessionStorage` | PASS | Every storage use in `web/src` is enumerated: install nudge key, launch gate key, analytics anonymous id and session id, changelog seen version, tour storage. None holds share content, note text, file name, or a room code. |
| Share payload not sent to PostHog | PASS | `analytics.ts:371-392` sends only `count`, `total_bytes`, `size_bucket_mb`, `ttl`. `sanitizeProperties` (`:161-196`) drops the forbidden key set and any string matching the room code regex. |
| No file name, note text, title, URL, or room code in the analytics payload | PASS (CODE) | Same evidence. `trackNoteTeleported` is called at `useGhostRoom.ts:1688-1693` with `count: 1` and `textByteLength(value)`, so the text itself never enters the call. Live request body inspection is MANUAL (check D). |
| TTL countdowns still work on a shared item after it lands | PASS (CODE) | Staged share files drain through `usePendingDropFlush` into the same `sendFiles` path as a picked file, so `store.addFile` receives the live preset `ttlMs`. `TTL_PRESET_ORDER` at `constants.ts:36` is unchanged. Live countdown is MANUAL. |

### Gate 5 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| `manifest.webmanifest` `share_target` and valid icons | PASS | `web/vite.config.ts:118-133`: `action: '/share-target'`, `method: 'POST'`, `enctype: 'multipart/form-data'`, `params.title/text/url`, `params.files` with `name: 'files'` and `accept: ['image/*','video/*','application/pdf','text/*','*/*']`. No bare `*`, no trailing slash, no dotless extension. |
| Installed PWA appears in the Android share sheet | MANUAL REQUIRED | Needs a real Android WebAPK. Browser halted by owner. |
| Share while app closed opens the pending flow | MANUAL REQUIRED | Check table B row 1. |
| Share while host room open returns to host room | MANUAL REQUIRED | Check table B row 3. |
| Share while guest join page open returns to join page | MANUAL REQUIRED | Check table B row 4. |
| Share while linked sends immediately | MANUAL REQUIRED | Check table B row 5. |
| Share over 100MB shows the friendly error | PASS (CODE) / MANUAL confirmation | `sw.ts:80-83` compares the declared length against `SHARE_HANDOFF_MAX_BYTES` (100 MiB) and returns the `error` flag; `saveSharePayload` double checks the summed file size (`shareHandoff.ts:161`). Shipped title is `That share slipped away` with the new `Pick a file` action. |
| QR scanner opens from the pending card | PASS (CODE) | `ConnectedWorkspace.tsx:166`, `MobileJoin.tsx:264`, `HomeHub.tsx:170` all pass `onConnect={() => openScanner('join')}`. |
| Hint card states Android, ChromeOS, Edge support and says iPhone and Firefox do not | PASS | `copyDeck.ts:577-578`. No iOS promise anywhere. |
| Service worker still serves app shell offline | PASS | `sw.ts:104-120` `serveAppShell` reads `caches.match('/index.html', { ignoreSearch: true })` then falls back to network then to a 503 body. `sw.ts:133-135` routes only `GET` + `navigate`. |

### Gate 6 Detail

| Row | State | Evidence |
| :--- | :--- | :--- |
| Pending card on a room route keyboard reachable, no focus trap | PASS (CODE) | `PendingDropCard` is composed of native `button` elements with no `inert`, no focus guard, no `aria-modal`. `ConnectionBridge` QR toggle is a real button with `aria-expanded` and `aria-controls` (`ConnectionBridge.tsx:188-194`). |
| `ShareHintCard` readable at 360px and 1440px | MANUAL REQUIRED | `ShareHintCard.tsx:56` uses `flex items-start gap-3.5` with `min-w-0` on the text column, `p-5 md:p-6`. Pixel proof needs a viewport. |
| Badge aria label says files and notes and matches visible | PASS | `TeleportCounterBadge.tsx:79` aria `Over {count} files and notes teleported safely with zero accounts or tracking`; visible at `:93-97` `Over {count}+ files and notes teleported safely`. Both say files and notes. |
| No horizontal overflow at 360/768/1024/1440 | MANUAL REQUIRED | Browser halted. |
| `npm test`, `npm run type-check`, `npm run lint`, `npm run build` exit 0 | PASS | See 1.2. |
| No new dependency | PASS | See 1.3. |
| Version `0.22` in `package.json`, `package-lock.json`, `constants.ts` | PASS | See 1.3. |

---

## 3. Closure Evidence For F-01 To F-05

### F-01 (was P2): `ERR_SHARE_MISSED` missing from the copy deck source of truth - **CLOSED**

| Check | Evidence |
| :--- | :--- |
| Row exists in `docs/02` | `docs/02-brand-persona-and-copy.md:256` |
| Row content | `` \| `ERR_SHARE_MISSED` \| `RefreshCw` \| `That share slipped away` \| `Pick the file again, or drop it right here. Nothing was kept.` \| `Pick a file` \| `` |
| Row exists in `copyDeck.ts` | `web/src/lib/copyDeck.ts:212-220` |
| Shipped shape | `tone: 'error'`, `title: 'That share slipped away'`, `body: 'Pick the file again, or drop it right here. Nothing was kept.'`, `actionLabel: 'Pick a file'` |
| Icon agreement | `FeedbackNotice.tsx:44` maps `ERR_SHARE_MISSED: RefreshCw`, matching the deck row exactly |
| String parity | Title, body, action label, and icon are identical between the deck row and the shipped case. No drift. |
| Prior reproduction now passing | `grep -n "ERR_SHARE_MISSED" docs/02-brand-persona-and-copy.md` returns line 256 instead of zero matches. |

### F-02 (was P2): Share error toast had no `Pick a file` recovery action - **CLOSED**

| Check | Evidence |
| :--- | :--- |
| `RoomToast` accepts an action | `RoomToast.tsx:4-9` `onAction?: () => void`; passed through at `:22-27` |
| Fallback preserved for every other key | `FeedbackNotice.tsx:101` `onAction={onAction ?? onDismiss}`, so an absent action still dismisses exactly as before |
| `HomeHub` gate | `HomeHub.tsx:331-341`, `onAction={feedback?.key === 'ERR_SHARE_MISSED' ? () => { pendingFileInputRef.current?.click() } : undefined}` |
| `ConnectedWorkspace` gate | `ConnectedWorkspace.tsx:303-313`, `onAction={feedback?.key === 'ERR_SHARE_MISSED' ? () => { fileInputRef.current?.click() } : undefined}` |
| `MobileJoin` gate | `MobileJoin.tsx:374-384`, `onAction={toast?.key === 'ERR_SHARE_MISSED' ? () => { fileRef.current?.click() } : undefined}` |
| Action only for the one key | All three use a strict equality test against the literal `'ERR_SHARE_MISSED'` with `undefined` on the other branch. No other key receives a callback. |
| Correct input per page | `HomeHub` uses the root level `pendingFileInputRef` declared at `:52` and mounted at `:316-324`. `ConnectedWorkspace` uses `fileInputRef` passed to `DropZone` at `:255-260`. `MobileJoin` uses `fileRef` passed to `DropZone` at `:293-299`. Each is a real, mounted file input on that page. |
| No second toast | `grep -rn "<RoomToast" web/src` returns exactly three mounts, one per page: `ConnectedWorkspace.tsx:303`, `HomeHub.tsx:331`, `MobileJoin.tsx:374`. `HomeHub` has no `shareNotice`, no `useShareIntake`, and no second toast component. |
| Brief rule satisfied | Step 19 brief section 3.3 rules 3 and 7 required a `Pick a file` action that opens the page's file picker. Implemented on all three routes. |

### F-03 (was P3): `SUCCESS_SHARE_CAUGHT` icon differed between code and docs - **CLOSED**

| Check | Evidence |
| :--- | :--- |
| Caught share uses `Inbox` | `FeedbackNotice.tsx:42` `SUCCESS_SHARE_CAUGHT: Inbox` |
| Deck agrees | `docs/02-brand-persona-and-copy.md:234` names `Inbox` |
| `Inbox` is imported | `FeedbackNotice.tsx:11` |
| `SUCCESS_SHARED` still uses `Share2` | `FeedbackNotice.tsx:37` `SUCCESS_SHARED: Share2`, and `Share2` is still imported at `:17`. The fix did not overreach into the neighbouring row. |

### F-04 (was P3): `docs/design.md` carried the legacy `Beam Now` share row - **CLOSED**

| Check | Evidence |
| :--- | :--- |
| No `Beam Now` in `docs/design.md` | `grep -n "Beam Now" docs/design.md` returns zero |
| Row now matches the deck | `docs/design.md:176` reads `PWA Share Target Received`, icon `Inbox`, title `"Caught it from your share sheet!"`, body `"It will send as soon as your other screen joins."`, action `[Got It]` |
| Deck parity | Matches `docs/02` line 234 exactly, including the `Inbox` icon and the `Got It` action |

Residual `Beam Now` mentions in the repository are confined to historical records and must not be changed: `docs/tasks/step-07-pwa-and-share-target/qa-report.md:79,80`, `docs/tasks/step-07-pwa-and-share-target/web-task.md:29,43,45,54,55`, and the Step 19 `brief.md:120,475,511` and `web-task.md:302`. Those are audit history and step narration describing what happened, not live specification. Not a finding.

### F-05 (was P3): Gate 2 banned the phrase the approved copy deck mandates - **CLOSED**

| Check | Evidence |
| :--- | :--- |
| Gate row reworded | `qa-task.md` Gate 2 now reads: `No visible service worker, IndexedDB, PostHog, HogQL, WebRTC, TURN, or P2P. The approved footnote may name the operating system feature share targets in plain English.` |
| Approved footnote untouched | `copyDeck.ts:578` still ships `Works on Android, ChromeOS, and Edge. iPhone and Firefox do not offer share targets.`, matching `docs/02:209` |
| Forbidden terms absent from visible copy | Grep over `copyDeck.ts` finds the forbidden vocabulary only in the code comment at lines 566 and 568, never in a returned string |
| Contradiction resolved | The gate and the approved deck now agree, so a future agent cannot "fix" working copy into a violation |

---

## 4. Remaining Open Items

### F-06 (P3, unchanged): Share handoff is a single slot, so a rapid second share can overwrite the first

- **File:** `web/src/lib/shareHandoff.ts:34` `const LATEST_KEY = 'latest'`, used at `saveSharePayload:165` and `takeSharePayload:228`.
- **Reproduction:** Post share A, then post share B before A is claimed. `put` replaces the `latest` record, so A is lost.
- **Impact:** Narrow. Each share POST navigates the window, so the app reloads and claims A before B can land. Left as-is by design, stated at `shareHandoff.ts:33` as "the newest share always wins".
- **Status:** Accepted for `0.22`. Watch on device through check table B row 11. If a real device loses a rapid second share, promote to P2 and move to a keyed store. No code change requested now.

### H-01 (Housekeeping, not a code defect): Two PostHog probe events inflate the public badge by 2

- **Project:** production PostHog.
- **Events:** `step19-probe-note` (`probe: step19`) and `step19-probe-note-b` (`probe: step19b`), both `count: 1`, `total_bytes: 12`, `size_bucket_mb: <1MB`, `ttl: 50m`.
- **Reproduction:** Run the check C query. The real pre-probe total was 186 over 105 rows. The current total is 188.
- **Impact:** The public badge reads 2 higher than real usage. No privacy implication and no query defect. The sum is provably correct because the stored count distribution (80 x 1, 8 x 3, 4 x 5, 4 x 4, 4 x 2, 2 x 7, 2 x 9, 1 x 6) sums to exactly 186, and the old `count()` returned 105.
- **Requested action:** Delete both events in the PostHog UI. Do not change any code.
- **Context for whoever re-runs check C:** PostHog ingestion lag for these probes was about 100 seconds, and identical HogQL text can answer from a short result cache, so a repeat read needed fresh query text to see the new row.

### Untouched Areas Confirmed

| Area | State | Evidence |
| :--- | :--- | :--- |
| `ShareIntakeHost` claim behaviour | Untouched | `ShareIntakeHost.tsx:65` still strips before the await; `:72` `takeSharePayload`; `:68,74,82,127,140` announce `ERR_SHARE_MISSED`; `:121` `SUCCESS_SHARE_SENT`; `:131` `SUCCESS_SHARE_CAUGHT`; module scoped `claimOnce` at `:135-148`. |
| Stats query | Untouched | `sum(ifNull(toFloat(properties.count), 1))` present at `api/stats.ts:43` and `web/api/stats.ts:43`. `diff api/stats.ts web/api/stats.ts` is byte identical. Response shape `{ totalTeleports, activeRooms }` unchanged, no key exposed. |
| Pending store | Untouched | `grep` for `localStorage`, `sessionStorage`, `indexedDB` in `pendingDrop.ts` returns zero. |
| TTL presets | Untouched | `constants.ts:36` `TTL_PRESET_ORDER = ['BURN_ON_COPY', '15m', '50m', 'TAB_CLOSE']`. |
| Wire protocol | Untouched | `protocol.ts:6` `CHUNK_SIZE_BYTES = 16384`. |
| TURN / ICE | Absent | `api/` contains only `stats.ts`; `web/api/` contains only `og.ts` and `stats.ts`. No `turn.ts`, no `iceConfig.ts`. Grep for `api/turn`, `iceConfig`, `iceTransportPolicy`, `peer:path` across `web/src`, `api`, `web/api` returns zero. |
| Step 18 tour | Intact | `<GuidedTour />` at `AppShell.tsx:90`, `openTour` from `ShellProvider.tsx:60,133`, `web/src/components/tour/` present. |
| Step 17 pending card | Intact, not duplicated | One `<PendingDropCard>` per page: `ConnectedWorkspace.tsx:163`, `HomeHub.tsx:167`, `MobileJoin.tsx:261`. |

---

## 5. Manual Checks Still Owed

Everything below is **MANUAL REQUIRED**. Browser testing is halted by owner request, so none of it was performed.

### 5.1 Check Table B: Share Scenarios on a Real Android PWA

Device fields to record when run: model, Android version, Chrome version, install state. A WebAPK is required. A browser tab or a home screen shortcut is `BLOCKED`, not a pass.

Script for the whole table:

1. Uninstall any previous GhostDrop install. Open the site in Chrome on Android. Install through the in-app install card.
2. Confirm `chrome://webapks` lists a WebAPK, not a shortcut.
3. Force one service worker update by reloading twice. Background the app.
4. Perform the share named in the row from Google Photos or Files.
5. Record the final `location.href` and whether the pending card, QR ring, toast, or immediate send appeared.

| # | Scenario | Expected | State |
| ---: | :--- | :--- | :--- |
| 1 | App closed, share one photo | Opens `/` with pending card and QR | MANUAL REQUIRED |
| 2 | App closed, share three photos | Pending card lists three files | MANUAL REQUIRED |
| 3 | Host room open (`/room/CODE?host=1`), share one photo | Returns to host room, pending card, QR open | MANUAL REQUIRED |
| 4 | Guest join page open (`/join?room=CODE`), share one photo | Returns to join page, pending card | MANUAL REQUIRED |
| 5 | Linked room, share one photo | Sends immediately, success toast, no pending card | MANUAL REQUIRED |
| 6 | Share a link from Chrome | Note contains the URL | MANUAL REQUIRED |
| 7 | Share a title only payload | Note contains the title | MANUAL REQUIRED |
| 8 | Share a 101MB file | Friendly `That share slipped away` toast with a `Pick a file` action, no crash | MANUAL REQUIRED |
| 9 | Share then reload before linking | Pending is gone, no send | MANUAL REQUIRED |
| 10 | Share then reload after linking | No duplicate send | MANUAL REQUIRED |
| 11 | Share twice in a row | Both shares handled, no stale overwrite | MANUAL REQUIRED |

Row 11 doubles as the F-06 watch item. Row 8 should confirm the new `Pick a file` action actually opens the platform file chooser on each of the three routes.

Two notes for the same pass:

- Row 8 previously read `share slipped away` in the task shorthand. The shipped title is `That share slipped away`.
- A device that has never unlocked the launch gate renders `ComingSoon` above the room provider (`App.tsx:135-137`), so a share on a completely fresh profile would park in IndexedDB unclaimed until unlock. Pre-existing D-015 behaviour, only reachable pre-launch. Installing implies a prior visit. Note it only if row 1 is run on a freshly wiped browser profile.

### 5.2 Other Outstanding Manual Rows

| Item | Check | State |
| :--- | :--- | :--- |
| A | One live `Location` header captured from the running service worker on a room route | MANUAL REQUIRED |
| C row 5 | Three files plus one note add 4 after the cache window | MANUAL REQUIRED |
| D rows 1-2 | Live network body inspection for `posthog` or `/capture` after a file send and a note send | MANUAL REQUIRED |
| Gate 6 | No horizontal overflow at `360`, `768`, `1024`, `1440` | MANUAL REQUIRED |
| Gate 6 | `ShareHintCard` readable at `360px` and `1440px` | MANUAL REQUIRED |
| Gate 5 | QR scanner opens from the pending card on a real device, and the playful `No camera? No problem!` fallback appears when camera permission is denied | MANUAL REQUIRED |
| Clipboard | Copy, copy image, and blocked copy notices on a real device | MANUAL REQUIRED |
| Camera | Scanner open, permission deny, and the six letter code fallback | MANUAL REQUIRED |
| Two-device | File send, note send, and TTL countdown observed on both screens after a share lands | MANUAL REQUIRED |
| Live stats | `/api/stats` re-read after the 10 minute cache window and compared to the PostHog query | MANUAL REQUIRED |

Code-derived expectations for these are recorded in section 2. The code paths are verified. The transport and the rendering are not.

---

## 6. Deferred Scope Note

**Cross network relay remains deferred and no TURN work was started.** `plans/deferred-cross-network-relay.md` states `DEFERRED by owner on 2026-12-13. Do not build in 0.19 to 0.22.` `decisions.md` D-024 carries the same status. This pass confirmed there is no `api/turn.ts`, no `web/api/turn.ts`, no `web/src/lib/p2p/iceConfig.ts`, no `peer:path`, no path chip, and no `iceTransportPolicy` change. Same Wi-Fi and hotspot pairing stay on the direct path, and this audit added nothing to it.

---

## 7. Final Verdict

**`PASS WITH MANUAL CHECKS`**

Rationale:

- **Zero P0, zero P1, zero P2 findings open.** F-01 and F-02, the two P2 items from the previous audit, are both closed with code evidence in section 3. F-03, F-04, and F-05 are closed as well.
- All four commands exit 0. 65 tests pass, including the 12 `shareReturn.ts` cases and the 10 `shareHandoff.test.ts` cases. Version `0.22` is consistent in `package.json`, `package-lock.json`, `constants.ts`, and the top changelog entry. No new dependency.
- The three core Step 19 behaviours are intact and unchanged: the claim is mounted on every route through `ShareIntakeHost` inside `AppShell.tsx:51`, the `shared` flag is stripped before the first await at `ShareIntakeHost.tsx:65`, and the toast goes only through `room.announceFeedback` with exactly one `<RoomToast>` per page. The F-02 fix added an action to that existing toast and did not add a second one.
- Only F-06 (P3) remains open, which is an accepted single-slot design property with a device watch row, not a defect requiring a fix.
- The verdict is **not** a plain `PASS` because browser testing was halted by owner request. Every Android share sheet, clipboard, camera, two-device, live stats, and viewport row is `MANUAL REQUIRED`, and the QA task itself states that a missing Android device is a blocker for the share target portion. Section 5 is the exact remaining list.
- H-01 is a PostHog housekeeping task, not a code finding, and does not affect the verdict.
