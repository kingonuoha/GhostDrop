# Step 17: Web Task - Pending Drop Store, Hub Hierarchy, Auto Send and Upload Ergonomics

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-web`

## Workspace Target

`web/`

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-006, D-008, D-009, D-016, D-023
- `docs/01-wireframe-and-pages.md` screens 1 and 3
- `docs/02-brand-persona-and-copy.md` sections 2, 3 and 4
- `docs/05-motion-spec.md`
- `docs/tokens/tokens.css`
- `plans/ux-connection-recovery-master-plan.md` sections 4, 6, 8
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/ui-polish-task.md`
- `web/src/pages/HomeHub.tsx`
- `web/src/pages/ConnectedWorkspace.tsx`
- `web/src/pages/MobileJoin.tsx`
- `web/src/lib/pendingDrop.ts`
- `web/src/components/room/RoomCodeCard.tsx`
- `web/src/components/room/DropZone.tsx`
- `web/src/hooks/useFileDropTarget.ts`
- `web/src/hooks/useClipboardPaste.ts`

## Objective

1. Replace the one shot pending drop with an observable in memory store.
2. Keep the user on the hub with a visible pending card and a pulsing QR until the link exists.
3. Auto send the queue exactly once when a peer joins, including when the drop appears after the link.
4. Collapse the send card on mobile until the user needs it.
5. Make paste and drag and drop obvious and reliable on the upload card.
6. Ship version `0.20` and a grandma-friendly changelog entry.

Do not change the wire protocol, the text normalization helper, or the 16 KiB chunk rule. Cross network relay is deferred, so do not add TURN or ICE code here.

---

## 1. Pending Store

### 1.1 `web/src/lib/pendingDrop.ts`

Replace the old two function module with the API in the brief. Implementation notes:

```ts
export interface PendingDrop {
  files: File[]
  text: string | null
  createdAt: number
}

let pending: PendingDrop | null = null
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) listener()
}

function snapshot(files: readonly File[], text: string | null, createdAt?: number): PendingDrop | null {
  if (files.length === 0 && !text) return null
  return {
    files: [...files],
    text,
    createdAt: createdAt ?? Date.now(),
  }
}
```

- `subscribePendingDrop` adds and returns an unsubscribe.
- `peekPendingDrop` returns the current object. Do not clone on every call, because `useSyncExternalStore` needs a stable reference between mutations.
- `stashPendingDrop` replaces the slot. It accepts an empty pair and clears the slot.
- `addPendingFiles` appends and deduplicates by `name`, `size`, and `lastModified`. Do not deduplicate by name alone.
- `setPendingText` replaces the note. An empty or whitespace only value clears the note.
- `removePendingFile` removes by index and notifies.
- `clearPendingDrop` clears and notifies.
- `takePendingDrop` captures, clears, notifies, and returns the captured object.
- Every mutation replaces the object. Never mutate `pending` in place.
- No storage API is imported in this file.

### 1.2 `web/src/hooks/usePendingDrop.ts`

```ts
import { useSyncExternalStore } from 'react'
import { peekPendingDrop, subscribePendingDrop } from '../lib/pendingDrop'
import type { PendingDrop } from '../lib/pendingDrop'

export function usePendingDrop(): PendingDrop | null {
  return useSyncExternalStore(subscribePendingDrop, peekPendingDrop, peekPendingDrop)
}
```

The third argument is the server snapshot. It returns the same module value, which is `null` in a server render.

---

## 2. Hub

`web/src/pages/HomeHub.tsx`

### 2.1 State

- `const pending = usePendingDrop()`
- `const [sendOpen, setSendOpen] = useState(isLinked || Boolean(pending))`
- `const sendSectionRef = useRef<HTMLDivElement>(null)`

Effects:

- When `isLinked` becomes true, `setSendOpen(true)`.
- When `pending` becomes non null, `setSendOpen(true)`.

Do not auto scroll. The pending card sits above the send card, so the user sees it.

### 2.2 File and note handlers

```ts
const handleFiles = useCallback((files: File[]) => {
  if (files.length === 0 || !roomCode) return
  if (isLinked) {
    void sendFiles(files)
    return
  }
  stashPendingDrop({ files, text: null })
}, [isLinked, roomCode, sendFiles])
```

For a note:

```ts
const handleNote = useCallback(async (text: string): Promise<boolean> => {
  if (!roomCode) return false
  if (isLinked) return sendText(text)
  setPendingText(text)
  return true
}, [isLinked, roomCode, sendText])
```

Rules:

- Do not call `openRoom()` from either handler when not linked.
- Keep the `useEffect` that calls `openRoom()` when `isLinked`.
- If a note already exists, replace it. Do not append.
- If files are already pending, a note is added beside them.
- A picker open must remain usable after a pending item exists.

### 2.3 Layout

- The existing two column grid stays at `md` and up.
- Add the pending card above the grid, full width, only when `pending` exists.
- Add `data-tour="pairing"` to the `RoomCodeCard` wrapper or directly on its section.
- Add `data-tour="send"` to the send section.
- Pass `isWaitingForLink={Boolean(pending) && !isLinked}` to `RoomCodeCard`.
- Pass `onConnect={() => openScanner('join')}`, `onAddFiles={() => pendingFileInputRef.current?.click()}`, and the store handlers to `PendingDropCard`.
- Always render a hidden `<input type="file" multiple ref={pendingFileInputRef} onChange={...} />` at the hub root, outside the collapsible send card. The compact and expanded send card may be unmounted on mobile, so the pending card must never depend on `fileInputRef` from the collapsed card. Reuse the same `handleChange` logic as `DropZone` and reset the input value after a pick.
- On mobile when not linked and `sendOpen` is false, do not render the full blue send card. Render a compact button card:
  - `bg-brand-stone` or `bg-brand-surface`
  - `Plus` icon in a lime circle
  - title `Pick something to send first`
  - helper `It waits here until your other screen joins.`
  - `aria-expanded={false}` and `aria-controls="hub-send-card"`
- When `sendOpen` is true, render the existing full send card with `id="hub-send-card"`.
- On mobile when not linked and `sendOpen` is true, add a quiet `Hide` button at the bottom of the blue card that sets `sendOpen(false)`. It must be 44px and must not look like a primary action.
- At `md` and up, the full send card always renders and no compact card or Hide button exists.

### 2.4 Pending clear

- `onCancel` calls `clearPendingDrop()`.
- `onRemoveFile` calls `removePendingFile(index)`.
- `onClearText` calls `setPendingText('')`.

### 2.5 Mobile dock Send tab

The dock's Send tab currently calls `focusComposer()` and falls back to `navigate('/')`. `HomeHub` and `ConnectedWorkspace` do not register a composer, so on a room route the fallback can navigate a guest to the hub and change the session role. Fix it in this step.

- `HomeHub`:
  - Add `const noteRef = useRef<HTMLTextAreaElement>(null)`.
  - Pass `inputRef={noteRef}` to `TextComposer`.
  - Register a handler through `useShell().registerComposer`:
    1. `setSendOpen(true)`
    2. `requestAnimationFrame(() => { noteRef.current?.scrollIntoView({ block: 'center' }); noteRef.current?.focus({ preventScroll: true }) })`
  - Clean up the registration on unmount.
- `ConnectedWorkspace`:
  - Add `const noteRef = useRef<HTMLTextAreaElement>(null)`.
  - Pass `inputRef={noteRef}` to `TextComposer`.
  - Register a handler that scrolls and focuses the textarea.
- `MobileJoin` already registers. Leave it.
- `MobileBottomDock` keeps the `navigate('/')` fallback only for routes with no composer, such as `/how-it-works`. Add a comment that `/` and `/room` must register, so the fallback is never reached there.
- Do not change the dock tab labels or the 3 tab rule.

---

## 3. Pending Card

Create `web/src/components/room/PendingDropCard.tsx` with the props from the brief.

Structure:

```tsx
<section aria-labelledby="pending-drop-title" className="relative overflow-hidden rounded-[32px] border border-brand-line bg-brand-stone p-5 shadow-soft md:p-6">
  <SquiggleCardBg tone="cobalt" variant="single-loop" opacity={0.06} placement="bottom-right" />
  <div className="relative flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
      <p className="type-eyebrow text-brand-ink-muted">Waiting to send</p>
      <h2 id="pending-drop-title" className="type-h2 mt-1">Your drop is ready</h2>
      <p className="mt-1 text-sm font-semibold text-brand-ink-muted">{body}</p>
    </div>
    <span aria-live="polite" className="inline-flex min-h-[32px] items-center gap-2 rounded-full ...">
      <Clock size={14} />
      {isLinked ? 'Sending now...' : 'Waiting for a connection'}
    </span>
  </div>
  {/* file rows, note preview, actions */}
</section>
```

Rules:

- File rows use a `<ul>` and `<li>`.
- Each remove button is `type="button"`, 44px, `aria-label` names the file.
- File names use `truncate` and `title` with the full name.
- A note preview uses `whitespace-pre-wrap line-clamp-3 [tab-size:2]`.
- Primary `Scan to connect` only when `isLinked` is false.
- When `isLinked` is true, the primary action becomes a disabled-looking status row, not a button. The flush is already running.
- `Pick another file` calls `onAddFiles`.
- `Clear this drop` is a quiet text button.
- Use `formatFileSize` from `web/src/lib/format.ts`.
- No emojis, no em dashes.

---

## 4. Auto Send Hook

### 4.1 Per file result callback

Before writing the hook, add a small reliable result path to the existing sender:

`web/src/hooks/useGhostRoom.ts`

- Extend `GhostSendOptions`:
  ```ts
  export type GhostSendOptions = {
    dropAndNuke?: boolean
    onFileResult?: (file: File, ok: boolean) => void
  }
  ```
- In the `sendFiles` loop, call `sendOptions.onFileResult?.(file, true)` after a file succeeds and `sendOptions.onFileResult?.(file, false)` in the failure paths, including the catch.
- Do not change the number return value. Existing callers keep working.
- A callback that throws must not break the send loop. Wrap it in try/catch and ignore the throw.

This removes the guesswork from re-staging a partially sent batch.

### 4.2 Hook

Create `web/src/hooks/usePendingDropFlush.ts`.

```ts
import { useEffect, useRef } from 'react'
import { stashPendingDrop, takePendingDrop } from '../lib/pendingDrop'
import { usePendingDrop } from './usePendingDrop'

export function usePendingDropFlush(options: {
  isLinked: boolean
  sendFiles: (
    files: readonly File[],
    sendOptions?: { onFileResult?: (file: File, ok: boolean) => void },
  ) => Promise<number>
  sendText: (text: string) => Promise<boolean>
}): void {
  const pending = usePendingDrop()
  const flushingRef = useRef(false)
  const attemptsRef = useRef(0)

  useEffect(() => {
    if (!pending) attemptsRef.current = 0
  }, [pending])

  useEffect(() => {
    if (!options.isLinked || flushingRef.current) return
    if (!pending) return
    if (attemptsRef.current >= 2) return

    attemptsRef.current += 1
    flushingRef.current = true
    const captured = takePendingDrop()
    if (!captured) {
      flushingRef.current = false
      return
    }

    void (async () => {
      try {
        const failedFiles: File[] = []
        if (captured.files.length > 0) {
          await options.sendFiles(captured.files, {
            onFileResult: (file, ok) => {
              if (!ok) failedFiles.push(file)
            },
          })
        }
        if (failedFiles.length > 0) {
          stashPendingDrop({ files: failedFiles, text: null })
        }

        if (captured.text) {
          const sentText = await options.sendText(captured.text)
          if (!sentText) stashPendingDrop({ files: [], text: captured.text })
        }
      } finally {
        flushingRef.current = false
      }
    })()
  }, [options.isLinked, options.sendFiles, options.sendText, pending])
}
```

Important:

- The callback collects exactly the files that failed, so a partial batch never loses or duplicates a file. If `sendFiles` throws before it can call the callback for every item, treat the remaining files as failed and re-stage them.
- The `attemptsRef` cap stops a failed channel from becoming a tight retry loop. After two automatic attempts, the pending card stays with `Clear this drop` so the user can try again deliberately.
- If a re-stash happens, the effect sees a new snapshot and may immediately retry while still linked. Add a `failedOnceRef` guard per snapshot to avoid a tight retry loop. A simple guard: store the last failed `createdAt` and do not retry it automatically. The user can remove or re-add. Document.
- A successful flush leaves the slot empty.
- Mount the hook in `ConnectedWorkspace` and `MobileJoin` after the room context is available.
- Remove the old effect in `ConnectedWorkspace` lines 79 to 86.

---

## 5. QR Pulse

`web/src/components/room/RoomCodeCard.tsx`

- Add `isWaitingForLink?: boolean`.
- Apply `pending-qr-ring` to the QR wrapper in both the online and offline view.
- Add the keyframes and reduced motion override to `web/src/index.css`.
- Keep the quiet offline link and all existing content unchanged.
- Do not animate the QR itself. The SVG must stay still so a camera can lock on. Only the outer ring pulses.

---

### 5.1 Room route pre-link staging

`web/src/pages/ConnectedWorkspace.tsx` and `web/src/pages/MobileJoin.tsx`

1. Import `addPendingFiles`, `setPendingText`, `usePendingDrop`, `PendingDropCard`, and `normalizeTextPayload`.
2. `handleFiles`:
   - If `!isLinked`, call `addPendingFiles(files)` and return.
   - If `isLinked`, keep the existing `sendFiles` call.
3. `handleNote`:
   - If `!isLinked`, compute `const value = normalizeTextPayload(text)`, call `setPendingText(value)` when it is non-empty, and return `true`.
   - If `isLinked`, keep the existing `sendText` call.
4. Render `PendingDropCard` above `ConnectionBridge` / above the send card when `pending && !isLinked`.
   - `onConnect={() => openScanner('join')}`
   - `onAddFiles={() => fileInputRef.current?.click()}`
   - `onRemoveFile={removePendingFile}`
   - `onClearText={() => setPendingText('')}`
   - `onCancel={clearPendingDrop}`
5. Mount `usePendingDropFlush` in both pages. It already owns the auto send.
6. Remove the old `takePendingDrop` effect in `ConnectedWorkspace` if it is still present. `usePendingDropFlush` replaces it.
7. This removes the unlinked workspace `ERR_PEER_DISCONNECTED` path from step 16 P3-1.

The pending card component itself is defined in section 3. Do not duplicate it.

---

## 6. Upload Card

`web/src/components/room/DropZone.tsx`

### 6.1 Local drag

Add `const [over, setOver] = useState(false)` and a `depthRef`.

Handlers on the outer `div`:

```ts
const carriesFiles = (event: React.DragEvent) => Array.from(event.dataTransfer.types).includes('Files')

const handleEnter = (event: React.DragEvent) => {
  if (!carriesFiles(event)) return
  event.preventDefault()
  event.stopPropagation()
  depthRef.current += 1
  setOver(true)
}

const handleOver = (event: React.DragEvent) => {
  if (!carriesFiles(event)) return
  event.preventDefault()
  event.stopPropagation()
  event.dataTransfer.dropEffect = 'copy'
}

const handleLeave = (event: React.DragEvent) => {
  if (!carriesFiles(event)) return
  event.stopPropagation()
  depthRef.current = Math.max(0, depthRef.current - 1)
  if (depthRef.current === 0) setOver(false)
}

const handleDrop = (event: React.DragEvent) => {
  if (!carriesFiles(event)) return
  event.preventDefault()
  event.stopPropagation()
  depthRef.current = 0
  setOver(false)
  const files = Array.from(event.dataTransfer.files)
  if (files.length > 0) onFiles(files)
}
```

- Add `onDragEnd` reset on the outer div.
- The handlers must not call `onClick` or open the picker.
- The inner button keeps its onClick.
- Prevent the browser from navigating away.

### 6.2 Visual

- `over` adds `border-brand-lime` and `bg-white/20`.
- `over` changes the helper text to `Drop it right here`.
- Add the paste hint below the helper:
  ```tsx
  <span className="mt-1 hidden items-center justify-center gap-1.5 text-xs font-semibold text-white/80 md:inline-flex">
    <ClipboardPaste size={13} strokeWidth={2} aria-hidden="true" />
    <span>{DROPZONE_PASTE_HINT}</span>
  </span>
  ```
- Keep the existing `CloudUpload`, label pill, and helper.
- Keep the file input `multiple`.
- Do not add a second `onChange`.

### 6.3 Paste from the composer

`TextComposer` receives `onFilesPaste` from step 16. Confirm all three pages pass it:

- `HomeHub` passes `handleFiles`.
- `ConnectedWorkspace` passes `handleFiles`.
- `MobileJoin` passes `handleFiles`.

If a page already has a local wrapper that trims or filters, keep the file list intact.

---

## 7. Version And Changelog

- `web/package.json` version `0.20`.
- `web/package-lock.json` root version `0.20`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.20'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Previous entry loses `isCurrent`.
- Use the headline and items in the step brief section 10.
- No jargon. Do not mention state stores, observers, drag events, or auto flush.

---

## 8. Manual Checks

1. Clear `localStorage`, open `/` at 360px. Pairing card is the only primary action. The send card is a compact button.
2. Tap the compact button. The full send card opens. Tap `Hide`. It closes.
3. Pick a 2MB image before linking. The pending card appears, the QR ring pulses, and the blue card stays open.
4. Scan with a second device. The hub navigates to the room and the file sends once. A second send does not happen after a remount.
5. Add a note and a file. Both show in the pending card. Remove the note. Only the file sends.
6. While linked, share a photo into the app. The pending hook sends it without a reload.
7. Drag a file over the upload card. The card highlights and says `Drop it right here`. Drop it. Exactly one transfer appears.
8. Drag a file over the page outside the card. The global overlay still works.
9. Focus the note field and paste a screenshot. It uploads. Focus the page body and paste a screenshot. It uploads.
10. Reduced motion: the QR ring is static and the status pill still says waiting.
11. Desktop 1024px: both cards show, no compact button, no Hide link.

---

## 9. Definition Of Done

- [ ] `pendingDrop.ts` observable store with no storage.
- [ ] `usePendingDrop` and `usePendingDropFlush` hooks.
- [ ] Hub stays on screen and shows `PendingDropCard`.
- [ ] QR ring pulse with reduced motion override.
- [ ] Mobile send card collapse and one tap reveal.
- [ ] Auto send exactly once, including a drop added after link.
- [ ] Workspace and join pages stage a pre-link file or note in the pending card instead of raising `ERR_PEER_DISCONNECTED`.
- [ ] `DropZone` local drag and drop with no double send.
- [ ] Composer file paste wired on all three pages.
- [ ] Version `0.20` and changelog.
- [ ] No em dashes, no emojis, no raw strings.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.
- [ ] Completion notes appended to the step brief.
