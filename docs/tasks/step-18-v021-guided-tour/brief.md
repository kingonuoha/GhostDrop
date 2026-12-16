# Step 18: v0.21 Replayable Guided Tour

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - web component, provider wiring, nav entry points, anchors, version 0.21 and changelog landed - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - qa F-01 nav overflow fixed - 2026-12-14 · `ASUS-LAPTOP-DNLA241D` - qa F-02 mobile sheet covering the highlight fixed - 2026-12-14 · `ASUS-LAPTOP-DNLA241D` - qa F-06 close scroll restore fixed - 2026-12-14

## 1. Goal

Give a first time visitor a short, calm walkthrough that answers "what do I do now" without adding marketing noise. The tour must be replayable from a place a person can actually find, on both desktop and mobile.

Version `0.20` to `0.21`. Zero new dependencies.

Read `plans/ux-connection-recovery-master-plan.md` sections 4, 6 and 8 first.

---

## 2. Tour Shape

Four steps, no more. Each step points at a real element on the hub, with a centered fallback when the anchor is missing.

| Step | Anchor | Title | Body |
| :--- | :--- | :--- | :--- |
| 1 | `[data-tour="pairing"]` | `Start with this code` | `Open GhostDrop on your other screen and scan it. Or type the six letters.` |
| 2 | `[data-tour="send"]` | `Pick what to send` | `Choose a photo or file, or paste a note. It lands on your other screen.` |
| 3 | `[data-tour="ttl"]` | `Watch it clean up` | `Pick a timer. The default 50 minutes keeps your screens tidy.` |
| 4 | `[data-tour="offline-link"]` | `No internet? Link directly` | `On the same Wi-Fi or hotspot, GhostDrop can link with no internet at all.` |

Step 4 is a rescue path, not a primary action. It is last on purpose, so a new user first learns the normal path.

If an anchor is absent, the step renders as a centered dialog with the same words. The tour never blocks on a missing element.

---

## 3. Behavior

### 3.1 Auto show

The tour auto opens once on the hub when all of these are true:

1. The launch gate is unlocked. The tour lives inside `ShellChrome`, so this is already true.
2. The current path is `/`.
3. The URL has no `shared` query parameter.
4. No peer is linked.
5. No pending drop exists.
6. `localStorage.getItem('ghostdrop.tour.v1.completed')` is null.
7. The user has not opened the tour already in this page life.

Auto open waits `700` ms after mount, so the hub paints first. It never auto opens on `/join`, `/room/*`, `/how-it-works`, or `/whats-new`.

### 3.2 Completion

- `Done` and `Skip tour` write `ghostdrop.tour.v1.completed = '1'`.
- `Escape` also writes the key. A dismissed tour must not nag on the next visit.
- Closing by any route restores focus to the element that opened the tour, or to `document.body` if none.
- Replay ignores the key and opens immediately.

### 3.3 Replay entry points

1. Desktop top pill bar: a `CircleHelp` icon button with `aria-label="Show me around"` before `Feedback`.
2. Mobile status header: a `CircleHelp` icon button beside the existing feedback button. Minimum 40px.
3. How It Works: a `Show me around` pill next to `Try it now`.

All three call `openTour()` from `ShellProvider`.

If the replay starts on a route other than `/`, the tour still opens. Steps without an anchor render centered. Do not force a navigation to the hub.

### 3.4 Analytics

- `tour_started` with `{ source: 'auto' | 'replay', entry: 'desktop' | 'mobile' | 'how_it_works' }`
- `tour_step_viewed` with `{ step: 1 | 2 | 3 | 4 }`
- `tour_completed` with `{ steps_viewed: number }`
- `tour_skipped` with `{ step: number }`

No room code, no device name, no free text.

---

## 4. Interaction

### 4.1 Keyboard

- `Escape` closes.
- `ArrowRight` goes next.
- `ArrowLeft` goes back.
- `Tab` and `Shift + Tab` cycle only inside the dialog.
- The first focus target is the primary `Next` button, not the close icon.
- Focus is trapped and restored.

### 4.2 Pointer

- The dimmed backdrop does not close the tour on click, because a mis-tap on a phone would lose the explanation.
- A visible `Skip tour` action is always present.
- `Next` becomes `Done` on step 4.
- `Back` is disabled on step 1.
- The step counter reads `1 of 4`.

### 4.3 Scroll and resize

- Before measuring an anchor, call `scrollIntoView({ block: 'center', behavior: 'auto' })`.
- Lock body scroll while the tour is open and restore the previous `overflow` value on close.
- Recompute the highlight on `resize` and `scroll`.
- Use `ResizeObserver` on the anchor when available.
- The highlight is a fixed position rectangle with `border-radius: 24px`, a 2px Lime border, and a single large `box-shadow` scrim. It is not a clip path, so it works on any element.
- If the anchor is taller than the viewport, clamp the highlight to the viewport and keep the dialog at the bottom.

---

## 5. Visual

1. Scrim: Jet Ink at about 55 percent opacity.
2. Highlight: 2px Acid Lime border, 24px radius, 4px padding, pointer events none.
3. Tooltip: Warm Stone card, 24px radius, `shadow-lift`, max width `380px`, padding 20px.
4. Title: `type-h3` in `Laroka`.
5. Body: `text-sm font-semibold text-brand-ink-muted`, max width `38ch`.
6. Step dots: 8px circles. Active is Cobalt, inactive is `brand-line`.
7. Buttons: `Back` quiet text, `Next` Cobalt fill, `Skip tour` quiet text.
8. Mobile: the tooltip becomes a bottom sheet with `bottom: calc(1rem + env(safe-area-inset-bottom))`, full width minus 16px margins, and the primary button full width.
9. Reduced motion: no transitions on the highlight or tooltip. They snap into place.
10. No emojis. Use `Sparkles`, `QrCode`, `Send`, `Clock`, `Wifi`, `ArrowRight`, `X`.

---

## 6. Anchors

Add these attributes in the same step, even though step 17 created two of them:

| Attribute | File |
| :--- | :--- |
| `data-tour="pairing"` | `web/src/pages/HomeHub.tsx` on the `RoomCodeCard` wrapper |
| `data-tour="send"` | `web/src/pages/HomeHub.tsx` on the send card wrapper |
| `data-tour="ttl"` | `web/src/pages/HomeHub.tsx` on the TTL picker wrapper |
| `data-tour="offline-link"` | `web/src/components/room/RoomCodeCard.tsx` on the quiet offline link button |

Anchors are inert attributes. They add no layout, no color, and no behavior outside the tour.

---

## 7. Files

New:

- `web/src/components/tour/GuidedTour.tsx`
- `web/src/components/tour/tourSteps.ts`
- `web/src/hooks/useGuidedTour.ts`

Changed:

- `web/src/components/shell/ShellProvider.tsx` for `tourOpen`, `openTour`, `closeTour`
- `web/src/components/shell/AppShell.tsx` to render `<GuidedTour />`
- `web/src/components/nav/DesktopTopPillBar.tsx`
- `web/src/components/nav/MobileStatusHeader.tsx`
- `web/src/pages/HowItWorks.tsx`
- `web/src/pages/HomeHub.tsx`
- `web/src/components/room/RoomCodeCard.tsx`
- `web/src/lib/copyDeck.ts`
- `web/src/lib/constants.ts`
- `web/src/lib/changelog.ts`
- `docs/02-brand-persona-and-copy.md`

No new dependency.

---

## 8. Version And Changelog

- `web/package.json` version `0.21`.
- `web/package-lock.json` root version `0.21`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.21'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Headline: `A quick tour, and a way to take it again.`
- Items:
  - `A short walkthrough` / `GhostDrop now shows you the three things that matter on your first visit.`
  - `Replay it anytime` / `Tap the question mark in the header or the button on How It Works.`
  - `Never in your way` / `Skip it once and it stays out of the way until you ask for it.`
- No jargon.
- After QA PASS, the orchestrator updates the baseline version in `AGENTS.md` section 5 and the step status in `docs/07-build-order.md`. The specialist does not edit `AGENTS.md`.

---

## 9. Ownership And Order

1. `@ghostdrop-ui-polish`: tour copy constants, docs section, tooltip and spotlight visual review.
2. `@ghostdrop-web`: hook, component, anchors, provider wiring, nav and How It Works entry points, version and changelog.
3. `@ghostdrop-qa`: auto show, replay, keyboard, reduced motion, persistence, build.

The tour must be reviewed by `@ghostdrop-ui-polish` at 360px and 1440px before QA signs the step.

---

## 10. Acceptance

- [ ] The tour auto opens once on a clean first visit to `/` and never again without a replay.
- [ ] It does not auto open on `/join`, `/room/*`, `/how-it-works`, or a `?shared=1` boot.
- [ ] It does not auto open when a peer is already linked or a drop is waiting.
- [ ] Four steps, each with a real anchor when available and a centered fallback when not.
- [ ] `Escape`, `ArrowLeft`, `ArrowRight`, `Tab`, and `Shift + Tab` all behave.
- [ ] Focus is trapped, then restored.
- [ ] Body scroll is locked and restored.
- [ ] Replay works from desktop, mobile, and How It Works.
- [ ] The highlight repositions on scroll and resize.
- [ ] Reduced motion removes all transitions.
- [ ] No em dashes, no emojis, no raw strings.
- [ ] Version `0.21` and changelog updated.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.

---

## 11. Risks

1. **Tour fatigue.** Auto showing on every new browser is the point, but it must be skippable and must never return without an explicit replay. Use one key, no version churn.
2. **Anchor drift.** The send card collapses on mobile. Anchor the wrapper, not an inner control that might not render.
3. **Scroll locking on iOS.** Restoring `document.body.style.overflow` is not always enough when the page is already scrolled. Store `scrollY`, set `position: fixed` on the body if needed, and restore on close. Test on a real iOS device if available.
4. **Z-index conflicts.** The tour must sit above the nav, the toast, and the install nudge. Use a dedicated top layer value and verify the scanner and feedback modal are not open at the same time. If they are, close them before opening the tour.
5. **Accessibility.** A dimmed backdrop that does not close is acceptable only if `Skip tour` is always visible. It is.

---

## 12. Completion Notes

### 12.1 `@ghostdrop-ui-polish` sections 1 and 2 (copy deck and docs rows)

Scope run: section 1 (copy deck keys) and section 2 (docs update) of `ui-polish-task.md`. Sections 3 to 6 (spotlight, tooltip and bottom sheet, replay buttons, motion and accessibility review) are NOT run yet, because `@ghostdrop-web` has not landed `GuidedTour.tsx`, `tourSteps.ts`, the provider wiring, the nav buttons, or the How It Works pill.

Files changed:

1. `web/src/lib/copyDeck.ts` - one new block appended after `DROPZONE_OVER_LABEL`, with a header comment naming `docs/02-brand-persona-and-copy.md` section 2.5 and D-027. Exports added, exact strings:
   - `TOUR_STEP_PAIRING_TITLE = 'Start with this code'`
   - `TOUR_STEP_PAIRING_BODY = 'Open GhostDrop on your other screen and scan it. Or type the six letters.'`
   - `TOUR_STEP_SEND_TITLE = 'Pick what to send'`
   - `TOUR_STEP_SEND_BODY = 'Choose a photo or file, or paste a note. It lands on your other screen.'`
   - `TOUR_STEP_TTL_TITLE = 'Watch it clean up'`
   - `TOUR_STEP_TTL_BODY = 'Pick a timer. The default 50 minutes keeps your screens tidy.'`
   - `TOUR_STEP_OFFLINE_TITLE = 'No internet? Link directly'`
   - `TOUR_STEP_OFFLINE_BODY = 'On the same Wi-Fi or hotspot, GhostDrop can link with no internet at all.'`
   - `TOUR_NEXT_CTA = 'Next'`
   - `TOUR_BACK_CTA = 'Back'`
   - `TOUR_DONE_CTA = 'Done'`
   - `TOUR_SKIP_CTA = 'Skip tour'`
   - `TOUR_HELP_LABEL = 'Show me around'`
   - `TOUR_DIALOG_LABEL = 'GhostDrop quick tour'`
   - `TOUR_STEP_COUNTER = '{current} of {total}'`
   - `tourStepCounter(current: number, total: number): string` replaces both placeholders with `String(...)`, so `1 of 4` and `4 of 4` build without a raw template.
2. `docs/02-brand-persona-and-copy.md` - section 2.5 already existed and carried 14 of the 15 rows byte for byte, so only two edits were made:
   - Added the missing `TOUR_STEP_COUNTER` row (`{current} of {total}`) after `TOUR_DIALOG_LABEL`, so every copy deck key in 2.5 has a docs row like the 2.4 template rows.
   - Aligned the tour rules: rule 3 now states the counter never reads `Step 1` and renders through `tourStepCounter`, rule 4 states the spotlight is a 2px Acid Lime ring on a Jet Ink scrim that snaps without a pulse, rule 5 states `Next` becomes `Done` on the last step and `Skip tour` is never behind a menu, and the mobile and desktop tooltip rule moved to 6. Zero rows were duplicated.

Verification:

- All 15 key values compared programmatically between `copyDeck.ts` and the docs 2.5 table: 15 of 15 match byte for byte, 0 mismatches.
- Banned word scan on the new strings (`pairing`, `peer`, `session`, `relay`, `protocol`, `device id`): zero hits. `link`, `Wi-Fi` and `hotspot` are used as the task allows.
- Zero em dashes, zero en dashes, zero emojis in the new block and in the docs rows.
- Word counts: every title is 4 words. Bodies are 14, 15, 11 and 14 words, all under 16. The pairing body is written as two short sentences because that is the locked task string, not a rewrite.
- `1 of 4` and `4 of 4` both build correctly through `tourStepCounter`.
- From `web/`: `npm run type-check` exit `0`, `npm run lint` exit `0`.

Still open for `@ghostdrop-ui-polish` after `@ghostdrop-web` lands the component:

1. Section 3 spotlight review at 360px, 768px, 1024px and 1440px.
2. Section 4 tooltip and bottom sheet review at 320px and 360px, plus focus ring and contrast.
3. Section 5 replay button review in the desktop top bar, the mobile status header at 360px, and How It Works.
4. Section 6 motion and accessibility check, including reduced motion snapping, dialog label, and icon `aria-hidden`.

### 12.2 `@ghostdrop-web` full web task

Scope run: all of `web-task.md`, sections 1 to 7. Sections 3 to 6 of `ui-polish-task.md` (visual review of the spotlight, tooltip, replay controls, motion and accessibility) are still open, and are now unblocked because the component exists.

Files created:

1. `web/src/components/tour/tourSteps.ts` - four `TOUR_STEPS` entries (`pairing`, `send`, `ttl`, `offline`) with the `[data-tour="..."]` anchors and the copy deck constants, plus `TourStep` and `TourStepId`. Icons are `QrCode`, `Send`, `Clock`, `Wifi`.
2. `web/src/components/tour/GuidedTour.tsx` - the portal tour. One large `box-shadow` scrim on the Acid Lime ring, Warm Stone tooltip at 380px on desktop, bottom sheet with `env(safe-area-inset-bottom)` on mobile, anchor measurement with `scrollIntoView` plus `resize`, capture phase `scroll` and `ResizeObserver`, whitespace preserving focus trap, focus restore, `Escape`, `ArrowLeft`, `ArrowRight`, `Tab` wrap, body scroll lock and restore, reduced motion read once, and the four analytics events.
3. `web/src/lib/tourStorage.ts` - `TOUR_COMPLETED_KEY = 'ghostdrop.tour.v1.completed'`, `hasCompletedTour`, `markTourCompleted`, `resetTourCompletion`. Every access is wrapped: blocked storage reads as "not completed" and the write becomes a no-op.
4. `web/src/lib/shareQuery.ts` - `readSharedFlag`, `stripSharedQuery`, `wasShareClaimBoot`. The boot flag is captured once at module load. Written against `globalThis` with narrow local types so the service worker build (WebWorker lib, no `window`) still compiles.

Files changed:

1. `web/src/components/shell/ShellProvider.tsx` - `TourSource` type, `tourOpen`, `tourSource`, `openTour(source?)`, `closeTour`. `openTour` also closes the scanner and the feedback modal, writes no storage, and is safe from any route. All new values are in the `useMemo` value and dependency list.
2. `web/src/components/shell/AppShell.tsx` - renders `<GuidedTour />` inside `ShellChrome`, after the camera modal.
3. `web/src/components/nav/DesktopTopPillBar.tsx` - `CircleHelp` button with `aria-label="Show me around"` before `Feedback`, and the below `lg` compression described in deviation 7.
4. `web/src/components/nav/MobileStatusHeader.tsx` - the same 40px `CircleHelp` button beside feedback, and the presence pill reduced to `max-w-[44vw]`.
5. `web/src/pages/HowItWorks.tsx` - `Show me around` `NestedPillButton` (cobalt on lime) next to `Try it now`, stacked full width at 360, side by side at `sm`.
6. `web/src/components/room/RoomCodeCard.tsx` - `data-tour="offline-link"` on the quiet offline link in the online view.
7. `web/src/hooks/useShareIntake.ts` - imports `readSharedFlag` and `stripSharedQuery` from `lib/shareQuery.ts`; the private copy is gone and the claim order (read, then strip, then await) is unchanged.
8. `web/src/lib/shareHandoff.ts` - the private `bootedWithShareClaim` copy and its module constant were removed in favour of `wasShareClaimBoot()`, so exactly one boot flag capture exists in the tree. No behaviour change; both the app and the service worker configs compile it.
9. `web/src/lib/constants.ts` - `APP_VERSION = '0.21'`.
10. `web/src/lib/changelog.ts` - new top entry `0.21`, `13 Dec 2026, 11:20 PM`, headline `A quick tour, and a way to take it again.`, the three brief section 8 items, `isCurrent: true`. `0.20` lost `isCurrent`.
11. `web/package.json` and `web/package-lock.json` - version `0.21` (both root fields). No dependency was added, removed or retargeted.

Not changed on purpose:

- `web/src/pages/HomeHub.tsx` - step 17 already landed `data-tour="pairing"`, `data-tour="send"` and `data-tour="ttl"` at lines 187, 209 and 287. Verified by measuring the ring against each anchor in a real browser; re-adding them would have been a no-op edit.

Deviations, all deliberate:

1. `web/src/hooks/useGuidedTour.ts` from this brief's section 7 was not created. `web-task.md` section 4 puts the state, the four effects and the handlers in `GuidedTour.tsx`, so a separate hook would be an empty wrapper. Nothing else imports a hook by that name.
2. `tour_started` sends `{ source: tourSource }` (`auto`, `desktop`, `mobile`, `how_it_works`, `unknown`) as `web-task.md` 4.3 and 4.9 specify, not the brief 3.4 shape `{ source: 'auto' | 'replay', entry }`. If QA wants the brief shape it is a one line change in `GuidedTour.tsx`.
3. Autofocus moved from the `requestAnimationFrame` in web-task 4.6 to a `useLayoutEffect`. A `rAF` callback is dropped in a background or throttled tab, and the `Escape` and arrow handlers live on the dialog, so a lost focus would leave no keyboard exit. Capture, focus and restore all happen in that layout effect.
4. The scrim is one large `box-shadow` on the ring (brief 4.3) rather than a full screen tint div (web-task 4.1 snippet), so the card inside the ring keeps full colour per ui-polish 3. The tint div is still rendered for the centred fallback, and a transparent layer above it absorbs pointer input, so a backdrop tap still does nothing.
5. No close `X` icon. Web-task 4.1 lists icon, counter, title, body, dots and buttons, and `Skip tour` is always visible; an icon that closed the tour would have carried the same accessible name as the visible skip button.
6. The mobile presence pill is `max-w-[44vw]` (task 5.2 allows this and asks for it to be recorded) and both mobile icon buttons are 40px minimum.
7. The desktop bar at 768 CSS px was already at its limit. `Feedback` is now icon only below `lg` with its label returning at `lg`, and the nav gap and padding tighten below `lg` (`gap-2 px-3`, `lg:gap-3 lg:px-4`). Measured at 771 CSS px: `nav.scrollWidth === nav.clientWidth === 704`, no control clipped. The two link labels still wrap to two lines between 768 and about 840, which is pre-existing compression that ui-polish may want to revisit.

Verification from `web/`:

- `npm test` exit `0`, 43 tests, 43 pass, 0 fail.
- `npm run type-check` exit `0`.
- `npm run lint` exit `0`.
- `npm run build` exit `0`, precache 18 entries, `dist/sw.js` written.

Browser checks run against `npm run dev` in a real browser at 360, 771 and 1440 CSS px:

1. Clean `localStorage`: `/` auto opens after about 700ms. At 360 the sheet sits at the bottom with safe area padding and a full width primary; at 1440 the tooltip is 380px wide and placed against the anchor.
2. `ArrowRight` through all four steps: ring moves from the pairing wrapper (441x768 at 1440) to the send wrapper, to the TTL row (119px) and to the offline link (52px), counter goes `1 of 4` to `4 of 4`, and `Next` becomes `Done` on step 4.
3. `Escape` closes, writes `ghostdrop.tour.v1.completed = '1'`, restores focus to the `Show me around` button and clears `body.style.overflow` and `touchAction`.
4. Reload after completion: no auto open.
5. Replay from the desktop header opens step 1. Replay from How It Works opens step 1 with every step centred (`inset: 0`, `margin: auto`) and the tint scrim present, as designed for a route with no anchors.
6. `Tab` from `Next` wraps to `Skip tour`, `Shift + Tab` wraps back to `Next`, `Back` is disabled on step 1.
7. `/?shared=1` boot: no auto open, and the flag is still stripped back to `/`.
8. `/join?room=GHST48` and `/whats-new`: no auto open.
9. Re-opening the tour while it is already open no longer leaks the scroll lock (`overflow` returns to an empty value after the close), after the effect dependency fix recorded above.
10. No horizontal document overflow at 360 or 771.
11. Zero em dash, en dash, emoji, and zero `any` in every new and edited file.

Hard scope guard: no TURN, no `/api/turn`, no `iceConfig.ts`, no `peer:path`, no path chip, no public STUN or ICE change, no new dependency, and `src/types/protocol.ts` untouched. No file with TURN or ICE in its name was added; the only new files are the four above.

Still needed from a human or the next agent:

1. Reduced motion in a real browser with `prefers-reduced-motion: reduce`. The path is a single `matchMedia` read that adds no transition classes, but it was not exercised.
2. The offline card already switched to its rescue view before step 4 runs. The anchor only exists in the online view, so that step centres; worth one look to confirm it reads well.
3. Two device suppression: a linked peer, and a staged pending drop, both skipping the auto open. The guards are in the effect and re-checked at fire time, but only the single device path was exercised.
4. iOS scroll restore after the lock (brief risk 3) on a real device.
5. ui-polish sections 3 to 6. In particular the 2px Acid Lime ring is invisible against the Acid Lime pairing card at 360 and 1440, which needs their decision.

### 12.3 `@ghostdrop-ui-polish` sections 3 to 6 (spotlight, tooltip, replay controls, motion and accessibility)

Scope run: sections 3 to 6 of `ui-polish-task.md`, now that `GuidedTour.tsx`, `tourSteps.ts` and the replay entry points exist. Reviewed and measured in a real Brave window at exact CSS widths 1440x900, 768x900, 360x740 and 320x567 through the browse tool, with `npm run dev`.

Files changed:

1. `web/src/components/tour/GuidedTour.tsx` - nine fixes:
   - **Two tone ring.** The 2px Acid Lime border stays, and a 2px Jet Ink inset shadow sits inside it. Lime alone merged into the Acid Lime pairing card; the ink inner edge now reads on the lime card (14.6:1), on Warm Stone (15.7:1) and on the Cobalt send card (Lime against Cobalt 4.95:1). The scrim is still Jet Ink at 55 percent in the same outer shadow, and no squiggle was added.
   - **Desktop placement.** When an anchor is taller than the viewport, neither below nor above fits, and the old code pinned the tooltip to the bottom, over the pairing card and its QR. It now tries the anchor's right side, then the left, and only pins to the bottom when no side room exists. Verified `coversAnchor: false` on all four steps at 1440.
   - **Anchor scrolling is instant.** Global `html { scroll-behavior: smooth }` wins over `behavior: 'auto'`, so the page glided ~95px while the ring stood still. `withoutSmoothScroll` suspends it for `scrollIntoView` and for the close restore. The ring and card now land in the same frame.
   - **Scroll restore now uses the pre-tour position.** The lock effect is passive and ran after the anchor had already scrolled, so closing restored the centred position. A layout effect declared above the anchor effect captures `window.scrollY` first. Opening at the top, closing now returns to `0` and focus returns to `Show me around`.
   - **Scrollbar gutter reserved.** Hiding the scrollbar re-centred every card by ~8px after the ring had measured. `padding-right` equal to the scrollbar width keeps the page still on open and close.
   - **Motion.** The old 150ms `top,left,width,height` glide on both surfaces is gone: the ring always snaps and the tooltip fades in over 120ms. Under `prefers-reduced-motion: reduce` no transition classes are added at all. Verified computed transition `0.001s` (browser reduced-motion default) with the ring and tooltip fully visible.
   - **Dialog height guard.** `max-h-[calc(100dvh-2rem)]`, `overflow-y-auto` and `overscroll-contain`, so a short landscape phone cannot clip the primary control off screen.
   - **Focus trap hole closed.** When focus sat on the dialog section (`tabIndex={-1}`) or outside it, forward `Tab` could leave the tour. Both directions now wrap to the last or first focusable.
   - Comments updated, including the ring and open lifecycle notes.
2. `web/src/components/nav/DesktopTopPillBar.tsx` - the 768px finding the web agent flagged. Measured at 768: icons had shrunk to 31px and the `Enter a Code` label wrapped onto three lines, making the bar 98px tall. The bar now uses 12px gutters below `lg`, a 1rem wordmark that returns to 1.35rem at `lg`, 0.8rem link labels that return to 14px at `lg`, `shrink-0` on both icon buttons and the CTA, and `whitespace-nowrap` on the CTA. Measured at 768: nav 66px tall, 44x44 help and feedback, links on one line, `scrollWidth === clientWidth`, no document overflow. At `lg` every original size returns.
3. `web/src/components/nav/MobileStatusHeader.tsx` - `min-w-0` on the right group so the presence pill can give way instead of pushing the row. At 360 the row shows the logo, both 40px icon buttons and a readable `Ready` pill (51px, not clipped). At 320 the pill falls back to a dot, the only element that gives way, and the row still does not overflow.
4. `docs/02-brand-persona-and-copy.md` - section 2.5 rule 4 now describes the two tone ring, so the docs match the implementation.
5. `docs/tasks/step-18-v021-guided-tour/brief.md` - this note and the device stamp entry.

Verified in the browser:

1. All four steps at 1440: ring top and left deltas `0` from anchor minus 4px, counter `1 of 4` to `4 of 4`, `Back` disabled only on step 1, primary `Next` to `Done`, no tooltip over the ring, tooltip 380px wide, dialog `aria-labelledby="tour-title"`, `aria-modal="true"`.
2. Step 1 after the placement fix: tooltip sits beside the 433x760 pairing card over the Cobalt card, and the QR is fully visible. Step 3 tooltip sits above the 111px timer row. Step 4 sits above the 44px quiet offline link.
3. Mobile 360x740: sheet 328px wide, 16px bottom gap, no horizontal overflow, `Skip tour` in view, primary full width, title one line, body two lines.
4. Mobile 320x567: sheet 288px wide, 16px bottom gap, Back and Skip on one row, Next full width on its own row below, no internal scroll needed, no horizontal overflow, top edge of the highlighted card visible above the sheet.
5. 768 top bar as above; help sits before feedback; both 44px; Feedback label hidden below `lg` as documented.
6. How It Works at 360: `Show me around` and `Try it now` full width, stacked, 8px gap, equal widths, no overflow. Both pills 52px tall.
7. Reduced motion path exercised, `Escape`, `Tab` and `Shift + Tab`: `Next` wraps to `Skip tour` and back, focus stays inside, Escape closes, writes the key, restores the opener and clears overflow, touch action and padding.
8. Layer order read from computed styles: tour `90` above scanner `80`, install nudge and feedback `60`, toast and dock `50`, desktop bar `40`, mobile header `30`. `openTour` closes the scanner and feedback in the provider.

Checks a real device must still confirm:

1. iOS safe area insets and the `position: fixed` scroll lock fallback from brief risk 3. The 16px bottom gap is CSS `env(safe-area-inset-bottom)` plus 1rem, and emulation reports a 0 inset.
2. Real phone touch targets and the 320px presence pill fallback by hand.
3. Screen reader order and announcement: the dialog is labelled by the step title and described by the body, the dots are `aria-hidden`, and the counter is text, but only a real screen reader can confirm the reading order.
4. The offline view of the pairing card has no `[data-tour="offline-link"]` anchor, so step 4 centres when the card already switched to its rescue view. The fallback was seen working; the wording was not re-reviewed on a phone.
5. Pre-existing, out of scope: both sticky nav wrappers scroll away with the page because their containing block is only as tall as the bar. This is not caused by the tour and was not changed. The tour itself is unaffected while open.

No TURN, ICE, protocol, tour storage, auto show condition or dependency was touched. Zero em dashes, zero emojis in every changed file. From `web/`: `npm run type-check`, `npm run lint` and `npm run build` all exit `0`.

### 12.4 QA finding F-01 (`lg` nav overflow)

Cause: the Feedback word returned at `lg` (128px button) beside the new 44px help button. At 1024 the row needed 989px inside 958px, the `Enter a Code` right edge reached x1014 against a nav right edge of x983, and the document scrolled 7px sideways. Measured before the fix: 1024 `navScroll 989`, `navClient 958`, `docScrollWidth 1014`, `clientWidth 1007`. At 1040 the nav overflow was 16px. At 1080 it was zero.

Files changed:

1. `web/src/components/nav/DesktopTopPillBar.tsx`:
   - The Feedback word is now `hidden xl:inline`, and the button's width, gap and padding expansion moved from `lg` to `xl`, so the icon-only button stays a 44x44 circle between 1024 and 1279. The word returns at 1280 and above.
   - `lg` spacing tightened: nav `gap-2 px-3` (was `gap-3 px-4`), nav links `px-2.5` (was `px-3`), timer pill `px-2.5` (was `px-3`), CTA `px-3` (was `px-4`).
   - `shrink-0` added to the timer pill; help, feedback and the CTA already carried it. The CTA keeps `whitespace-nowrap`.
   - Comment updated to say the word returns at `xl`.
   - Nothing removed: help button, timer pill and primary CTA all remain.
2. `docs/tasks/step-18-v021-guided-tour/brief.md` - this note and the device stamp entry.

Measured after the fix, in a real Brave window at exact CSS widths (browse tool, `npm run dev`):

| CSS width | doc client | doc scroll | nav client | nav scroll | CTA right | nav outer right | Help |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1000 | 983 | 983 | 957 | 957 | 962 | 971 | 44x44 |
| 1024 | 1007 | 1007 | 958 | 958 | 971 | 984 | 44x44 |
| 1040 | 1023 | 1023 | 973 | 973 | 986 | 999 | 44x44 |
| 1080 | 1063 | 1063 | 1013 | 1013 | 1026 | 1039 | 44x44 |
| 1280 | 1263 | 1263 | 1070 | 1070 | 1155 | 1168 | 44x44 |
| 1440 | 1423 | 1423 | 1070 | 1070 | 1235 | 1248 | 44x44 |

At every width: `documentElement.scrollWidth === clientWidth`, `nav.scrollWidth <= nav.clientWidth`, the CTA right edge is inside the nav's inner padding edge, help is 44x44 and visible, and the nav stays 66px tall. The Feedback word is hidden from 1024 to 1080 and visible at 1280 and 1440, where the 1070px capped bar still fits with no overflow. Screenshots at 1024 and 1440 confirmed the visual result.

From `web/`: `npm run type-check` exit `0`, `npm run lint` exit `0`, `npm run build` exit `0`. No tour logic, ShellProvider, protocol or dependency change. Zero em dashes, zero emojis.

### 12.5 QA finding F-02 (mobile sheet covering the highlight)

Cause confirmed: the anchor effect scrolled with `scrollIntoView({ block: 'center' })`, which centres in the full viewport, and the hub anchors sit near the document end, so the scroll clamped at maximum and left the ring under the 305px sheet.

File changed: `web/src/components/tour/GuidedTour.tsx` only. Nothing else was touched: no storage, no auto-show condition, no analytics event, no copy, no protocol, no dependency.

What changed:

1. `mobileScrollDelta(anchorTop, anchorHeight, sheetTop)` - new pure helper. A short anchor is centred in the strip between the 16px top margin and the sheet top. An anchor taller than that strip (the Lime pairing card on a phone) has its head aligned to the strip top instead, so the code and heading stay visible and centring cannot push them under the sheet. It returns a scroll delta, so a second run measures zero and settles.
2. Phone scroll path - while `max-width: 767px` and the sheet height is known, the effect reads the live anchor box and the sheet's measured top (which already includes the safe area inset and the sheet's own bottom offset) and scrolls by that delta inside `withoutSmoothScroll`. Desktop, and the first pass before the sheet height is known, keep `scrollIntoView({ block: 'center' })`, so desktop placement is unchanged and the centred fallback for a missing anchor is untouched.
3. Temporary bottom space - a layout effect declared before the anchor effect reserves `ceil(dialogHeight + 16)` as `document.body.style.paddingBottom`, inside `withoutSmoothScroll`, and restores the exact previous value on close. It only runs while the tour is open on a phone, never on desktop, and the value tracks a sheet that grows at 320px (305px sheet reserves 321px, the 348px step 4 sheet at 320 reserves 365px).
4. Ring re-measured after the scroll, and the anchor effect now also depends on the measured sheet height and the desktop flag, so the strip is recomputed when the sheet height becomes known or the step changes.
5. The two-tone ring (Lime border plus inset Jet Ink) and the reduced motion behaviour are untouched.

Measured in a real Brave window at exact CSS sizes (`npm run dev`, browse tool). `visible above` is the part of the ring's box that sits between the viewport top and the sheet's top edge.

| Size | Step | Ring box | Sheet top | Visible above the sheet | QA target |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 360x740 | 2 | top 161, 114 tall | 419 | 114px | at least 40 |
| 360x740 | 4 | top 192, 52 tall | 419 | 52px | at least 40 |
| 360x740 | 1 | top 12, clamped 726 tall | 419 | 408px | none stated |
| 320x567 | 2 | top 74, 114 tall | 246 | 114px | at least 24 |
| 320x567 | 4 | top 84, 52 tall | 203 | 52px | at least 24 |
| 320x567 | 1 | top 12, clamped 555 tall | 224 | 212px | none stated |

No documented exception was needed: both QA sizes clear the target, so no anchor is clamped into hiding on the steps QA named.

Other checks at the same sizes:

1. Scroll range proves the padding is what makes this reachable. At 360x740 step 2 the tour holds `scrollY = 787` while the page without the reservation could only reach about 494.
2. Close restores everything: `body.style.paddingBottom` back to an empty value, `overflow` and `touchAction` back to empty, and `scrollY` back to the pre-tour position (0 in the clean boot).
3. Desktop 1440x900 is unchanged: step 1 tooltip beside the ring at left 628 with a 440px ring, step 2 tooltip at left 232 with a 628px ring, zero overlap area in both, and no body padding is applied.
4. Ring and sheet overlap area is 0 at every measured step.

From `web/`: `npm test` exit `0` (43 pass, 0 fail), `npm run type-check` exit `0`, `npm run lint` exit `0`, `npm run build` exit `0`.

Still open: a real iOS Safari pass for the body padding and the `env(safe-area-inset-bottom)` interaction (the emulated sizes have no inset, so the fallback arithmetic path was not exercised), and a phone-width pass on a step whose anchor is inside a card that grows after the tour opens (the ResizeObserver path only re-measures the ring, it does not re-scroll). Zero em dashes, zero emojis.

### 12.6 QA finding F-06 (close does not return to the pre-tour position)

Cause: the only restore lived in the scroll lock cleanup and it was conditional (`if (window.scrollY !== scrollY)`). That cleanup runs before the phone padding teardown and the focus restore have settled: removing the reserved body padding shrinks the document under a scrolled page, so the browser clamps the offset to the new maximum, and re-focusing the opener can pull its own element into view. Either can move the page after the conditional check has already run, which is why a pre-tour scroll of 0 ended at 494 (360x740 step 2), 667 (320x567 step 2) and 198 (step 1), while a pre-tour scroll of 300 restored correctly.

File changed: `web/src/components/tour/GuidedTour.tsx` only. Nothing else was touched: no padding reservation, no mobile scroll placement, no desktop placement, no focus trap, no copy, no storage, no analytics, no protocol, no dependency.

What changed:

1. The pre-tour capture layout effect is unchanged in behaviour: it still runs first and stores `window.scrollY`. It now also sets `hasOpenedRef`, so a plain mount that never opened the tour cannot schedule a restore that would yank an untouched page to offset zero.
2. The conditional restore line was removed from the scroll lock cleanup. That cleanup now restores only `overflow`, `touchAction` and `paddingRight`.
3. A dedicated close restore effect was added. On open it cancels any pending close frame. On close it schedules one `requestAnimationFrame` that calls `withoutSmoothScroll(() => window.scrollTo(0, preTourScrollRef.current))` unconditionally, and its cleanup cancels that frame if the tour reopens first. The comment on the effect explains the ordering.

Close order, as coded:

1. Layout cleanups run first, in declaration order: the focus restore re-focuses the opener (which can scroll its element into view), then the padding cleanup removes the reserved bottom space (which can clamp a scrolled page to the new maximum).
2. DOM mutation removes the portal.
3. Passive cleanups run: the scroll lock restores `overflow`, `touchAction` and `paddingRight` and no longer touches the offset.
4. Passive setups run: the close restore effect schedules its frame.
5. The frame fires after the browser has laid the page out again, and applies the captured offset as the last scroll action. `scrollTo` forces the style and layout flush it needs, and the target 0 can never be clamped, because clamping only constrains the upper bound.

Restore rules confirmed by inspection:

1. Unconditional: there is no `if (window.scrollY !== target)` guard anywhere on the restore path.
2. Cancelled on reopen: the effect cleanup cancels the frame when `tourOpen` flips back to true, and the open branch cancels a second time as a belt and braces guard.
3. Same path on desktop and phone: the effect has no `isDesktop` branch, so both restore identically.
4. Only one restore per close: the frame ref is cleared as it fires, and the capture effect keeps the saved offset until the next open overwrites it.

Expected result after the fix, all with a pre-tour scroll of 0:

| Size | Step | Before | Expected now |
| :--- | :--- | :--- | :--- |
| 360x740 | 1 | 198 | 0 |
| 360x740 | 2 | 494 | 0 |
| 360x740 | 4 | clamped maximum | 0 |
| 320x567 | 1 | 198 | 0 |
| 320x567 | 2 | 667 | 0 |
| 320x567 | 4 | clamped maximum | 0 |
| Control, pre-tour scroll 300, any step | any | 300 | 300 (unchanged) |

Desktop is unchanged at 0 for a top-of-page open, since the restore target is the same captured value.

The live browser re-measure is **MANUAL REQUIRED**. The owner halted browser testing for this pass, so no browser run was performed: the numbers above are reasoned from the close order, not measured. The manual check is one phone at 360x740 and one at 320x567, open the tour on steps 1, 2 and 4 from the top of the hub, close with Escape, and confirm `window.scrollY` is 0 each time, then repeat once from a pre-tour scroll of 300 and confirm it returns to 300.

From `web/`: `npm test` exit `0` (43 pass, 0 fail), `npm run type-check` exit `0`, `npm run lint` exit `0`, `npm run build` exit `0`. Zero em dashes, zero emojis.
