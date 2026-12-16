# Step 16: UI Polish Task - Text Craft and Honest Connection Help

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-ui-polish`

## Workspace Target

`web/src/lib/copyDeck.ts`, `docs/02-brand-persona-and-copy.md`, and a visual review of the changed surfaces.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-005, D-006, D-007, D-008, D-009, D-012, D-023, D-024 (deferred), D-025
- `docs/02-brand-persona-and-copy.md` in full
- `docs/design.md` sections on type, card skins, and motion
- `docs/05-motion-spec.md`
- `docs/tokens/tokens.css`
- `plans/ux-connection-recovery-master-plan.md` sections 4 and 6
- `plans/deferred-cross-network-relay.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/brief.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/web-task.md`

## Objective

1. Add the composer hint, oversized note notice, honest connection failure copy, same Wi-Fi recovery action, and two line help disclosure to the deck and docs.
2. Keep every string grandma-simple, zero jargon, zero em dashes, zero emojis.
3. Review the textarea, formatted note card, and failure disclosure against the design system.

Do not add TURN, relay labels, a path chip, or a relay promise. Cross network relay is deferred.

---

## 1. Copy Deck Keys

Add to `web/src/lib/copyDeck.ts`:

### 1.1 Exported constants

```ts
export const CONNECTION_HELP_CTA = 'Connection help'
export const CONNECTION_HELP_SAME_WIFI = 'Same Wi-Fi is the fastest route.'
export const CONNECTION_HELP_FIREWALL =
  'A VPN or office firewall can block the link. Try turning it off for a moment.'
export const CONNECTION_OFFLINE_CTA = 'Use same Wi-Fi instead'
export const COMPOSER_HINT = 'Press Enter to send. Press Shift and Enter for a new line.'
```

### 1.2 New feedback keys

Add `'ERR_LINK_BLOCKED'` to `RoomFeedbackKey` and a case in `buildFeedback`:

```ts
case 'ERR_LINK_BLOCKED':
  return {
    key,
    tone: 'error',
    title: 'That network is being shy',
    body: 'We tried to reach your other screen but the network blocked us. Try again, or put both screens on the same Wi-Fi.',
    actionLabel: 'Try Again',
  }
```

Add `'ERR_NOTE_TOO_LONG'` to `RoomFeedbackKey` and a case in `buildFeedback`:

```ts
case 'ERR_NOTE_TOO_LONG':
  return {
    key,
    tone: 'error',
    title: 'That note is a little big',
    body: 'Try splitting it into two notes, or send it as a text file.',
    actionLabel: 'Got It',
  }
```

Rules:

- `That network is being shy` is honest, not technical. It does not blame the other screen.
- The body names the network, not a closed page.
- `Try Again` matches the existing recovery button style.
- `That note is a little big` is gentle. It does not blame the user.
- Do not use TURN, STUN, ICE, NAT, relay, candidate, socket, buffer, WebRTC, or P2P in any string.
- Do not use a colon in the help lines. Use a comma and a period.

---

## 2. Docs Update

In `docs/02-brand-persona-and-copy.md`:

1. Replace the old `2.3 Connection Path and Connection Help` section with `2.3 Composer Hint and Connection Help`:

| Key | Copy |
| :--- | :--- |
| `CONNECTION_HELP_CTA` | `Connection help` |
| `CONNECTION_HELP_SAME_WIFI` | `Same Wi-Fi is the fastest route.` |
| `CONNECTION_HELP_FIREWALL` | `A VPN or office firewall can block the link. Try turning it off for a moment.` |
| `CONNECTION_OFFLINE_CTA` | `Use same Wi-Fi instead` |
| `COMPOSER_HINT` | `Press Enter to send. Press Shift and Enter for a new line.` |

Add the rules:

1. The connection help is two short lines. It never promises a relay or a different network route.
2. `Use same Wi-Fi instead` is a quiet secondary action, not a second filled button.
3. The composer hint is screen reader only. It is never visible on mobile, where Enter inserts a new line.
4. Cross network relay is deferred. Do not add `Direct link`, `Safe relay`, or a relay helper line to the active copy deck.

2. Add `ERR_LINK_BLOCKED` and `ERR_NOTE_TOO_LONG` to the error table in section 4:

| Key | SVG Icon | Headline | Body | Recovery Button |
| :--- | :--- | :--- | :--- | :--- |
| `ERR_LINK_BLOCKED` | `ShieldAlert` | `That network is being shy` | `We tried to reach your other screen but the network blocked us. Try again, or put both screens on the same Wi-Fi.` | `Try Again` |
| `ERR_NOTE_TOO_LONG` | `FileWarning` | `That note is a little big` | `Try splitting it into two notes, or send it as a text file.` | `Got It` |

If `FileWarning` is not in the installed `lucide-react` set, use `FileText` and note the substitution. Do not use an emoji.

3. Add a short rule under the table: notes are capped at 64 KiB of UTF-8 text, the content is never truncated silently, and the text stays in the composer.

---

## 3. Visual Review

Review the implementation after `@ghostdrop-web` lands it. Fix only the listed surfaces.

### 3.1 Textarea composer

- At 360px, a three line note must not push the Send button off screen.
- The Send button stays `shrink-0` and `min-h-[44px]`.
- The shell corner radius changes from `rounded-full` to `rounded-[24px]` only when the note is multiline or taller than 48px.
- Placeholder contrast meets the token `--color-ink-muted` and remains legible on `brand-surface`.
- No horizontal scrollbar from a long unbroken URL. If a textarea cannot break a long token, accept horizontal internal scroll and document it.
- Focus ring is visible on the textarea and the Send button.

### 3.2 Formatted note card

- Collapsed: exactly six lines maximum, `line-clamp-6`, no fade, no ellipsis-only teaser.
- Expanded: every line visible, `whitespace-pre-wrap`, `break-words`, `tab-size: 2`.
- Leading spaces are visible enough to convey indentation. Do not trim them in CSS.
- A blank line creates a real vertical gap, not a collapsed space.
- The `Copy`, `Open`, and `Remove` actions keep their 44px targets.
- At 360px, the card never scrolls sideways.
- A short note with two lines has no expand button and still shows both lines.

### 3.3 Failure disclosure

- `Use same Wi-Fi instead` is a quiet secondary link, not a second filled button. It must not compete with `Reconnect`.
- `Connection help` is a disclosure button with a chevron. It is 44px tall and keyboard operable.
- The two bullet lines use a `Wifi` and `ShieldAlert` icon or no icons. Do not add emojis.
- The disclosure must not cover the QR or the pending card.
- The card must not show `Direct link`, `Safe relay`, or a relay promise. That work is deferred.

---

## 4. Motion And Accessibility

- No new squiggly line and no new continuous animation.
- The textarea auto grow is instant, not animated.
- `prefers-reduced-motion: reduce` is unaffected because there is no new animation here.
- The failure disclosure uses `aria-expanded` and `aria-controls`.
- The composer hint is wired with `aria-describedby`, not a visible tooltip.
- The error card title is in `Laroka` through the existing feedback card.

---

## 5. Definition Of Done

- [ ] All new keys exist in `copyDeck.ts` and `docs/02-brand-persona-and-copy.md`.
- [ ] `ERR_LINK_BLOCKED` and `ERR_NOTE_TOO_LONG` are wired through `buildFeedback`.
- [ ] No `LINK_DIRECT_LABEL`, `LINK_RELAY_LABEL`, `LINK_RELAY_HELPER`, or `CONNECTION_HELP_RELAY` in the active deck.
- [ ] No em dashes, no emojis, no raw transport words.
- [ ] Composer, card, and failure disclosure visually reviewed at 360px, 768px, and 1440px.
- [ ] Reduced motion checked.
- [ ] Any fix listed in the completion notes with the exact file and reason.
