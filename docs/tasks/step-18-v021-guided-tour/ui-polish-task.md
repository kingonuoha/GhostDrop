# Step 18: UI Polish Task - Tour Copy, Spotlight Craft and Replay Controls

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-ui-polish`

## Workspace Target

`web/src/lib/copyDeck.ts`, `docs/02-brand-persona-and-copy.md`, and visual review of the tour.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-005, D-006, D-007, D-008, D-009
- `docs/02-brand-persona-and-copy.md`
- `docs/design.md`
- `docs/05-motion-spec.md`
- `docs/tokens/tokens.css`
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-18-v021-guided-tour/brief.md`
- `docs/tasks/step-18-v021-guided-tour/web-task.md`

## Objective

1. Add the four step strings and the tour controls to the copy deck and docs.
2. Review the spotlight, tooltip, mobile bottom sheet, and replay buttons.
3. Keep the tour calm, readable, and within the brand on the first try.

Do not change the tour logic, persistence, or provider wiring.

---

## 1. Copy Deck Keys

Add to `web/src/lib/copyDeck.ts`:

```ts
export const TOUR_STEP_PAIRING_TITLE = 'Start with this code'
export const TOUR_STEP_PAIRING_BODY =
  'Open GhostDrop on your other screen and scan it. Or type the six letters.'
export const TOUR_STEP_SEND_TITLE = 'Pick what to send'
export const TOUR_STEP_SEND_BODY =
  'Choose a photo or file, or paste a note. It lands on your other screen.'
export const TOUR_STEP_TTL_TITLE = 'Watch it clean up'
export const TOUR_STEP_TTL_BODY =
  'Pick a timer. The default 50 minutes keeps your screens tidy.'
export const TOUR_STEP_OFFLINE_TITLE = 'No internet? Link directly'
export const TOUR_STEP_OFFLINE_BODY =
  'On the same Wi-Fi or hotspot, GhostDrop can link with no internet at all.'
export const TOUR_NEXT_CTA = 'Next'
export const TOUR_BACK_CTA = 'Back'
export const TOUR_DONE_CTA = 'Done'
export const TOUR_SKIP_CTA = 'Skip tour'
export const TOUR_HELP_LABEL = 'Show me around'
export const TOUR_DIALOG_LABEL = 'GhostDrop quick tour'
export const TOUR_STEP_COUNTER = '{current} of {total}'
```

Add helper functions:

```ts
export function tourStepCounter(current: number, total: number): string {
  return TOUR_STEP_COUNTER.replace('{current}', String(current)).replace('{total}', String(total))
}
```

Rules:

- Every title is 3 to 5 words.
- Every body is one sentence, under 16 words.
- No emoji, no em dash.
- No jargon. Do not use pairing, peer, session, relay, protocol, or device id in the tour. `Wi-Fi` and `hotspot` are allowed because the card already uses them.
- `Start with this code` is an invitation, not an instruction with an exclamation mark.
- `Watch it clean up` describes the outcome, not the TTL acronym.
- `Skip tour` is the exact label everywhere.
- `Show me around` is the exact replay label everywhere.

---

## 2. Docs Update

In `docs/02-brand-persona-and-copy.md`, add a new subsection `2.5 Guided Tour` with this table:

| Key | Copy |
| :--- | :--- |
| `TOUR_STEP_PAIRING_TITLE` | `Start with this code` |
| `TOUR_STEP_PAIRING_BODY` | `Open GhostDrop on your other screen and scan it. Or type the six letters.` |
| `TOUR_STEP_SEND_TITLE` | `Pick what to send` |
| `TOUR_STEP_SEND_BODY` | `Choose a photo or file, or paste a note. It lands on your other screen.` |
| `TOUR_STEP_TTL_TITLE` | `Watch it clean up` |
| `TOUR_STEP_TTL_BODY` | `Pick a timer. The default 50 minutes keeps your screens tidy.` |
| `TOUR_STEP_OFFLINE_TITLE` | `No internet? Link directly` |
| `TOUR_STEP_OFFLINE_BODY` | `On the same Wi-Fi or hotspot, GhostDrop can link with no internet at all.` |
| `TOUR_NEXT_CTA` | `Next` |
| `TOUR_BACK_CTA` | `Back` |
| `TOUR_DONE_CTA` | `Done` |
| `TOUR_SKIP_CTA` | `Skip tour` |
| `TOUR_HELP_LABEL` | `Show me around` |
| `TOUR_DIALOG_LABEL` | `GhostDrop quick tour` |

Add the rules:

1. The tour auto shows once and never returns without `Show me around`.
2. It never runs behind the launch gate, on a share claim boot, on a room route, or while a peer is linked or a drop is waiting.
3. It is four steps, no more.
4. The spotlight is a Lime ring and a Jet Ink scrim. It is not a color overlay on the highlighted card.
5. The step counter is `1 of 4`, not `Step 1`.
6. The mobile tooltip is a bottom sheet. The desktop tooltip is 380px wide and anchored near the highlight.
7. The primary control is `Next` and becomes `Done` on the last step.
8. `Skip tour` is always visible and is never hidden behind a menu.
9. Zero emojis, zero em dashes.

Do not add the tour to the prelaunch Coming Soon copy. It is a post launch surface only.

---

## 3. Spotlight Review

- The scrim is Jet Ink at 55 percent. If the page behind is dark, the highlighted card must still read.
- The highlight ring is 2px Acid Lime, radius 24px, 4px padding. It must follow the card shape closely, not the whole viewport.
- The ring must not flash, pulse, or bounce. It snaps to each step.
- The area inside the ring is not tinted. The card remains at full color and contrast.
- The highlight is `pointer-events-none`, so the user cannot accidentally click a control while the tour is open.
- At 360px, a highlight taller than the viewport is clamped top and bottom, and the bottom sheet still leaves a visible top edge of the highlighted area.

---

## 4. Tooltip And Bottom Sheet

### 4.1 Desktop

- Width `380px`, max width `calc(100vw - 32px)`.
- Warm Stone surface, 24px radius, `shadow-lift`.
- 20px padding.
- A 40px Cobalt or Lime icon tile at the top left, the step counter at the top right.
- Title in `Laroka` at `type-h3`.
- Body at `text-sm font-semibold text-brand-ink-muted`, max width `38ch`, line height 1.5.
- Four step dots below the body. Active is Cobalt, inactive is `brand-line`.
- Controls row: `Back` quiet, `Skip tour` quiet, `Next` filled Cobalt. On step 1, `Back` is disabled and visibly muted.
- The card must not cover the highlighted element. If it would, place it above or below and clamp to the viewport.

### 4.2 Mobile bottom sheet

- Fixed bottom, left and right 16px, bottom `calc(1rem + env(safe-area-inset-bottom))`.
- Max width 520px, centered at `sm`.
- Same content order.
- Primary button full width. `Back` and `Skip tour` sit on one row above it or below it.
- The sheet must not cover the bottom dock in a way that traps the user. The tour sits above the dock, so the dock is dimmed and inert. That is acceptable because the tour is modal.
- The sheet must remain usable at 320px width.

### 4.3 Focus and contrast

- Focus ring on every button uses the existing Cobalt ring.
- The `Next` button meets 4.5:1 against its label.
- The scrim does not reduce the tooltip contrast.
- The dialog has a visible boundary even on a dark card behind it.

---

## 5. Replay Controls

### 5.1 Desktop top bar

- A 44px circular button with `CircleHelp`.
- Muted ink by default, ink on hover, stone hover surface.
- It must sit before `Feedback` and must not crowd the nav at 768px. If it does, hide the text `Feedback` label at `md` and keep the icon, or move both into one overflow. Prefer keeping both icons at 768px if they fit.
- `aria-label="Show me around"` and `title="Show me around"`.

### 5.2 Mobile status header

- A 40px circular button beside the feedback button.
- Same icon and label.
- The presence pill max width may drop from `52vw` to `44vw` to make room. Record the change.
- The header still keeps the logo, both icon buttons, and the presence pill on one row at 360px.

### 5.3 How It Works

- A `Show me around` pill next to `Try it now`.
- Use `NestedPillButton` with `CircleHelp` and the existing lime-on-cobalt or surface variant.
- At 360px, the two buttons stack full width with a 8px gap.
- At `sm`, they sit side by side, right aligned.

---

## 6. Motion And Accessibility

- No squiggly line is added to the tour.
- The highlight and tooltip snap, or fade over 120ms. Under reduced motion, snap.
- Do not use a spring, bounce, or slide from off screen.
- The dialog is labelled by the step title and has `aria-modal="true"`.
- The step counter is text, not only dots.
- `aria-live` is not needed because focus moves with each step and the title is read on focus.
- The icons are `aria-hidden="true"`.
- The `Skip tour` button is always in the tab order.
- The tour must not trap a screen reader user with no exit. Escape and `Skip tour` both work.

---

## 7. Definition Of Done

- [ ] All tour constants exist and match the docs table.
- [ ] `tourStepCounter` handles 1 of 4 and 4 of 4.
- [ ] `docs/02-brand-persona-and-copy.md` has the new section and rules.
- [ ] Spotlight reviewed at 360px, 768px, 1024px, and 1440px.
- [ ] Bottom sheet reviewed at 320px and 360px.
- [ ] Desktop and mobile replay buttons reviewed at 768px and 360px.
- [ ] Focus rings, contrast, and reduced motion checked.
- [ ] Zero em dashes, zero emojis, zero raw transport words.
- [ ] Fixes listed in the completion notes with file and reason.
