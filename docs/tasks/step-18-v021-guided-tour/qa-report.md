# Step 18 QA Report (Final pass): v0.21 Replayable Guided Tour

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-14

Read only audit. No application code was modified. No browser was opened, no server started, no screenshot taken: the owner halt remains in force. This pass is code inspection plus the four required commands, plus the measurements already collected before the halt.

## 1. Executive summary

| Severity | Open | Items |
| :--- | :--- | :--- |
| P0 | 0 | none |
| P1 | 0 | none |
| P2 | 0 | none open. `F-06` is fixed in code and its live re-measure is owed as a manual check, not an open defect |
| P3 | 8 | `F-03`, `F-04`, `F-05`, `F-07`, `F-08` (new, brief wording only), and accepted deviations `D-01`, `D-02`, `D-03` |

**Verdict: PASS WITH MANUAL CHECKS.** See section 9.

Version still `0.21`:

| Location | Value |
| :--- | :--- |
| `web/package.json` | `0.21` |
| `web/package-lock.json` | root `0.21`, `packages[""].version` `0.21` |
| `web/src/lib/constants.ts:8` | `APP_VERSION = '0.21'` |
| `web/src/lib/changelog.ts:35,38` | `version: '0.21'`, `isCurrent: true`, headline and items unchanged |

Automated gate, run from `web/` on 2026-12-14:

| Command | Exit | Detail |
| :--- | --- | --- |
| `npm test` | `0` | 43 tests, 43 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo, duration 1051.18ms |
| `npm run type-check` | `0` | `tsc --noEmit` for app, node and service worker configs, no output |
| `npm run lint` | `0` | `eslint .`, no output |
| `npm run build` | `0` | PWA v2.0.0 `injectManifest`, precache 18 entries (802.12 KiB), `dist/sw.js` and `dist/sw.mjs` written |

Precache entry count is unchanged at 18 and no asset was added. The 0.28 KiB size delta against the previous build is the extra scroll-restore code in the same chunk.

No new dependency and no unrelated change: the dependency maps compare equal to `HEAD` (`dependencies true`, `devDependencies true`), `web/package.json` differs only in the `version` line, `web/package-lock.json` differs only in the two version fields, and the `git status` file set is identical to the previous pass (53 entries). `web/src/types`, `web/src/sw.ts`, `web/src/lib/p2p`, `web/public`, `web/index.html` and `web/vite.config.ts` are untouched. The only application file changed in this fix round is `web/src/components/tour/GuidedTour.tsx`; `tourSteps.ts`, `tourStorage.ts`, `shareQuery.ts`, `copyDeck.ts` and the shell provider are unchanged.

## 2. Gate table

| Gate | Result | Note |
| :--- | :--- | :--- |
| 1. Brand tokens, Laroka, navigation split, squiggles | PASS | No styling, copy or squiggle change. Section 3.1 |
| 2. Copy compliance, zero em dash, zero emoji | PASS | Section 3.2 |
| 3. Wire protocol and 16KB chunking | PASS, 1 item MANUAL | Section 3.3 |
| 4. TTL, memory, persistence | PASS on code, 1 item MANUAL REQUIRED | The failing mechanism is removed by inspection, live re-measure owed. Section 6 |
| 5. PWA, share target, QR | PASS with P3 note | `F-04` |
| 6. Accessibility, viewports, build health | PASS | `F-01` closed on measured evidence, build health re-run exit 0. A11y re-run items MANUAL |

### 3.1 Gate 1

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Tour uses tokens only | PASS | No raw hex added. Known literal at `GuidedTour.tsx:55`, `F-03` |
| Step titles in Laroka | PASS, prior measurement | `type-h3` at `GuidedTour.tsx:740`, unchanged |
| Ring Lime, scrim Jet Ink | PASS, prior measurement | `GuidedTour.tsx:55,64,694`, unchanged in this round |
| Desktop bar above 768, mobile header and dock below 768 | PASS, prior measured | Fix pass numbers in section 4. Not re-measured, see section 8 |
| No squiggle in the tour | PASS | No squiggle or `pathLength` reference in the tour files |
| Squiggles draw only with dashoffset 1 to 0 | PASS, unchanged | `web/src/styles/tokens.css:106,115`, reduced motion override at `:128` |

### 3.2 Gate 2

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Zero em dashes and en dashes | PASS | Node scan over `GuidedTour.tsx`, `tourSteps.ts`, `tourStorage.ts`, `shareQuery.ts`, `DesktopTopPillBar.tsx`: 0, 0, 0, 0, 0 |
| Zero emojis | PASS | Same scan with emoji ranges: 0 across all five files |
| Copy deck matches docs 2.5 | PASS, unchanged | No copy file touched in this round. Prior pass: 15 of 15 keys byte identical |
| Counter reads `1 of 4` | PASS, prior measured | `GuidedTour.tsx:733-735`, unchanged |
| No raw error, no alert, no transport words | PASS | Zero `alert(` in `web/src`, no banned words in tour strings |

### 3.3 Gate 3

| Check | Result | Evidence |
| :--- | :--- | :--- |
| No wire protocol file changed | PASS | `git status` over `web/src/types`, `web/src/sw.ts`, `web/src/lib/p2p` empty |
| `CHUNK_SIZE_BYTES` still 16384 | PASS | `web/src/types/protocol.ts:6`, file untouched |
| Tour touches no room, channel or transfer | PASS | Component reads shell, peers, pending and route only. This fix adds scroll and body padding only |
| Opening the tour mid-transfer keeps the transfer intact | MANUAL REQUIRED | Section 7 item 1 |

### 3.4 Gate 4

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Only key `ghostdrop.tour.v1.completed` | PASS, prior measured | `tourStorage.ts:14`, unchanged |
| No user content in storage | PASS | `tourStorage.ts:38` writes `'1'` only |
| Storage failure does not break the tour | PASS, prior measured | Throwing storage stubs, close still clean, 0 errors. Code unchanged |
| Body overflow and touchAction restored | PASS on code | `GuidedTour.tsx:332-336`, cleanup restores all three properties |
| Scroll position restored | PASS on code, MANUAL REQUIRED live | `F-06` verification in section 6. The previous measured failure was produced by the guarded restore that no longer exists |
| Listeners and observers removed | PASS | `:508-513`, `:537-540`, `:567`, `:371-376` |
| Reload after close does not auto show | PASS, prior measured | Key `1`, no dialog on reload. Guard at `:550-555`, unchanged |

### 3.5 Gate 5

| Check | Result | Evidence |
| :--- | :--- | :--- |
| No auto open on `/?shared=1` or `/?shared=error` | PASS, prior measured | Guard `:552`, unchanged |
| No auto open on `/join` or `/room/*` | PASS, prior measured | Guard `:551`, unchanged |
| Scanner opens after close | PASS, prior measured | Unchanged |
| Feedback closed when the tour opens | PASS | `ShellProvider.tsx:133-138`, unchanged |
| Install nudge handling | P3 note | `F-04` |
| Service worker unchanged | PASS | Not in `git status` |

### 3.6 Gate 6

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Zero horizontal scroll at 320, 360, 1024, 1440 | PASS, measured in the fix pass | Numbers in section 4. Exact 768 not re-measured, section 7 item 6 |
| Focus trap, focus restore, Tab, Shift+Tab | PASS in run 1, re-run halted | Key handler `:602-651` untouched, focus effect `:385-398` untouched. MANUAL |
| Reduced motion | PASS in run 1, re-run halted | `:666-671` untouched. MANUAL |
| Escape and arrows | PASS, measured in the halted pass | Counters advanced and returned, Escape closed and wrote the key |
| Step counter visible text | PASS | `:733-735` |
| Focus ring on every control | PASS in run 1, re-run halted | `QUIET_CONTROL_CLASS` `:218`, `PRIMARY_CONTROL_CLASS` `:221`, untouched |
| `npm test`, `type-check`, `lint`, `build` exit 0 | PASS | Section 1 |
| No new dependency | PASS | Section 1 |

## 4. F-01 and F-02 status

### F-01 desktop top pill bar at 1024: CLOSED

Measured in the fix pass, exact CSS widths, bar rendered at the page top:

| CSS width | doc client | doc scroll | doc overflow | nav client | nav scroll | CTA right | nav right | Help |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1000 | 983 | 983 | 0 | 957 | 957 | 962 | 971 | 44x44 |
| 1024 | 1007 | 1007 | 0 | 958 | 958 | 971 | 984 | 44x44 |
| 1040 | 1023 | 1023 | 0 | 973 | 973 | 986 | 999 | 44x44 |
| 1080 | 1063 | 1063 | 0 | 1013 | 1013 | 1026 | 1039 | 44x44 |
| 1280 | 1263 | 1263 | 0 | 1070 | 1070 | 1155 | 1168 | 44x44 |
| 1440 | 1423 | 1423 | 0 | 1070 | 1070 | 1235 | 1248 | 44x44 |

Mobile split at exact 320, 340 and 360 CSS px: document overflow 0 at all three, desktop nav hidden, mobile header and dock visible, mobile help 40x40. Feedback word hidden at 1000 to 1080 (44px box) and visible from 1280 (128px box). Pre-fix comparison at 1024: document overflow 7, nav scroll 989 against client 958, CTA at 1014 against a nav right edge of 984.

Code confirms the cause is removed: the word is `hidden xl:inline` at `DesktopTopPillBar.tsx:147` and the gap and padding expansion moved to `xl` at `:138-139`.

### F-02 phone sheet over the highlight: CLOSED

Measured in the fix pass, `visible above sheet` is `min(ring.bottom, sheet.top) - ring.top`, overlap is the rectangle intersection area:

| Size | Step | Ring top | Ring height | Sheet top | Visible above sheet | Overlap |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 360x740 | 2 | 161 | 114 | 419 | 114 | 0 |
| 360x740 | 4 | 192 | 52 | 419 | 52 | 0 |
| 320x567 | 2 | 74 | 114 | 246 | 114 | 0 |
| 320x567 | 4 | 84 | 52 | 203 | 52 | 0 |

Step 1 stays visible above the sheet (408px at 360, 212px at 320). Step 3 has no ring because the TTL anchor is 0x0 while the send card is collapsed, and it renders the centred fallback with no crash. Temporary body padding tracked the sheet (321px, 344px, 365px depending on step and width) and restored to `""` on close in every run, with `overflow` and `touchAction` also `""`.

Code confirms: `mobileScrollDelta` at `GuidedTour.tsx:145-161`, phone branch at `:464-492`, reservation effect at `:436-447`.

## 5. F-06 code verification

The fix touches `web/src/components/tour/GuidedTour.tsx` only. The whole file (744 lines) was read and compared against the version audited in the previous pass.

| Requested check | Result | Evidence |
| :--- | :--- | :--- |
| 1. Restore is unconditional, not guarded by a scroll comparison | PASS | `:366-369`. The frame callback is `closeFrameRef.current = null` then `withoutSmoothScroll(() => window.scrollTo(0, preTourScrollRef.current))`. No comparison anywhere in the close path. The old `if (window.scrollY !== scrollY)` line is gone; the lock cleanup at `:332-336` now restores only `overflow`, `touchAction` and `paddingRight` |
| 2. Frame cancelled on reopen | PASS | Two independent cancellations: the effect body cancels and nulls the ref when `tourOpen` becomes true (`:356-361`), and the effect cleanup cancels and nulls it for any dependency change (`:371-376`). The callback also nulls the ref before scrolling, so a stale handle can never be cancelled twice or reused |
| 3. Padding cleanup and focus restore run before the restore | PASS in effect, with a wording correction | Their cleanups do run first, but not because of declaration order. `F-08`: the close-restore effect is declared at `:355`, the focus layout effect at `:385` and the padding layout effect at `:436`, so both are declared after it. The guarantee is React's phase order: layout effect cleanups run in the mutation phase, before any passive effect body, and the restore is scheduled in a passive effect and deferred one more frame by `requestAnimationFrame`. That ordering is real and sufficient, and the code comment at `:339-354` describes it correctly |
| 4. Desktop and phone share the same restore path | PASS | The close-restore effect has no `isDesktop` branch and no layout branch. The only phone-specific code is the padding reservation (`:437`), which the restore does not depend on. Cancellation and the `hasOpenedRef` guard are identical for both |
| 5. No other tour behaviour changed | PASS | Changed: the three new refs (`:244-248`), `hasOpenedRef` set on open (`:292`), removal of the scroll capture and conditional restore from the lock cleanup, the new close-restore effect, and comments. Unchanged and re-read line for line: focus capture and restore (`:385-398`), step ping (`:401-407`), motion and reduced motion (`:414-425`), padding reservation (`:436-447`), anchor follow and mobile delta (`:451-514`), dialog height (`:518-541`), auto show (`:548-568`), finish, skip, advance and goBack (`:570-596`), key handler (`:602-651`), portal and render (`:689-744` plus the tail), and the copy imports |

Additional properties confirmed by inspection:

1. The capture layout effect (`:289-293`) still runs before the anchor effect (`:451`), so the target is the position before the tour moved anything.
2. `hasOpenedRef` (`:245-246`, guard `:364`) keeps a plain mount, which never opened the tour, from scrolling an untouched page to zero.
3. The `requestAnimationFrame` is created inside a passive effect, so it fires only after the browser has laid out the page with the padding and focus changes applied.
4. `window.scrollTo(0, target)` is the two-argument form and runs inside `withoutSmoothScroll` (`:169-178`), so the restore never animates.
5. A captured target beyond the new document height is clamped by the browser, which is the safe outcome.
6. No `any`, no new dependency, no protocol or service worker touch, zero em dashes and zero emojis in the file.

Residual risk, noted but not a finding, folded into the manual script: the restore is one animation frame later, so a tab backgrounded in that same frame defers the restore until it is foregrounded. There is no measured evidence of harm, and the case is in section 7 item 5.

**F-06 status: code fixed. Live re-measure `MANUAL REQUIRED` because the owner halt forbids a browser run. No P2 is open.**

## 6. Prior findings carried forward

| ID | Status |
| :--- | :--- |
| F-01 | CLOSED on measured evidence (section 4) |
| F-02 | CLOSED on measured evidence (section 4) |
| F-06 | Code fixed, live re-measure owed (section 5) |
| F-03 | Open P3. Scrim literal `rgba(13, 15, 18, 0.55)` at `:55`, exact token match, no visual drift |
| F-04 | Open P3. Install nudge not closed by `openTour`, its own backdrop blocks replay in practice |
| F-05 | Open P3. Three of four tour bodies are two short sentences while `ui-polish-task.md:72` says one. Locked strings, all under 16 words |
| F-07 | Open P3, observation only. Below the 320 minimum there is a 303px layout floor: 3px overflow at 300, 15px at 288, 23px at 280, clean at 310 and above |
| F-08 | New P3, docs only. The fix description says the padding and focus effects are declared before the close-restore effect. They are declared after it and the ordering works through the layout and passive phases. No code change requested |
| D-01 | Accepted P3. No `useGuidedTour.ts` hook |
| D-02 | Accepted P3. `tour_started` sends `{ source }` only |
| D-03 | Accepted P3. No close `X`, `Skip tour` always visible |

None of the P3 items is blocking.

## 7. Manual checks still owed

Code-verified items above are NOT repeated here. Everything in this list needs a browser or a real device.

1. Two device transfer and peer guard. Device A 1440 laptop, device B 360 phone on the same Wi-Fi. Clear `ghostdrop.tour.v1.completed` on both. Open `/` on A, join on B with the six letter code. Confirm: no tour on B, no tour on A after linking and returning to `/`, a 25MB file keeps streaming while the tour is opened mid transfer (no pause, no duplicate card, byte identical result), and the pending card, QR pulse and auto send still behave after the tour is dismissed.
2. iOS Safari safe area and scroll restore. Real iPhone, installed PWA. Confirm the sheet clears the home indicator with a real `env(safe-area-inset-bottom)`, then close the tour and confirm the page returns to the pre-tour position. Emulation always reported a 0 inset, so this path has never been exercised.
3. Screen reader order. VoiceOver or NVDA. Open the tour, press `ArrowRight` three times. Confirm the dialog name, step title and body, then `Back`, `Skip tour` and `Next` once per step, dots silent, counter read as text.
4. Install nudge visual. Complete one transfer on a paired device, wait 2400ms, then try the header help button and confirm the nudge backdrop blocks it and a backdrop tap dismisses the nudge.
5. `F-06` live re-measure, the item the halt blocked. At 360x740 and 320x567, clear `localStorage` key `ghostdrop.tour.v1.completed`, reload, wait one second, then for each of step 1, step 2 and step 4 press `Escape` and read `window.scrollY`. Expect 0 in every case. Control case: scroll to 300 first, open from the help button, close at step 2, expect 300. Also confirm `body.style.paddingBottom`, `overflow` and `touchAction` are all empty after close, and add one background-tab case: close the tour, immediately switch tabs for two seconds, return, and confirm the page is at the pre-tour position with no visible jump.
6. Re-run of the checks halted in the previous pass, code unchanged since run 1: `Tab` and `Shift + Tab` cycling, focus restore to the opener for `Escape`, `Skip tour` and `Done`, reduced motion snapping, two-tone ring colour on all four anchors, backdrop tap and dimmed page inertness, desktop 1440 placement, exact 768 CSS width, desktop 1024 scroll restore, and the auto show suppression matrix on `/?shared=1`, `/join`, `/room/*`, `/whats-new` and a staged pending drop.
7. Housekeeping: the browser tab opened before the halt (id `956566391`) is still open in Brave and could not be closed by tool after the relay restart. Close it by hand.

## 8. Checks not performed and why

No browser, server, screenshot, CDP, viewport or interaction check was run in this pass, per the owner halt. Therefore: exact 768 CSS width, desktop 1440 placement, focus trap, reduced motion, ring colour, pointer rules, the `F-06` live measurement and the iOS inset path are all `MANUAL REQUIRED`. The 1024, 1040, 1080, 1280, 1440, 320, 340 and 360 numbers in section 4 were collected in the earlier fix pass before the halt and are quoted as such.

## 9. Verdict

**PASS WITH MANUAL CHECKS.**

No P0, P1 or P2 is open from code inspection or from previously measured evidence.

1. `F-01` closed on measured evidence across 1000 to 1440 CSS px, zero document horizontal scroll everywhere, CTA inside the pill, help 44x44.
2. `F-02` closed on measured evidence at 360x740 and 320x567, 114px of the step 2 ring and 52px of the step 4 ring above the sheet, zero overlap, padding and scroll styles restored.
3. `F-06` fixed in code: the restore is unconditional, deferred one frame after the layout cleanups, cancelled on reopen, gated by `hasOpenedRef`, and shared by desktop and phone. Its live re-measure is the one manual item the halt blocked and is item 5 in section 7.
4. Build health: all four commands exit `0`, 43 of 43 tests pass, version `0.21`, no new dependency, no protocol, service worker or TURN change.
5. Seven P3 items remain, all recorded and non-blocking.

The step may be marked complete for QA once the section 7 manual items are signed off, with the `F-06` re-measure treated as the highest priority of the set.
