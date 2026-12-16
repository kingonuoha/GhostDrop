# Step 17: v0.20 First Run Clarity, Pending Drop and Upload Ergonomics

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - ui-polish sections 1 and 2 landed - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - ui-polish visual review sections 3 to 7 landed - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - web sections 1 to 9 landed - 2026-12-13

## 1. Goal

Make the first screen answer one question: "What do I do now?"

The step also makes a file or note picked before linking feel alive: it is named, it waits on screen next to the QR, the QR visibly invites a scan, and the drop sends itself the moment the other screen joins.

Finally, copy and paste and drag and drop must be obvious on the upload card, and a file pasted while the note field is focused must still upload.

Version `0.19` to `0.20`. Zero new dependencies.

Read `plans/ux-connection-recovery-master-plan.md` sections 4, 6 and 8 first.

---

## 2. The Problem In The Current Code

`web/src/pages/HomeHub.tsx` does three things at once:

1. It always renders the pairing card and the full send card.
2. Picking a file or note before linking immediately calls `openRoom()`, so the pairing QR leaves the screen.
3. The waiting state is a single toast, not a visible queue.

`web/src/lib/pendingDrop.ts` is a one shot module variable with no notification. `ConnectedWorkspace` only reads it inside an effect that depends on `isLinked`. If a pending drop appears while the room is already linked, nothing sends it.

`web/src/components/room/DropZone.tsx` is a button around a hidden file input. The window level drop and paste handlers work, but the card does not say so and has no local drop highlight. `useClipboardPaste` skips a focused text field, so a screenshot pasted while the composer is focused is dropped.

---

## 3. State Model

Every screen that shows the hub or a room uses this decision table.

| State | Mobile lead | Send card | QR |
| :--- | :--- | :--- | :--- |
| Not linked, no pending | Pairing card | Collapsed behind one button | Normal |
| Not linked, pending exists | Pending card plus pairing card | Expanded, because the user just picked something | Pulsing ring |
| Linking in progress | Pairing card with `Linking up` | Collapsed unless pending | Pulsing ring while pending |
| Linked | Send card | Expanded | Hidden by navigation to the workspace |
| Failure | Failure card plus pairing recovery | Collapsed unless pending | Offline view if activated |

Desktop is allowed to show both cards at all times because it has the width. The hierarchy rule applies to mobile only.

---

## 4. Pending Drop Store

Rewrite `web/src/lib/pendingDrop.ts` as a small observable in memory store. No storage of any kind.

```ts
export interface PendingDrop {
  files: File[]
  text: string | null
  createdAt: number
}

export function subscribePendingDrop(listener: () => void): () => void
export function peekPendingDrop(): PendingDrop | null
export function stashPendingDrop(next: { files: File[]; text: string | null }): void
export function addPendingFiles(files: readonly File[]): void
export function setPendingText(text: string): void
export function removePendingFile(index: number): void
export function clearPendingDrop(): void
export function takePendingDrop(): PendingDrop | null
```

Rules:

1. Every mutation replaces the object, so `useSyncExternalStore` sees a new snapshot.
2. `createdAt` is set on the first item and kept until the slot is cleared.
3. Empty arrays and empty text collapse to `null`. An empty slot is `null`.
4. `takePendingDrop()` clears and notifies. It is the only consumer path.
5. No `localStorage`, `sessionStorage`, or IndexedDB. A reload loses the queue by design.
6. Add `web/src/hooks/usePendingDrop.ts`:
   ```ts
   export function usePendingDrop(): PendingDrop | null
   ```
   Use `useSyncExternalStore` with a stable `getSnapshot`.

Unit tests for the store are optional because it uses `File`, but the pure merge rules should be tested with `File` objects available in Node 22. If `File` is missing in the harness, skip the test and note it.

---

## 5. Hub Behavior

`web/src/pages/HomeHub.tsx`

1. Remove the immediate `openRoom()` from `handleFiles` and `handleNote` when not linked.
2. Not linked:
   - `stashPendingDrop({ files, text })`
   - do not navigate
   - the existing `useEffect` that navigates when `isLinked` still owns the handover
3. Linked:
   - send immediately, exactly as today
4. A note and a file can both be pending. The pending card shows both.
5. Add `data-tour="pairing"` on the pairing card wrapper and `data-tour="send"` on the send card wrapper. Step 18 uses them.
6. Pass `isWaitingForLink={Boolean(pending) && !isLinked}` to `RoomCodeCard`.
7. The send card gets a mobile collapse state:
   - `sendOpen` initial value is `isLinked || Boolean(pending)`
   - when `isLinked` becomes true, open it
   - when a pending item appears, open it
   - a compact mobile button reads `Pick something to send first` with a `Plus` icon and a one line helper
   - tapping it opens the full send card
   - a quiet `Hide` link closes it again
   - the full send card renders only when open on mobile, and always at `md` and up
8. The order on mobile when not linked:
   1. counter and H1 (unchanged)
   2. pending card, when one exists
   3. pairing card
   4. send card (collapsed by default)
   5. install card
9. The order on desktop stays the two column grid. The pending card spans the full width above the grid.

---

### 5.1 Room route pre-link staging

The hub is not the only place a drop can be picked before a link. The workspace and the mobile join page have the same note and file controls, and today they call `sendFiles` / `sendText` with no peer, which raises `ERR_PEER_DISCONNECTED` and blames a closed page.

Fix this in the same step:

1. `ConnectedWorkspace` and `MobileJoin` check `isLinked`.
2. Not linked: `handleFiles` calls `addPendingFiles`, and `handleNote` normalizes the text then calls `setPendingText`. Do not call the sender.
3. Linked: send immediately, exactly as today.
4. Both pages render `PendingDropCard` above the room content when `pending` exists and `!isLinked`.
5. Both pages mount `usePendingDropFlush`, so the queue sends when the link opens.
6. This removes the unlinked workspace `ERR_PEER_DISCONNECTED` path recorded as P3-1 in `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-report.md`.

---

## 6. Pending Drop Card

New `web/src/components/room/PendingDropCard.tsx`.

Props:

```ts
type PendingDropCardProps = {
  pending: PendingDrop
  isLinked: boolean
  onConnect: () => void
  onAddFiles: () => void
  onRemoveFile: (index: number) => void
  onClearText: () => void
  onCancel: () => void
  className?: string
}
```

Content:

1. Eyebrow: `Waiting to send`.
2. Title: `Your drop is ready` in `Laroka`.
3. Body when not linked: `It sends itself the moment your other screen joins.`
4. Body when linked: `Sending now...`
5. File list, maximum three rows:
   - `FileText` or `FileImage` icon
   - file name, truncated with a middle ellipsis if needed
   - file size from `formatFileSize`
   - a 44px remove button with `X` icon and `aria-label={`Remove ${name}`}`
   - a fourth row `and 3 more files`
6. Note preview:
   - formatted with `whitespace-pre-wrap` and `line-clamp-3`
   - a 44px remove button
7. Primary action when not linked: `Scan to connect` with `ScanLine`, calls `onConnect`.
8. Secondary: `Pick another file` with `Plus`, calls `onAddFiles`.
9. Tertiary quiet link: `Clear this drop`, calls `onCancel`.
10. A status pill with `Clock` icon: `Waiting for a connection`.
11. No `Sending...` spinner while not linked. The pill is enough.
12. The card uses `bg-brand-stone` or `bg-brand-surface` and a squiggle background at low opacity. The squiggle still draws only.

The card must not steal focus. It is a live region with `aria-live="polite"` on the status pill only, so a user who just added a file hears one update.

---

## 7. QR Pulse

`web/src/components/room/RoomCodeCard.tsx`

1. Add `isWaitingForLink?: boolean` to props.
2. When true, add `pending-qr-ring` to the QR panel wrapper in the online view and the offline view.
3. Add `web/src/index.css` keyframes:
   ```css
   @keyframes pending-qr-ring {
     0%, 100% { box-shadow: 0 0 0 0 rgba(30, 69, 251, 0); }
     50% { box-shadow: 0 0 0 6px rgba(30, 69, 251, 0.22); }
   }
   .pending-qr-ring { animation: pending-qr-ring 2.4s ease-in-out infinite; }
   @media (prefers-reduced-motion: reduce) {
     .pending-qr-ring { animation: none; box-shadow: 0 0 0 3px rgba(30, 69, 251, 0.22); }
   }
   ```
4. The pulse is a ring outside the QR. It is not a squiggly line, so D-006 is unaffected.
5. Do not pulse the whole card, the room code text, or the send button.
6. The ring must not overlap the QR quiet zone. Use padding on the wrapper.

---

## 8. Auto Send

Add `web/src/hooks/usePendingDropFlush.ts`:

```ts
export function usePendingDropFlush(options: {
  isLinked: boolean
  sendFiles: (files: readonly File[]) => Promise<number>
  sendText: (text: string) => Promise<boolean>
}): void
```

Rules:

1. Subscribe to the pending store with `usePendingDrop`.
2. When `isLinked` is false, do nothing.
3. Guard with a `useRef` so a second effect run cannot flush twice.
4. `takePendingDrop()` before sending. A single consumer wins.
5. Send files first, then the note.
6. Collect per file results through the new `onFileResult` option. Re-stash exactly the files that failed, never the ones that landed. If `sendFiles` returns 0 and no result callback fired, re-stash all files. Do not re-stash a note that was already sent successfully.
7. If `sendText` returns false, re-stash the note.
8. Do not announce success here. `sendFiles` and `sendText` already raise their own toasts.
9. Mount the hook in `ConnectedWorkspace` and `MobileJoin`.
10. Remove the old one shot effect in `ConnectedWorkspace` that calls `takePendingDrop` directly.

Edge cases:

- The hub auto-navigates to the workspace when linked. The hook there flushes.
- A share intake on a room route stages a drop while the room is already linked. The hook sees the new snapshot and flushes.
- A drop picked while linked on the hub sends immediately through `sendFiles`, so it never enters the store.

---

## 9. Upload Ergonomics

### 9.1 `DropZone`

1. Add local drag state: `idle`, `over`.
2. Handlers on the outer `div`:
   - `onDragEnter`, `onDragOver`: if `dataTransfer.types` includes `Files`, `preventDefault()` and `stopPropagation()`, set `over`.
   - `onDragLeave`: decrement a depth ref and clear at zero.
   - `onDrop`: `preventDefault()`, `stopPropagation()`, reset, read `dataTransfer.files`, call `onFiles`.
3. Local drop must stop propagation so the window handler does not send the same files twice.
4. The `over` state changes the border to `border-brand-lime` and the background to `bg-white/20`.
5. Add a visible paste hint under the helper:
   - icon `ClipboardPaste`
   - label `Paste works too`
   - hidden below `md`, because a phone keyboard file paste is rare
6. Keep the whole card a button target. A drop on the inner button must not trigger a click.
7. Keep the file input `multiple`.

### 9.2 Copy deck

Add:

```ts
export const DROPZONE_PASTE_HINT = 'Paste works too'
export const DROPZONE_OVER_LABEL = 'Drop it right here'
```

Use `DROPZONE_OVER_LABEL` as the helper while `over` is true. It replaces `Or drag files right here` only during the drag.

### 9.3 Composer file paste

Step 16 already adds `onFilesPaste` to `TextComposer`. Confirm that `HomeHub`, `ConnectedWorkspace`, and `MobileJoin` pass it. If any page missed it, wire it here.

---

## 10. Version And Changelog

- `web/package.json` version `0.20`.
- `web/package-lock.json` root version `0.20`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.20'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Headline: `One clear first step, and files that wait for you.`
- Items:
  - `A clearer first screen` / `GhostDrop now shows the one thing to do first.`
  - `Drop it before you link` / `Pick a photo or note early. It waits on screen and sends itself when your other screen joins.`
  - `Paste and drop anywhere` / `Paste a screenshot or drag files onto the card.`
- No jargon.
- After QA PASS, the orchestrator updates the baseline version in `AGENTS.md` section 5 and the step status in `docs/07-build-order.md`. The specialist does not edit `AGENTS.md`.

---

## 11. Ownership And Order

1. `@ghostdrop-ui-polish`: copy constants and docs rows for the pending card, drop hints, and first run labels. Visual review of the pending card and QR ring.
2. `@ghostdrop-web`: store, hook, hub, pending card, QR pulse prop, auto send, drop zone, version and changelog.
3. `@ghostdrop-qa`: first run, pending, auto send, upload matrix, regression.

The pending card is new UI. It must be reviewed by `@ghostdrop-ui-polish` before QA signs the step.

---

## 12. Acceptance

- [ ] A first time mobile visitor at 360px sees the pairing card as the only primary action.
- [ ] The send card is reachable in one tap and is not deleted.
- [ ] Picking a file before linking keeps the user on the hub and shows the pending card.
- [ ] The QR ring pulses only while a pending drop waits and reduced motion disables the pulse.
- [ ] The pending card names the files and the note, and allows removal.
- [ ] A peer joining auto navigates and sends the queue exactly once.
- [ ] A drop that appears while already linked flushes without a reload.
- [ ] A note or file picked on `/room/*` or `/join` before the link stages in the pending card, not an `ERR_PEER_DISCONNECTED` toast.
- [ ] A file pasted while the composer is focused uploads.
- [ ] A file dropped on the card uploads once, not twice.
- [ ] The window level drop still works outside the card.
- [ ] No pending content is written to storage.
- [ ] Version `0.20` and changelog updated.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.

---

## 13. Risks

1. **Auto send can surprise.** The user picked the file and asked for it to send when connected, so auto send is the requested behavior. The pending card must say so before it happens.
2. **Double send.** The store take is atomic, but a page remount plus a re-stash can re-send. The flush ref and the take guard must be tested.
3. **Mobile card height.** The pending card plus pairing plus collapsed send can still be tall. Keep the pending card compact: three file rows maximum, three note lines maximum.
4. **Pulse accessibility.** The ring must stop under reduced motion and must not be the only signal. The status pill carries the words.
5. **Drag event depth.** Nested drag enter and leave fire often. Use a depth counter like `useFileDropTarget` and reset on drop and drag end.

---

## 14. Completion Notes

### 14.1 `@ghostdrop-ui-polish` sections 1 and 2 (copy deck and docs rows)

Scope run: section 1 (copy deck keys) and section 2 (docs update) of `ui-polish-task.md`. Section 3 to 7 (pending card, QR pulse, compact send card, upload card visual review) is NOT run yet, because `@ghostdrop-web` has not landed `PendingDropCard.tsx`, the compact send card, the QR ring prop, or the `DropZone` hints.

Files changed:

1. `web/src/lib/copyDeck.ts` - one new block appended after `COMPOSER_HINT`, with a header comment naming `docs/02-brand-persona-and-copy.md` section 2.4 and D-026. Exports added, exact strings:
   - `PENDING_EYEBROW = 'Waiting to send'`
   - `PENDING_TITLE = 'Your drop is ready'`
   - `PENDING_BODY_WAITING = 'It sends itself the moment your other screen joins.'`
   - `PENDING_BODY_SENDING = 'Sending now...'`
   - `PENDING_STATUS_WAITING = 'Waiting for a connection'`
   - `PENDING_STATUS_SENDING = 'Sending now...'`
   - `PENDING_CONNECT_CTA = 'Scan to connect'`
   - `PENDING_ADD_CTA = 'Pick another file'`
   - `PENDING_CLEAR_CTA = 'Clear this drop'`
   - `PENDING_MORE_FILES = 'and {count} more files'`
   - `SEND_CARD_COLLAPSED_TITLE = 'Pick something to send first'`
   - `SEND_CARD_COLLAPSED_BODY = 'It waits here until your other screen joins.'`
   - `SEND_CARD_HIDE_CTA = 'Hide'`
   - `DROPZONE_PASTE_HINT = 'Paste works too'`
   - `DROPZONE_OVER_LABEL = 'Drop it right here'`
   - `pendingMoreFilesLabel(count: number): string` returns `and 1 more file` at `count <= 1` and `and N more files` above that.
2. `docs/02-brand-persona-and-copy.md` - section 2.4 already carried 14 of the 15 rows byte for byte, so only two edits were made:
   - Added the missing `PENDING_MORE_FILES` row (`and {count} more files`) after `PENDING_CLEAR_CTA`.
   - Added first run rules 6 and 7: the `{count}` template must render through `pendingMoreFilesLabel` so one extra file reads `and 1 more file`, and waiting is never an error or a celebration (no exclamation mark, no warning red, no spinner).
   - Section 2 `Dropzone Helper` row now notes that `Drop it right here` replaces it only during a drag, with the desktop only `Paste works too` hint beneath it, cross referenced to 2.4. No row was duplicated.

Verification:

- All 15 key values compared programmatically between `copyDeck.ts` and the docs table: 15 of 15 match byte for byte.
- Banned word scan on the new strings (`queue`, `buffer`, `observer`, `state`, `flush`, `socket`, `protocol`, `TURN`, `STUN`, `ICE`, `NAT`, `relay`, `candidate`, `WebRTC`, `P2P`): zero hits.
- Zero em dashes, zero en dashes, zero emojis in the new block. `Sending now...` uses three periods, not an ellipsis character.
- `PENDING_STATUS_WAITING` is 24 characters and is not shortened, so the `Waiting to link` fallback in the task file was not needed.
- From `web/`: `npm run type-check` exit `0`, `npm run lint` exit `0`.

Still open for this agent:

- Sections 3 to 7 of `ui-polish-task.md`: pending card at 360px, 768px, 1024px and 1440px, QR ring pulse with and without reduced motion, compact send card on mobile and its absence on desktop, and the drop highlight plus paste hint. Blocked on `@ghostdrop-web` landing those components.

### 14.2 `@ghostdrop-web` sections 1 to 9 (store, hub, pending card, auto send, upload card, version)

Scope run: every item in `web-task.md` sections 1 to 7. Nothing in section 8 (manual checks) was executed, because those need two real screens.

Files changed (14):

1. `web/src/lib/pendingDrop.ts` - rewritten as the observable in memory store. `PendingDrop` now carries `createdAt`. Adds `subscribePendingDrop`, `peekPendingDrop`, `stashPendingDrop`, `addPendingFiles`, `setPendingText`, `removePendingFile`, `clearPendingDrop`, `takePendingDrop`. Every mutation replaces the snapshot object and notifies. No storage import of any kind.
2. `web/src/hooks/usePendingDrop.ts` - new. `useSyncExternalStore` with the module snapshot as both the client and server snapshot.
3. `web/src/hooks/usePendingDropFlush.ts` - new. Atomic take, files then note, per file results, exact re-stash, automatic attempt cap of 2, and a content guard so the same queue is never auto retried in a loop.
4. `web/src/components/room/PendingDropCard.tsx` - new. Eyebrow, `Laroka` title, body, status pill as the only live region, three file rows with icon, size, `title` and 44px remove button, `and N more files` fold, note preview with `whitespace-pre-wrap line-clamp-3 [tab-size:2]`, `Scan to connect`, `Pick another file`, quiet `Clear this drop`, low opacity single loop squiggle, Warm Stone card.
5. `web/src/components/room/DropZone.tsx` - local drag enter, over, leave (depth ref), drop and drag end, all with `stopPropagation` so the window path never sends the same files twice. Lime border and `bg-white/20` plus `Drop it right here` while over. Desktop only `Paste works too` hint. Picker, `multiple` input and helper default unchanged.
6. `web/src/components/room/RoomCodeCard.tsx` - new `isWaitingForLink` prop, applied as `pending-qr-ring` on the QR panel wrapper in both the online and the offline view. The offline panel also caps at `min(272px, 100% - 12px)` so the halo has room at 360px. No other content changed.
7. `web/src/index.css` - `pending-qr-ring` keyframes (2.4s, 0 to 6px Cobalt halo, `var(--shadow-card)` kept), base class, and a reduced motion override that holds a static 3px halo.
8. `web/src/hooks/useGhostRoom.ts` - `GhostSendOptions.onFileResult` added and called on success, on the every transport failed path and in the catch. Throw inside the callback is swallowed. Return value unchanged.
9. `web/src/pages/HomeHub.tsx` - no navigation on a pre link pick. `usePendingDrop`, `sendOpen`, hub root hidden multiple file input, `PendingDropCard` above the grid, `data-tour` anchors `pairing`, `send` and `ttl`, `isWaitingForLink`, mobile compact `Pick something to send first` card with `aria-expanded` and `aria-controls`, quiet mobile `Hide`, always full card at `md` and up, and a registered composer that opens the card and focuses the note field.
10. `web/src/pages/ConnectedWorkspace.tsx` - pre link `addPendingFiles` and normalized `setPendingText`, `PendingDropCard` above the bridge when pending and not linked, `usePendingDropFlush` mounted, old one shot `takePendingDrop` effect removed, composer registered, note `inputRef` wired.
11. `web/src/pages/MobileJoin.tsx` - same staging and flush, `PendingDropCard` above the send card, note `inputRef` and the existing composer registration kept.
12. `web/src/components/nav/MobileBottomDock.tsx` - comment only: `/` and `/room` must register a composer, so the `navigate('/')` fallback is only for routes with no composer.
13. `web/package.json` and `web/package-lock.json` - `0.20` in both the root and the `packages[""]` entry.
14. `web/src/lib/constants.ts` - `APP_VERSION = '0.20'`. `web/src/lib/changelog.ts` - new top entry `0.20` with `isCurrent: true`, `13 Dec 2026, 10:35 PM`, headline `One clear first step, and files that wait for you.` and the three brief items. `0.19` lost `isCurrent`.

Deviations, each deliberate:

1. The hub stages files with `addPendingFiles`, not `stashPendingDrop({ files, text: null })` as the task snippet shows. The literal stash would erase a note that is already waiting, which breaks acceptance 5 (a note and a file both show). `addPendingFiles` appends and dedupes by name, size and last modified.
2. The flush loop guard is a content signature, not a bare `createdAt` compare. `createdAt` is kept while the slot stays occupied, as brief section 4 rule 2 asks, so a bare compare would also block the intended second attempt after a partial success. Identical content is never retried automatically (the `failedOnce` behaviour), a re-stash of the remainder gets at most one more attempt, and the hard cap is 2 automatic attempts per link. Both documented in the hook header.
3. Files the sender never reports are treated as failed and re-stashed, including when `sendFiles` throws before it can report every file. That is brief section 8 rule 6.
4. `data-tour="ttl"` was added on the cleanup timer block in addition to the `pairing` and `send` anchors the task names, so step 18 has all three hub steps.
5. The QR keyframes carry `var(--shadow-card)` in the same `box-shadow`, so the QR panel keeps its soft shadow while the halo breathes instead of losing it at the 0 and 100 percent keyframes.
6. The offline QR panel now caps at `min(272px, 100% - 12px)` so the 6px halo has room at 360px and is never clipped by the card's `overflow-hidden`. The online panel at `max-w-[212px]` already had room. No card radius, padding or `overflow-hidden` changed.
7. No pending store unit test was added. The zero dependency harness only compiles the files listed in `web/tsconfig.test.json`, and `pendingDrop.ts` is not one of them, so a test would mean changing the harness in a task that does not own it. Node 22 does provide `File`, so the test is possible later. The merge rules are covered by the manual checks in `web-task.md` section 8.

Hard scope guard, confirmed:

- No TURN, no `/api/turn`, no `iceConfig.ts`, no `peer:path`, no path chip. A scan of `web/src` for `peer:path`, `iceConfig` and `/api/turn` returns zero matches.
- Zero new dependencies. `web/package.json` dependency and devDependency lists are unchanged and the whole batch touched no `node_modules` entry.
- `web/src/types/protocol.ts`, `web/src/lib/p2p/fileStreamer.ts`, `web/src/lib/p2p/chunkReceiver.ts` and `web/src/sw.ts` are unchanged.
- Zero em dashes, zero en dashes, zero emojis and zero raw transport strings in every touched file. The only user facing strings the new card adds beyond the copy deck are `Remove <file name>` and `Remove this note`, both `aria-label` values.
- `any` is not used anywhere in the new or changed code.
- No authored document was written through a shell command.

Commands, from `web/`, all exit `0`:

| Command | Exit | Result |
| :--- | :--- | :--- |
| `npm test` | `0` | 43 tests, 43 pass, 0 fail |
| `npm run type-check` | `0` | `tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.sw.json` all clean |
| `npm run lint` | `0` | no findings |
| `npm run build` | `0` | client bundle, PWA precache 18 entries and `dist/sw.js` written |

Manual checks still needed (the section 8 matrix, all two screen checks):

1. Clear `localStorage`, open `/` at 360px: the pairing card is the only primary action and the send card is the compact button.
2. Tap the compact button, then `Hide`: the full card opens and closes.
3. Pick a 2MB image before linking: the pending card appears, the QR ring pulses and the blue card stays open.
4. Scan with a second device: the hub hands over to the room and the file sends once, with no second send after a remount.
5. Add a note and a file, then remove the note: only the file sends.
6. While linked, share a photo into the app: the flush hook sends it with no reload.
7. Drag a file over the upload card: lime border, `Drop it right here`, and exactly one transfer on drop.
8. Drag a file over the page outside the card: the window overlay still works.
9. Paste a screenshot with the note field focused, then with the page body focused: both upload.
10. Reduced motion: the QR ring is a static halo and the status pill still says waiting.
11. Desktop at 1024px: both cards show, with no compact card and no `Hide`.

Still open for `@ghostdrop-ui-polish`: sections 3 to 7 of `ui-polish-task.md` are no longer blocked, because `PendingDropCard.tsx`, the compact send card, the `isWaitingForLink` ring and the `DropZone` hints are all landed.

### 14.3 `@ghostdrop-ui-polish` visual review of sections 3 to 7

Reviewed: `PendingDropCard.tsx`, `HomeHub.tsx`, `RoomCodeCard.tsx`, `DropZone.tsx`, `ConnectedWorkspace.tsx`, `MobileJoin.tsx`, `index.css`. Two files changed.

1. `web/src/components/room/PendingDropCard.tsx`
   - Short viewport fold, per task 3.1: a `(max-height: 640px)` media query subscription folds the card to two file rows and a two line note. `and N more files` counts the folded row, so the label stays honest. The task file names `560px`; the query is `640px` because 560 would never match the 640px tall viewport the fold check runs at.
   - Status pill: added `shrink-0`, so at 360px it drops below the title instead of compressing or wrapping inside its own pill.
   - File and note remove buttons: hover and focus now use the neutral `bg-brand-line` with the coral error token as the icon colour only, per task 3.3. Before, hover painted a pink error tint behind the icon, which read as a filled danger button.
   - `Clear this drop` also underlines and darkens on `focus-visible`, not hover only.
2. `web/src/pages/HomeHub.tsx`
   - Compact send card: the tapped button unmounts as the full card appears, so focus now lands on the expanded card (`tabIndex={-1}`, `focus({ preventScroll: true })`) instead of dropping to the page top. No scroll, no route change. The section keeps the global focus ring, so a keyboard reader sees where focus went.

No change needed, each checked against the task file:

- QR ring: 6px Cobalt halo on the QR wrapper, 2.4s `ease-in-out`, static 3px halo under reduced motion, no transform on the QR SVG. The 6px spread fits inside the 24px mobile and 32px desktop card padding, and the offline panel keeps 6px per side, so `overflow-hidden` cannot clip it. The halo is a `box-shadow`, so there is no separate ring element to mark `aria-hidden`; the QR SVG keeps its `title`.
- Upload card: `border-brand-lime` plus `bg-white/20` while over, only the helper span swaps to `Drop it right here`, paste hint is `hidden md:inline-flex`, so nothing changes height at 360px.
- Compact send card: `md:hidden`, and the Cobalt card carries `md:flex` even when `sendOpen` is false, so desktop never shows the compact card or `Hide`.
- Live regions: only the status pill is `aria-live="polite"`.
- Focus and targets: the global `:focus-visible` rule in `index.css` covers every button, `DropZone` adds its own white outline, and the primary is 48px while removes, add and clear are 44px.

Verified statically:

- 360px math: 288px card inner width (360 minus 32 page padding minus 40 card padding). A 44px remove, a 40px tile, 12px gaps and a truncating name column fit with no horizontal scroll, and the 24 character status pill wraps to its own line.
- Keyboard order matches task 7: file removes, note remove, `Scan to connect`, `Pick another file`, `Clear this drop`.
- Zero em dashes, zero en dashes, zero emojis in the changed files.

Could not verify without a real viewport:

1. The exact wrap of `Your drop is ready` and the status pill at 360, 768, 1024 and 1440.
2. The 640px tall fold. Estimated pending card height with one file and a short note is about 350px, which keeps the pairing card top on screen, but three files plus a three line note still runs past the fold. The folded variant above is the documented mitigation and needs a real 360x640 device to confirm.
3. Task 3.2 desktop budget: `220px` is not reachable while keeping three 40px icon tile rows, because the rows and their gaps alone are 184px before the header and note. Estimated height at `lg` is about 400px. Recommend accepting the taller card or dropping to two rows at desktop, as an owner call.
4. Whether the 6px halo reads as a focus ring in a real browser, and whether the pulse is smooth on a low end phone, since it animates `box-shadow` and repaints the QR panel each frame.
5. The real drag highlight colour and that a drop fires exactly once, which needs a pointer and a second screen.

Commands from `web/`, all exit `0`: `npm run type-check`, `npm run lint`, `npm run build`.
