# Step 16: Web Task - Multiline Composer, Formatted Notes and v0.19

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-web`

## Workspace Target

`web/`

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-006, D-008, D-009, D-019, D-023, D-024 (deferred), D-025
- `docs/01-wireframe-and-pages.md`
- `docs/02-brand-persona-and-copy.md` sections 2, 3 and 4
- `docs/04-design-system.md`
- `docs/05-motion-spec.md`
- `docs/06-protocol-and-tech-spec.md` sections 3 and 5
- `plans/ux-connection-recovery-master-plan.md` sections 2, 4, 6, 8
- `plans/deferred-cross-network-relay.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/brief.md`
- `web/src/components/room/TextComposer.tsx`
- `web/src/components/room/TransferCard.tsx`
- `web/src/components/room/ConnectionBridge.tsx`
- `web/src/components/shell/ShellProvider.tsx`
- `web/src/hooks/useGhostRoom.ts`
- `web/src/pages/ConnectedWorkspace.tsx`
- `web/src/pages/MobileJoin.tsx`
- `web/src/pages/HomeHub.tsx`

## Objective

1. Replace the single line note input with a formatting safe textarea.
2. Render received notes with preserved line breaks and indentation by default.
3. Replace the wrong connection failure copy with `ERR_LINK_BLOCKED` and a same Wi-Fi recovery action.
4. Ship version `0.19` and a grandma-friendly changelog entry.

Do not add TURN, an ICE resolver, a `peer:path` event, or a `Direct link` / `Safe relay` chip. That work is deferred in `plans/deferred-cross-network-relay.md`.

The backend task provides `normalizeTextPayload`, `textByteLength`, `isTextWithinBudget`, and `textLineCount`. Do not duplicate those helpers in components.

---

## 1. Composer

### 1.1 Component API

`web/src/components/room/TextComposer.tsx`

- Change the input element to `<textarea>`.
- Change `inputRef` to `RefObject<HTMLTextAreaElement | null>`.
- Add an optional `onFilesPaste?: (files: File[]) => void`.
- Keep `inputId`, `label`, `placeholder`, `disabled`, `className`, and the submit behavior.

### 1.2 Textarea behavior

- `rows={1}`.
- Auto grow: on every value change, set `style.height = 'auto'`, then `style.height = Math.min(scrollHeight, 160) + 'px'`.
- Reset the height to the base height after a successful send.
- `resize-none`.
- `min-h-[44px]`.
- `leading-snug`.
- Keep `bg-transparent` and the existing pill shell. If the textarea grows, the shell becomes a rounded rectangle instead of a perfect pill. Use `rounded-[24px]` when the value contains a newline or the height is over 48px, otherwise keep `rounded-full`.
- Do not hardcode a second color.

### 1.3 Keyboard rules

- Detect coarse pointer once per mount with `window.matchMedia('(pointer: coarse)').matches`. Guard `window` for tests and SSR.
- Fine pointer:
  - `Enter` without Shift submits.
  - `Shift + Enter` inserts a newline.
- Coarse pointer:
  - `Enter` inserts a newline.
  - The Send button submits.
- `Escape` does not clear the note.
- Add an `sr-only` hint tied with `aria-describedby`: `Press Enter to send. Press Shift and Enter for a new line.`
- Do not add a visible keyboard hint on mobile.

### 1.4 Submit

- `value` is passed to `onSend` as is. Do not call `trim()` in the component.
- The disabled state uses `normalizeTextPayload(value).length === 0`, so a note that is only spaces stays disabled.
- On a successful send, clear the value and reset the height.
- On a failed send, keep the value and the height.

### 1.5 File paste inside the composer

- Add an `onPaste` handler.
- Read `event.clipboardData.items`.
- If any `kind === 'file'` entry has a file, call `onFilesPaste` with every file and call `event.preventDefault()`.
- Otherwise let the browser paste text normally.
- Name an unnamed pasted image `pasted-1.png` using the same extension rule as `useClipboardPaste`. Prefer extracting the shared helper from `useClipboardPaste` into `web/src/lib/paste.ts` and using it in both places. Do not duplicate the naming logic.
- The global `useClipboardPaste` must keep its existing guard so a text paste into the textarea is not stolen.

### 1.6 Ref type ripple

Update every `inputRef` consumer and type:

- `web/src/components/shell/ShellProvider.tsx` `registerComposer` remains a `() => void`.
- `web/src/pages/MobileJoin.tsx` `noteRef` becomes `useRef<HTMLTextAreaElement>(null)`.
- `web/src/pages/ConnectedWorkspace.tsx` has no composer ref.
- `web/src/pages/HomeHub.tsx` has no composer ref.
- `TextComposer` gets `onFilesPaste={handleFiles}` in `HomeHub`, `ConnectedWorkspace`, and `MobileJoin`.

---

## 2. Send Path

`web/src/hooks/useGhostRoom.ts`

- Import `normalizeTextPayload`, `isTextWithinBudget`.
- In `sendText`:
  1. `const value = normalizeTextPayload(text)`
  2. `if (!value) return false`
  3. If `!isTextWithinBudget(value)`, announce `ERR_NOTE_TOO_LONG` and return `false`.
  4. Keep the engine and peer checks.
  5. Send the normalized value, store the normalized value, and keep the existing behavior.
- Do not call `String.prototype.trim()` on the whole note after normalization.
- Keep the existing burn on read and TTL logic.
- Do not add a teleport event in this step.

---

## 3. Received Note Card

`web/src/components/room/TransferCard.tsx`

### 3.1 Text branch

- Remove the `shortenText` import and call.
- Compute `const lineCount = textLineCount(value)`.
- Compute `const canExpand = lineCount > 6 || value.length > 240`.
- Collapsed:
  ```tsx
  <p className="line-clamp-6 whitespace-pre-wrap break-words [tab-size:2] text-sm font-bold leading-snug text-brand-ink">
    {value}
  </p>
  ```
- Expanded:
  ```tsx
  <p className="whitespace-pre-wrap break-words [tab-size:2] text-sm font-bold leading-snug text-brand-ink">
    {value}
  </p>
  ```
- The toggle only renders when `canExpand`.
- `aria-expanded` stays on the toggle.
- The toggle label stays `Show full note` and `Show less`.
- Do not use `line-clamp` on the expanded paragraph.
- Keep `break-words` so a long URL cannot create horizontal scroll at 360px.
- A short note with new lines still renders formatted. Do not condition formatting on length.

### 3.2 URL detection

- Keep `const trimmed = value.trim()` for the `new URL` check only.
- Keep `http:` and `https:` only.
- A multi line note whose first line is a URL should still offer `Open` only if the whole trimmed value parses as one URL. Do not auto-link a URL inside a paragraph.

### 3.3 Copy

- `copyItem` already uses `item.text`. Confirm it copies the normalized text with new lines intact.
- Do not change the clipboard fallback.

---

## 4. Connection Failure Copy

`web/src/hooks/useGhostRoom.ts`

- `feedbackKeyForError`:
  - `INVALID_ROOM_CODE` and `ROOM_CODE_UNAVAILABLE` stay `ERR_ROOM_NOT_FOUND`.
  - `CONNECT_TIMEOUT` and `SIGNALING_ERROR` now return `ERR_LINK_BLOCKED` for both roles.
  - `ERR_PEER_DISCONNECTED` stays for a peer that leaves after a successful link.
- Do not show `ERR_LINK_BLOCKED` while a guest rejoin budget is still running or while an offline handshake is in progress. The existing gates stay.

`web/src/pages/ConnectedWorkspace.tsx`

- The existing `FeedbackCard` action stays `Reconnect`.
- Add a secondary quiet button below the card, only when `failure` exists and the room is not linked:
  - label `Use same Wi-Fi instead`
  - icon `Wifi`
  - calls `void room.activateOfflineDirect()` then `openScanner('join')`
- Add a `Connection help` disclosure below that, closed by default:
  - `Same Wi-Fi is the fastest route.`
  - `A VPN or office firewall can block the link. Try turning it off for a moment.`
- Do not add a relay promise.

`web/src/pages/MobileJoin.tsx`

- Keep the existing `Link Offline` button.
- Add the same disclosure. Do not duplicate a second offline button if one already renders.

Do not add a `peer:path` event, a path chip, or any TURN/ICE code.

---

## 5. Version And Changelog

- `web/package.json` version `0.19`.
- `web/package-lock.json` root version `0.19`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.19'`.
- `web/src/lib/changelog.ts` new top entry, date of completion, `isCurrent: true`.
- Previous entry loses `isCurrent`.
- Use the headline and items in the step brief section 6.
- Zero jargon. Do not mention textarea, clamp, TURN, STUN, ICE, NAT, WebRTC, or relay.

---

## 6. Manual Checks

1. Desktop fine pointer: type three lines with `Shift + Enter`, press `Enter`. The note sends and the field clears.
2. Mobile coarse pointer: type three lines with `Enter`, press Send. The note sends with the line breaks.
3. Paste a 20 line block with leading spaces, a tab, and a blank line into the composer. Send. The other screen shows six lines, then `Show full note` reveals the rest with the same layout. Copy returns the exact text.
4. Paste a screenshot while the composer is focused. It goes through `onFilesPaste`, not into the text.
5. Paste a screenshot while focus is on the page body. The existing global handler still works.
6. A 20 character note with one new line renders formatted without a `Show full note` button.
7. A 65,537 byte paste raises `ERR_NOTE_TOO_LONG` and keeps the text in the composer.
8. Disconnect one screen. The failure card says `That network is being shy`, not `Your other screen closed the page`.
9. Tap `Use same Wi-Fi instead`. The offline view and scanner open.
10. Same Wi-Fi direct connection still works exactly as before.

---

## 7. Definition Of Done

- [ ] Textarea composer with auto grow, Enter rules, and file paste.
- [ ] `sendText` normalizes and enforces the 64 KiB budget.
- [ ] Notes render formatted by default at every length.
- [ ] `line-clamp-6` collapsed, full pre-wrap expanded, tabs at size 2.
- [ ] `ERR_LINK_BLOCKED` replaces the wrong blame copy.
- [ ] Same Wi-Fi recovery action and two line help disclosure.
- [ ] No TURN, ICE, `peer:path`, or path chip code.
- [ ] Version `0.19` and changelog updated.
- [ ] No em dashes, no emojis, no raw transport strings.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.
- [ ] Completion notes appended to the step brief.
