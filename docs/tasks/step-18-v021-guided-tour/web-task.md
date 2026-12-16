# Step 18: Web Task - GuidedTour Component, Provider Wiring and Replay Entry Points

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-web`

## Workspace Target

`web/`

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-006, D-008, D-009, D-015
- `docs/01-wireframe-and-pages.md`
- `docs/02-brand-persona-and-copy.md`
- `docs/04-design-system.md`
- `docs/05-motion-spec.md`
- `docs/tokens/tokens.css`
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-18-v021-guided-tour/brief.md`
- `docs/tasks/step-18-v021-guided-tour/ui-polish-task.md`
- `web/src/components/shell/ShellProvider.tsx`
- `web/src/components/shell/AppShell.tsx`
- `web/src/components/nav/DesktopTopPillBar.tsx`
- `web/src/components/nav/MobileStatusHeader.tsx`
- `web/src/pages/HowItWorks.tsx`
- `web/src/pages/HomeHub.tsx`
- `web/src/components/room/RoomCodeCard.tsx`
- `web/src/lib/router.tsx`
- `web/src/lib/analytics.ts`

## Objective

1. Build a four step tour with a real spotlight, a focus trap, keyboard control, and reduced motion support.
2. Auto show it once on a clean first visit to the hub.
3. Add replay entry points on desktop, mobile, and How It Works.
4. Add the four anchors.
5. Ship version `0.21` and a grandma-friendly changelog entry.

No new dependency. No portal library. Use `createPortal` from `react-dom`.

---

## 1. Shell Provider

`web/src/components/shell/ShellProvider.tsx`

Add to the context type and value:

```ts
export type TourSource = 'auto' | 'desktop' | 'mobile' | 'how_it_works' | 'unknown'

tourOpen: boolean
tourSource: TourSource
openTour: (source?: TourSource) => void
closeTour: () => void
```

Behavior:

- `openTour` sets `tourOpen` true, stores the source, and closes the scanner and the feedback modal if they are open. One overlay at a time.
- It must be safe to call from any route.
- It does not write localStorage. The tour component owns completion.
- `closeTour` only sets `tourOpen` false.
- Add the new values to the `useMemo` dependency list. Do not cause a re-render loop.

---

## 2. Tour Step Definitions

Create `web/src/components/tour/tourSteps.ts`:

```ts
import { Clock, QrCode, Send, Wifi } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface TourStep {
  id: 'pairing' | 'send' | 'ttl' | 'offline'
  anchor: string
  title: string
  body: string
  icon: LucideIcon
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'pairing',
    anchor: '[data-tour="pairing"]',
    title: TOUR_STEP_PAIRING_TITLE,
    body: TOUR_STEP_PAIRING_BODY,
    icon: QrCode,
  },
  // send, ttl, offline
]
```

Use constants from `copyDeck.ts`. Do not hardcode strings in the component.

---

## 3. Completion Storage

Create `web/src/lib/tourStorage.ts`:

```ts
export const TOUR_COMPLETED_KEY = 'ghostdrop.tour.v1.completed'

export function hasCompletedTour(): boolean
export function markTourCompleted(): void
export function resetTourCompletion(): void // tests only
```

Rules:

- Wrap `localStorage` in try/catch. Private mode returns false and mark is a no-op.
- One value only: `'1'`.
- The key version is `v1`. If the tour content changes materially in a later release, use `v2`, not a migration.

---

## 4. GuidedTour Component

Create `web/src/components/tour/GuidedTour.tsx`.

### 4.1 Imports and structure

- `useEffect`, `useLayoutEffect`, `useRef`, `useState`
- `createPortal` from `react-dom`
- `TOUR_STEPS`
- `useShell`
- `useGhostRoomContext`
- `usePendingDrop`
- `useRoute`
- `trackEvent`

Render:

```tsx
if (!tourOpen) return null
return createPortal(
  <div className="fixed inset-0 z-[90]" role="presentation">
    <div ref={backdropRef} className="absolute inset-0 bg-brand-ink/55" />
    {rect ? <div aria-hidden="true" className="pointer-events-none fixed rounded-[24px] border-2 border-brand-lime ..." style={rectStyle} /> : null}
    <section role="dialog" aria-modal="true" aria-labelledby="tour-title" ref={dialogRef} className="...">
      {/* icon, counter, title, body, dots, buttons */}
    </section>
  </div>,
  document.body,
)
```

- The backdrop is not a button and has no `onClick` close.
- The highlight rectangle is `pointer-events-none`.
- The dialog receives focus.

### 4.2 State

```ts
const [stepIndex, setStepIndex] = useState(0)
const [rect, setRect] = useState<DOMRect | null>(null)
const dialogRef = useRef<HTMLElement>(null)
const previousFocusRef = useRef<HTMLElement | null>(null)
const autoShownRef = useRef(false)
```

Reset `stepIndex` to 0 when the tour opens.

### 4.3 Auto show

Add an effect:

```ts
if (autoShownRef.current) return
if (tourOpen) return
if (path !== '/') return
if (wasShareClaimBoot()) return
if (peers.length > 0) return
if (pending) return
if (hasCompletedTour()) return

autoShownRef.current = true
const timer = setTimeout(() => {
  // Re-check at fire time, because the person may have opened the scanner,
  // started a share claim, or linked a peer during the delay.
  if (tourOpen || scannerOpen || feedbackOpen) return
  if (peersRef.current.length > 0) return
  if (pendingRef.current) return
  openTour('auto')
}, 700)
return () => clearTimeout(timer)
```

Also skip if `scannerOpen` or `feedbackOpen`. Include `scannerOpen`, `feedbackOpen`, `peers.length`, `pending`, and `tourOpen` in the effect dependency list, so a change cancels the pending timer and reschedules. The fire time re-check is a second guard.

`wasShareClaimBoot()` must be a module-level flag captured at module load, not a live `URLSearchParams` read. The share intake host strips `?shared=1` early, and a live read would race the tour.

Create `web/src/lib/shareQuery.ts` in this step:

```ts
export function readSharedFlag(): string | null
export function stripSharedQuery(): void
export function wasShareClaimBoot(): boolean
```

`wasShareClaimBoot` captures the flag at module load, before any effect strips it. Step 19 reuses this file for `ShareIntakeHost`; do not create a second helper. Update `useShareIntake.ts` to import `stripSharedQuery` and `readSharedFlag` from this file instead of keeping its private copy. Behavior must not change in this step.

Track `tour_started` with `{ source: 'auto' }` when the auto open fires. The component can do this in an effect that watches `tourOpen` and the source, but only once per open. Use a `startedRef`.

### 4.4 Anchor measurement

```ts
useLayoutEffect(() => {
  if (!tourOpen) return
  const step = TOUR_STEPS[stepIndex]
  const element = document.querySelector<HTMLElement>(step.anchor)
  if (!element) {
    setRect(null)
    return
  }

  element.scrollIntoView({ block: 'center', behavior: 'auto' })

  const measure = () => {
    const next = element.getBoundingClientRect()
    setRect(next)
  }

  measure()
  const raf = requestAnimationFrame(measure)
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', measure, true)
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
  observer?.observe(element)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', measure, true)
    observer?.disconnect()
  }
}, [stepIndex, tourOpen])
```

- Store a plain object `{ top, left, width, height }` instead of a `DOMRect` if a serializable state is easier. A `DOMRect` is fine in React state as an object, but prefer the plain object.
- Inflate by 4px on each side.
- Clamp to the viewport.
- If the element is in a collapsed card or missing, `rect` is null and the dialog centers.

### 4.5 Tooltip placement

- On mobile, CSS puts the dialog at the bottom with safe area padding. Do not calculate a position.
- On desktop, use the measured dialog height:
  - if `rect.bottom + 16 + dialogHeight < window.innerHeight`, place below at `top = rect.bottom + 16`
  - otherwise place above at `top = rect.top - dialogHeight - 16`
  - `left = clamp(rect.left, 16, window.innerWidth - 380 - 16)`
  - width `380px`
- Measure the dialog height with a `ResizeObserver` or `useLayoutEffect` after render.
- If `rect` is null, center the dialog with fixed inset and `margin: auto`.

### 4.6 Focus trap

On open:

```ts
previousFocusRef.current = document.activeElement as HTMLElement | null
requestAnimationFrame(() => {
  const first = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')
  first?.focus()
})
```

On close:

```ts
previousFocusRef.current?.focus?.()
```

Key handler on the dialog:

- `Escape`: close and mark complete.
- `ArrowRight`: next if not last, otherwise done.
- `ArrowLeft`: back if not first.
- `Tab`: collect focusable elements with
  `button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])`
  and wrap from last to first and first to last.

Do not attach the key handler to `window`, because it must not interfere with a background field. Attach to the dialog and ensure the dialog has focus.

### 4.7 Scroll lock

On open:

```ts
const scrollY = window.scrollY
const previousOverflow = document.body.style.overflow
document.body.style.overflow = 'hidden'
const previousTouchAction = document.body.style.touchAction
document.body.style.touchAction = 'none'
```

On close, restore both and `window.scrollTo(0, scrollY)` only if the scroll position changed. Test on iOS.

### 4.8 Reduced motion

- Use `window.matchMedia('(prefers-reduced-motion: reduce)').matches` once.
- When true, add no transition classes to the highlight or the dialog.
- Scrolling the anchor into view uses `behavior: 'auto'` always.

### 4.9 Analytics

- On open: `trackEvent('tour_started', { source })`.
- On each step render: `trackEvent('tour_step_viewed', { step: stepIndex + 1 })`. Guard with a `lastTrackedStepRef` so a re-render does not double send.
- On done: `trackEvent('tour_completed', { steps_viewed: stepIndex + 1 })`.
- On skip or Escape: `trackEvent('tour_skipped', { step: stepIndex + 1 })`.
- Mark complete before closing.
- No room code, no device name.

---

## 5. Entry Points

### 5.1 Desktop top pill bar

- Import `CircleHelp` from `lucide-react`.
- Add a button before `Feedback`:
  ```tsx
  <button type="button" onClick={() => openTour('desktop')} aria-label="Show me around" title="Show me around" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brand-ink-muted ...">
    <CircleHelp size={18} strokeWidth={2} aria-hidden="true" />
  </button>
  ```
- Use `useShell().openTour`.

### 5.2 Mobile status header

- Add the same button beside the feedback button.
- Minimum 40px, visible focus ring, `aria-label="Show me around"`.
- The header must still fit at 360px. The presence pill already has `max-w-[52vw]`. If it overflows, reduce the presence pill to `max-w-[44vw]` and record it.

### 5.3 How It Works

- Add a `Show me around` pill in the footer section next to `Try it now`.
- Use `NestedPillButton` with `CircleHelp` or `PlayCircle`.
- On click, call `openTour('how_it_works')`.
- Keep the `Try it now` action.
- The footer stacks at 360px and sits side by side at `sm`.

### 5.4 Anchors

- `HomeHub`: `data-tour="pairing"`, `data-tour="send"`, `data-tour="ttl"`.
- `RoomCodeCard`: `data-tour="offline-link"` on the quiet link button in the online view.
- Do not add anchors to the offline QR or the send card's inner controls.

---

## 6. Render Location

`web/src/components/shell/AppShell.tsx`

- Render `<GuidedTour />` inside `ShellChrome` after the scanner and before the feedback modal, or after both. It uses a portal, so DOM order does not decide stacking. Use a dedicated `z-[90]`.
- It must be inside `ShellProvider` because it reads the shell context.
- It must be inside `GhostRoomProvider` because it reads peers and pending. `AppShell` is inside both, so this is true.

---

## 7. Version And Changelog

- `web/package.json` version `0.21`.
- `web/package-lock.json` root version `0.21`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.21'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Previous entry loses `isCurrent`.
- Use the headline and items in the step brief section 8.
- No jargon. Do not mention portal, focus trap, or localStorage.

---

## 8. Manual Checks

1. Clear `localStorage`. Open `/`. Wait one second. The tour opens on step 1 with the pairing card highlighted.
2. `ArrowRight` through all four steps. The highlight moves and the body scrolls the anchor into the center.
3. `Escape` on step 2. The tour closes and focus returns to the page.
4. Reload. The tour does not auto open.
5. Tap the help icon in the desktop top bar. The tour opens on step 1.
6. Tap the help icon in the mobile header. Same.
7. Open `/how-it-works` and tap `Show me around`. The tour opens. Steps without an anchor are centered.
8. Resize the window while the tour is open. The highlight follows.
9. Scroll the page while the tour is open. The body scroll is locked. The anchor measurement does not drift.
10. Reduced motion: no transitions.
11. Open `/join?room=GHST48`. The tour does not auto open.
12. Open `/?shared=1`. The tour does not auto open.
13. Link a peer, return to `/`. The tour does not auto open.
14. Stage a pending drop, then open the tour from the header. Step 1 highlights the pairing card, step 2 highlights the send wrapper.

---

## 9. Definition Of Done

- [ ] `GuidedTour`, `tourSteps`, `tourStorage` exist.
- [ ] Shell provider exposes `tourOpen`, `tourSource`, `openTour`, `closeTour`.
- [ ] Four steps with the exact copy and anchors.
- [ ] Auto show once, only on a clean hub.
- [ ] Replay from desktop, mobile, and How It Works.
- [ ] Focus trap, focus restore, Escape, arrows, Tab.
- [ ] Scroll lock and restore.
- [ ] Reduced motion.
- [ ] Analytics events.
- [ ] Version `0.21` and changelog.
- [ ] No em dashes, no emojis, no raw strings.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.
- [ ] Completion notes appended to the step brief.
