# Step 17: UI Polish Task - Pending Drop Card, First Run Hierarchy and Drop Hints

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-ui-polish`

## Workspace Target

`web/src/lib/copyDeck.ts`, `docs/02-brand-persona-and-copy.md`, and visual review of the new hub states.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-005, D-006, D-007, D-008, D-009, D-023
- `docs/02-brand-persona-and-copy.md`
- `docs/design.md`
- `docs/05-motion-spec.md`
- `docs/tokens/tokens.css`
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/web-task.md`

## Objective

1. Add every new string for the pending card, the compact send card, and the upload hints.
2. Keep the first run hierarchy calm and grandma-simple.
3. Review the pending card, the QR pulse, and the compact send card at 360px and desktop widths.
4. Enforce reduced motion and zero emojis, zero em dashes.

Do not change the pending store logic, the auto send hook, or any wire protocol file.

---

## 1. Copy Deck Keys

Add to `web/src/lib/copyDeck.ts`:

```ts
export const PENDING_EYEBROW = 'Waiting to send'
export const PENDING_TITLE = 'Your drop is ready'
export const PENDING_BODY_WAITING = 'It sends itself the moment your other screen joins.'
export const PENDING_BODY_SENDING = 'Sending now...'
export const PENDING_STATUS_WAITING = 'Waiting for a connection'
export const PENDING_STATUS_SENDING = 'Sending now...'
export const PENDING_CONNECT_CTA = 'Scan to connect'
export const PENDING_ADD_CTA = 'Pick another file'
export const PENDING_CLEAR_CTA = 'Clear this drop'
export const PENDING_MORE_FILES = 'and {count} more files'
export const SEND_CARD_COLLAPSED_TITLE = 'Pick something to send first'
export const SEND_CARD_COLLAPSED_BODY = 'It waits here until your other screen joins.'
export const SEND_CARD_HIDE_CTA = 'Hide'
export const DROPZONE_PASTE_HINT = 'Paste works too'
export const DROPZONE_OVER_LABEL = 'Drop it right here'
```

Rules:

- `PENDING_MORE_FILES` is a template. `PendingDropCard` replaces `{count}` with the number and uses a singular `and 1 more file` when the count is one. Add a helper `pendingMoreFilesLabel(count: number): string` next to the constant.
- `PENDING_BODY_SENDING` and `PENDING_STATUS_SENDING` may be the same words. Keep both keys so the card can change one without the other.
- `Sending now...` uses three periods, not an ellipsis character.
- `Waiting for a connection` is 24 characters and fits one line in the pill at 360px. If it wraps, shorten it to `Waiting to link` and note the change.
- `Pick something to send first` is the only new primary instruction. It must not read like an error.
- `Paste works too` is 15 characters. It sits under the drag helper on desktop only.
- `Drop it right here` replaces the helper only while a drag is over the card.
- No emoji. No em dash. No exclamation mark in the pending card. The tone is reassuring, not loud.

---

## 2. Docs Update

In `docs/02-brand-persona-and-copy.md`:

1. Add a new subsection `2.4 First Run, Pending Drop and Upload Hints` with this table:

| Key | Copy |
| :--- | :--- |
| `PENDING_EYEBROW` | `Waiting to send` |
| `PENDING_TITLE` | `Your drop is ready` |
| `PENDING_BODY_WAITING` | `It sends itself the moment your other screen joins.` |
| `PENDING_BODY_SENDING` | `Sending now...` |
| `PENDING_STATUS_WAITING` | `Waiting for a connection` |
| `PENDING_STATUS_SENDING` | `Sending now...` |
| `PENDING_CONNECT_CTA` | `Scan to connect` |
| `PENDING_ADD_CTA` | `Pick another file` |
| `PENDING_CLEAR_CTA` | `Clear this drop` |
| `SEND_CARD_COLLAPSED_TITLE` | `Pick something to send first` |
| `SEND_CARD_COLLAPSED_BODY` | `It waits here until your other screen joins.` |
| `SEND_CARD_HIDE_CTA` | `Hide` |
| `DROPZONE_PASTE_HINT` | `Paste works too` |
| `DROPZONE_OVER_LABEL` | `Drop it right here` |

2. Add the first run rules below the table:
   - One lead action per state. Not linked means pairing leads. Linked means sending leads. A pending drop means the pending card and the QR lead.
   - Desktop keeps both cards visible. Mobile collapses the send card behind one tap.
   - The pending card never hides what is queued. It names the files and the note, and every item can be removed.
   - The QR ring pulse stops under reduced motion. The status pill always carries the words.
3. Update the existing `Or drag files right here` row to note that `Drop it right here` replaces it only during a drag, and `Paste works too` is a desktop hint.
4. Do not use the words queue, buffer, observer, state, or flush in user copy.

---

## 3. Pending Card Visual Review

Review `web/src/components/room/PendingDropCard.tsx` after `@ghostdrop-web` lands it.

### 3.1 Layout at 360px

- The card fits without horizontal scroll.
- The status pill wraps below the title, not beside it, if there is not enough room.
- File rows use a 40px or 44px icon tile and a single line name with `truncate`.
- Three file rows maximum. The fourth line says `and N more files`.
- The note preview is at most three lines and uses `line-clamp-3` with `whitespace-pre-wrap`.
- The primary `Scan to connect` is full width and 48px tall.
- `Pick another file` and `Clear this drop` are 44px targets. The clear action is a quiet text link, not a filled button.
- The card does not push the pairing card below the fold on a 640px tall viewport. If it does, reduce the file rows to two and the note to two lines at `max-height: 640px`. Document the adjustment. The shipped threshold is 640px because a 560px rule would never match the 640px viewport the fold check runs at.

### 3.2 Desktop

- The pending card spans the full grid width above the two column hub.
- The file rows and note preview sit on the left. The actions sit on the right at `lg`.
- The card height stays under 400px with three files and a three line note. The original 220px target was unreachable once three 40px tile rows, the header, the status pill, and the note were counted. Do not hide content just to hit 220px.

### 3.3 Color and type

- Warm Stone or Surface card. Not Cobalt. The Cobalt card remains the send action.
- `Laroka` on `Your drop is ready`.
- A low opacity squiggle in the card background, draw only.
- The status pill is neutral, not warning red. Waiting is normal.
- The remove buttons are neutral until hover or focus, then use the error token only as an icon color, not a filled red button.

### 3.4 Live region

- Only the status pill is `aria-live="polite"`.
- Do not announce the whole card, because a file name read twice is noise.
- The remove button has an `aria-label` that names the file.

---

## 4. QR Pulse Review

- The ring is a soft Cobalt halo outside the QR panel. It does not touch the QR modules.
- `RoomCodeCard` uses `overflow-hidden`, so verify the halo is not clipped. If it is, render the ring on an inner wrapper with 8px of padding, or switch the halo to an inset shadow. Do not remove `overflow-hidden` from the card, because the squiggle background relies on it.
- The pulse period is 2.4 seconds, ease in and out, no bounce.
- The ring is at most 6px of spread. It must not look like a focus ring.
- Reduced motion shows a static 3px halo instead of animating.
- The pulse starts only when a pending drop exists and no peer is linked.
- The pulse stops the moment a peer joins, even before the route changes.
- The QR itself never scales, rotates, or moves.
- The pulse must not run on the offline view unless a pending drop is also waiting. If it does, it is the same ring.

---

## 5. Compact Send Card Review

- The compact card reads as a secondary invitation, not an error and not a primary CTA.
- The lime `Plus` circle is 48px, the title is `type-h3`, the body is `text-sm font-semibold text-brand-ink-muted`.
- It uses a full width 64px tall button row with a chevron or plus on the right.
- It sits below the pairing card and above the install card.
- Tapping it expands the real Cobalt send card in place. The page does not jump to a new route.
- The `Hide` action inside the expanded card is a quiet text button under the TTL picker. It is not a floating close icon.
- Desktop never shows the compact card or the Hide action.

---

## 6. Upload Card Review

- The drop highlight uses a lime border and a slightly lighter white overlay. It must not turn the card into a different color.
- `Drop it right here` is the only text that changes during a drag.
- `Paste works too` is hidden below `md` and uses a `ClipboardPaste` icon.
- The paste hint must not increase the card height enough to push the send button off a 360px screen.
- The whole card remains one obvious target.

---

## 7. Motion And Accessibility

- No new squiggly line animation. The card background squiggle uses the existing draw.
- The ring pulse is the only new motion. It stops under reduced motion.
- The compact card, pending card, and drop zone all have visible focus rings.
- The pending card is reachable by keyboard in DOM order: file remove buttons, note remove, primary action, secondary, clear.
- The QR pulse is decorative and `aria-hidden="true"` on any ring element.
- The status words are the accessible signal.
- No color-only meaning. The status pill includes an icon and words.

---

## 8. Definition Of Done

- [ ] All new constants exist in `copyDeck.ts` with the exact strings.
- [ ] `pendingMoreFilesLabel` handles 1 and many.
- [ ] `docs/02-brand-persona-and-copy.md` has the new section and rules.
- [ ] Pending card reviewed at 360px, 768px, 1024px, and 1440px.
- [ ] QR pulse reviewed with and without reduced motion.
- [ ] Compact send card reviewed on mobile and confirmed absent on desktop.
- [ ] Drop highlight and paste hint reviewed.
- [ ] Zero em dashes, zero emojis, zero raw transport words.
- [ ] Fixes listed in the completion notes with file and reason.
