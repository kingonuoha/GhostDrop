# Step 19: Web Task - Share Intake Host, Room Route Pending Card, Counter Badge and v0.22

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-web`

## Workspace Target

`web/`

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-004, D-007, D-008, D-009, D-017
- `docs/01-wireframe-and-pages.md`
- `docs/02-brand-persona-and-copy.md`
- `docs/04-design-system.md`
- `docs/06-protocol-and-tech-spec.md` section 4 and 5
- `plans/ux-connection-recovery-master-plan.md` sections 2, 3.4, 4, 6, 8
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/brief.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/backend-task.md`
- `web/src/components/shell/AppShell.tsx`
- `web/src/components/shell/GhostRoomProvider.tsx`
- `web/src/pages/HomeHub.tsx`
- `web/src/pages/ConnectedWorkspace.tsx`
- `web/src/pages/MobileJoin.tsx`
- `web/src/pages/HowItWorks.tsx`
- `web/src/components/room/ConnectionBridge.tsx`
- `web/src/components/room/PendingDropCard.tsx`
- `web/src/hooks/usePendingDropFlush.ts`
- `web/src/components/pwa/InstallCard.tsx`
- `web/src/hooks/usePwaInstall.ts`
- `web/src/components/brand/TeleportCounterBadge.tsx`
- `web/src/lib/shareHandoff.ts`
- `web/src/lib/pendingDrop.ts`

## Objective

1. Claim a share on every route and either send it immediately or stage it in the pending store.
2. Show the pending card and an open QR on a room route when a share is waiting.
3. Add a share install and platform hint that tells the truth about support.
4. Update the badge to say drops and count files plus notes.
5. Ship version `0.22` and a grandma-friendly changelog entry.

The backend task owns the service worker, `sharePayloadText`, analytics, and the stats query. Do not duplicate those changes.

---

## 1. Share Intake Host

Create `web/src/components/pwa/ShareIntakeHost.tsx`.

It is a non visual component rendered in `ShellChrome`. It uses the room context and the pending store.

```tsx
import { useEffect } from 'react'
import { useGhostRoomContext } from '../shell/GhostRoomProvider'
import { addPendingFiles, setPendingText } from '../../lib/pendingDrop'
import { sharePayloadToFiles, sharePayloadText, takeSharePayload } from '../../lib/shareHandoff'

let claimPromise: Promise<void> | null = null
let claimSettled = false
```

### 1.1 Claim flow

```ts
async function claimShare(room: ReturnType<typeof useGhostRoomContext>): Promise<void> {
  if (typeof window === 'undefined') return

  const params = new URLSearchParams(window.location.search)
  const shared = params.get('shared')
  if (shared === null) return

  stripSharedQuery()

  if (shared === 'error') {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  const payload = await takeSharePayload()
  if (!payload) {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  const files = sharePayloadToFiles(payload)
  const text = sharePayloadText(payload)

  if (files.length === 0 && !text) {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  if (room.peers.length > 0) {
    let sentSomething = false
    const failedFiles: File[] = []

    if (files.length > 0) {
      const sent = await room.sendFiles(files, {
        onFileResult: (file, ok) => {
          if (!ok) failedFiles.push(file)
        },
      })
      sentSomething = sentSomething || sent > 0
      if (failedFiles.length > 0) addPendingFiles(failedFiles)
    }

    if (text) {
      const sent = await room.sendText(text)
      sentSomething = sentSomething || sent
      if (!sent) setPendingText(text)
    }

    if (sentSomething) {
      room.announceFeedback('SUCCESS_SHARE_SENT')
      return
    }
  }

  if (files.length > 0) addPendingFiles(files)
  if (text) setPendingText(text)
  room.announceFeedback('SUCCESS_SHARE_CAUGHT')
}
```

Rules:

1. `stripSharedQuery` and `readSharedFlag` come from `web/src/lib/shareQuery.ts`, created in step 18. Do not duplicate them in `ShareIntakeHost`.
2. Strip the query before the await.
3. `claimPromise` and `claimSettled` prevent a second claim on remount.
4. The component effect calls `claimShare(room)` once.
5. Do not put the payload in React state. The pending store is the state.
6. If the room is already linked, the send happens here. If not, the pending store waits.
7. If `sendFiles` partially succeeds, re-stage exactly the files reported by `onFileResult` as failed. This matches the step 17 result callback.
8. If `room.sendFiles` throws, catch and stage everything. Never let a share crash the app.
9. The toast goes through `room.announceFeedback`, so only one toast slot exists on the page. Do not render a second `RoomToast` or `Toast`.

### 1.2 Mount

`web/src/components/shell/AppShell.tsx`

- Render `<ShareIntakeHost />` inside `ShellChrome` after `RoomShellSync` and before the header, or next to it. It returns null.
- It is inside `GhostRoomProvider`, so the room context is available.
- Keep `sweepExpiredShareHandoffOnce()` in the boot effect.

### 1.3 HomeHub cleanup

`web/src/pages/HomeHub.tsx`

- Remove `useShareIntake`, `shareNotice`, `dismissShareNotice`, and `handleBeamNow`.
- Remove the conditional `RoomToast` for the share notice. Keep the normal `RoomToast feedback={feedback}`.
- Remove the `navigate` import if it is now only used by `openRoom`.
- The pending card from step 17 is the visible share result.

### 1.4 Delete or keep `useShareIntake`

- If no page imports it after the move, delete `web/src/hooks/useShareIntake.ts` and its tests.
- If `stripSharedQuery` was moved, update imports.
- Do not leave dead code.

---

## 2. Room Route Pending Card

### 2.1 ConnectedWorkspace

`web/src/pages/ConnectedWorkspace.tsx`

- Step 17 already renders `PendingDropCard` above `ConnectionBridge` when `pending && !isLinked`, and already mounts `usePendingDropFlush`. Do not duplicate either.
- Verify the card still renders when `ShareIntakeHost` stages a share.
- Add only `defaultQrOpen={Boolean(pending) && !isLinked}` to `ConnectionBridge`.
- The step 17 staging and flush stay.

### 2.2 MobileJoin

`web/src/pages/MobileJoin.tsx`

- Step 17 already renders the same pending card above the send card and mounts the flush hook. Do not duplicate.
- Verify a share stages the card.
- No other change is needed.

### 2.3 ConnectionBridge

`web/src/components/room/ConnectionBridge.tsx`

- Add `defaultQrOpen?: boolean`.
- Initialize `const [qrOpen, setQrOpen] = useState(defaultQrOpen ?? false)`.
- Add an effect:
  ```ts
  useEffect(() => {
    if (defaultQrOpen) setQrOpen(true)
  }, [defaultQrOpen])
  ```
- Do not force it closed when the prop becomes false. The user may have opened it.
- The QR button label still switches between `Show QR Code` and `Hide QR Code`.

### 2.4 Pending card actions

- On a room route, `onConnect` opens the join scanner. For a host, the QR is already open, so the host can scan the guest reply with the existing offline flow if needed.
- On a guest, the scanner reads the host QR.
- The pending card's `Scan to connect` is the single primary action.

---

## 3. Install And Platform Hint

Create `web/src/components/pwa/ShareHintCard.tsx`.

Props:

```ts
type ShareHintCardProps = {
  variant?: 'hub' | 'info'
  className?: string
}
```

- `usePwaInstall()` for `isInstalled`.
- `variant="hub"`: render only when `isInstalled` is true. A quiet card on the hub: `Share straight from your gallery`.
- `variant="info"`: always render on How It Works. Text depends on `isInstalled`.
- Content:
  - Title: `Share straight from your gallery`
  - Body installed: `Share a photo from any app and pick GhostDrop. It lands in your open room.`
  - Body not installed: `Add GhostDrop to your home screen, then share photos straight from your gallery.`
  - Footnote: `Works on Android, ChromeOS, and Edge. iPhone and Firefox do not offer share targets.`
- Icon: `Share2` in a lime or cobalt tile.
- No install button. The InstallCard already owns that action.
- No emojis, no em dashes.
- Use tokens and a low opacity squiggle.

Placement:

- `HomeHub`: `<ShareHintCard variant="hub" />` after `<InstallCard />`. It returns null when not installed, so the hub does not grow for most first time visitors.
- `HowItWorks`: `<ShareHintCard variant="info" />` near the footer or after the three steps.

---

## 4. Counter Badge

`web/src/components/brand/TeleportCounterBadge.tsx`

- Change the visible text from `files teleported safely` to `files and notes teleported safely`.
- Change the aria label from `files` to `drops`.
- Keep the `Zap` icon, lime circle, `Over`, and the `+`.
- Keep the `minThreshold` hidden rule.
- Do not change the fetch or the fallback.
- The number is formatted with `toLocaleString('en-US')` as today.

---

## 5. Copy Deck Additions

`web/src/lib/copyDeck.ts`

Add `'SUCCESS_SHARE_SENT'` to `RoomFeedbackKey` and `buildFeedback`:

```ts
case 'SUCCESS_SHARE_SENT':
  return {
    key,
    tone: 'success',
    title: 'Sent to your open room!',
    body: 'Your share went straight to the other screen.',
    actionLabel: 'Done',
  }
```

Update `SUCCESS_SHARE_CAUGHT` to match the staged behavior:

```ts
case 'SUCCESS_SHARE_CAUGHT':
  return {
    key,
    tone: 'success',
    title: 'Caught it from your share sheet!',
    body: 'It will send as soon as your other screen joins.',
    actionLabel: 'Got It',
  }
```

Add share hint constants:

```ts
export const SHARE_HINT_TITLE = 'Share straight from your gallery'
export const SHARE_HINT_BODY_INSTALLED =
  'Share a photo from any app and pick GhostDrop. It lands in your open room.'
export const SHARE_HINT_BODY_NOT_INSTALLED =
  'Add GhostDrop to your home screen, then share photos straight from your gallery.'
export const SHARE_HINT_FOOTNOTE =
  'Works on Android, ChromeOS, and Edge. iPhone and Firefox do not offer share targets.'
export const TELEPORT_COUNTER_LABEL = 'files and notes teleported safely'
```

Update `docs/02-brand-persona-and-copy.md` section 2.6 with the exact strings, and update the `SUCCESS_SHARE_CAUGHT` row in section 3.

Rules:

- The body no longer says `Beam Now` or `connected room`, because the drop may wait for a link.
- `Sent to your open room!` is used only when a peer was linked and the send ran immediately.
- `SHARE_HINT_FOOTNOTE` must name iPhone and Firefox plainly. Do not soften it into `some browsers`.
- `TELEPORT_COUNTER_LABEL` is used in the badge visible text and mirrored in the aria label.

---

## 6. Version And Changelog

- `web/package.json` version `0.22`.
- `web/package-lock.json` root version `0.22`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.22'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Previous entry loses `isCurrent`.
- Use the headline and items in the step brief section 6.
- No jargon. Do not mention service worker, IndexedDB, share target, PostHog, or HogQL.

---

## 7. Manual Checks

### 6.1 Share while the app is closed

1. Install the PWA on Android.
2. Close the app.
3. Open Gallery, choose a photo, Share, GhostDrop.
4. GhostDrop opens `/` with the pending card and the QR ring.
5. The photo is named in the pending card.
6. Scan the QR with the other screen. The photo sends.

### 6.2 Share while a host room is open

1. Open `/room/CODE?host=1` on the PC.
2. From the phone, share a photo to GhostDrop.
3. The PC PWA returns to `/room/CODE?host=1&shared=1`.
4. The pending card is above the bridge and the QR is already open.
5. The phone joins. The photo sends.

### 6.3 Share while a guest join page is open

1. Open `/join?room=CODE` on the phone.
2. Share a photo to GhostDrop.
3. The phone returns to `/join?room=CODE&shared=1`.
4. The pending card shows above the send card.
5. The host is already waiting. The share sends when the channel opens.

### 6.4 Share while linked

1. Link two screens.
2. Share a photo from the phone.
3. The toast reads `Sent to your open room!`.
4. The photo appears on the other screen.
5. No pending card remains.

### 6.5 Link only and title only

1. Share a link from Chrome. The note arrives with the URL.
2. Share a title only payload if a source app can produce one. The note arrives with the title.
3. Share an empty payload. The friendly `That share slipped away` toast appears.

### 6.6 Reload safety

1. Share a photo while not linked.
2. Reload the page before linking.
3. The pending card is gone. No file is sent. The toast does not repeat.
4. The share record is consumed. A second reload does not resend.

### 6.7 Counter

1. Send three files in one batch.
2. Send one note.
3. Wait for the `/api/stats` cache window.
4. Reload the hub. The badge increases by 4 total, not 2.
5. The badge says `files and notes teleported safely`.

### 6.8 Hint card

1. On an installed Android PWA, the hub shows the share hint.
2. On a desktop browser, the hub does not show the hub variant.
3. How It Works always shows the info variant with the platform note.
4. No promise of iOS support.

---

## 8. Definition Of Done

- [ ] `ShareIntakeHost` claims on every route and uses `room.announceFeedback`.
- [ ] `HomeHub` no longer owns share intake or a second toast.
- [ ] Pending card renders on `ConnectedWorkspace` and `MobileJoin` when a share waits.
- [ ] `ConnectionBridge` opens the QR by default when a drop waits.
- [ ] Share link and title are never lost.
- [ ] Reload never resends.
- [ ] `ShareHintCard` tells the platform truth.
- [ ] Badge says files and notes, and a note counts once.
- [ ] Version `0.22` and changelog updated.
- [ ] No em dashes, no emojis, no raw strings.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.
- [ ] Completion notes appended to the step brief.
