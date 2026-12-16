# Step 19: v0.22 Share Target End To End and Per Item Teleport Counter

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13 · `ASUS-LAPTOP-DNLA241D` - backend complete - 2026-12-14 · `ASUS-LAPTOP-DNLA241D` - web complete - 2026-12-14 · `ASUS-LAPTOP-DNLA241D` - web QA fixes - 2026-12-14

## 1. Goal

1. Sharing a photo or file from another app must land in GhostDrop and produce a clear next step. If a room is already open, the share returns to that room. If a peer is already linked, the share sends immediately. If not, it waits visibly with the QR on screen.
2. The public counter must count individual files and individual notes, not one batch event.

Version `0.21` to `0.22`. Zero new dependencies.

Read `plans/ux-connection-recovery-master-plan.md` sections 2, 3.4, 4, 6 and 8 first.

---

## 2. What Is Broken

### 2.1 Share loses the room

`web/src/sw.ts` always redirects a successful share to `/?shared=1`. `web/src/App.tsx` then treats `/` as a fresh host hub. A guest who was in `/room/CODE` or `/join?room=CODE` loses the role and the room. The host may keep the same code by accident, but the page still leaves the room route.

### 2.2 Claim only mounts on the hub

`useShareIntake` is called only in `HomeHub`. A share that returns to a room route would never claim the payload. The current redirect hides this by always going to the hub.

### 2.3 Link only shares lose their content

`stashPendingDrop({ files, text: payload.text })` ignores `payload.url` and `payload.title`. Android often sends a link inside `text`, but not always. A title only share becomes an empty pending drop and is reported as missed.

### 2.4 Counter undercounts

`sendFiles` raises one `file_teleported` event per batch with `count: sent`. `/api/stats` runs `count()` of events, so a batch of three files counts as one. Notes have no event and are never counted. The badge says `files teleported safely`, so a note could never be represented.

### 2.5 Users do not know the install requirement

The share target only appears after the PWA is installed as a WebAPK on Android. A home screen shortcut, an iOS install, and desktop Chrome do not register it. The app never explains this.

---

## 3. Share Target Contract

### 3.1 Manifest

Keep the existing `share_target` in `web/vite.config.ts`:

- `action: '/share-target'`
- `method: 'POST'`
- `enctype: 'multipart/form-data'`
- `params.title`, `params.text`, `params.url`
- `params.files` with `name: 'files'`
- `accept` must be a valid Chromium list. Keep `image/*`, `video/*`, `application/pdf`, `text/*`, `*/*`. Do not add a bare `*`, a trailing slash, or an extension without a dot, because Chromium drops the whole share target for one bad entry.

Do not switch to GET. Files require POST and multipart.

### 3.2 Service worker return URL

Replace the fixed `/?shared=1` redirect with a room preserving helper.

```ts
async function chooseShareReturnUrl(flag: '1' | 'error'): Promise<string> {
  const origin = self.location.origin
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const candidates = clients
    .map((client) => {
      try {
        return new URL(client.url)
      } catch {
        return null
      }
    })
    .filter((url): url is URL => url !== null && url.origin === origin)

  const activeRoom = candidates.find((url) => /^\/room\/[A-Za-z0-9]+\/?$/.test(url.pathname))
  const joinRoom = candidates.find((url) => url.pathname === '/join' && url.searchParams.has('room'))
  const base = activeRoom ?? joinRoom ?? new URL('/', origin)
  const next = new URL(base.href)
  next.searchParams.set('shared', flag)
  return `${next.pathname}${next.search}${next.hash}`
}
```

Rules:

1. Prefer `/room/CODE` over `/join`.
2. Preserve `host=1` on a host room URL.
3. Preserve `room=CODE` on a join URL.
4. Ignore any client on `/share-target`.
5. If no client is found, use `/`.
6. Use the helper for both success and error redirects.
7. Use `303 See Other`.
8. `clients.matchAll` failure returns `/`.
9. Do not put shared content in the return URL. Only the `shared` flag.
10. If the app is not open, the redirect is `/` as before.

### 3.3 Claim on every route

Move the claim out of `HomeHub` and into a host component inside `ShellChrome`, so it runs on `/`, `/room/*`, `/join`, and every other route.

New `web/src/components/pwa/ShareIntakeHost.tsx`:

```tsx
export function ShareIntakeHost() {
  const room = useGhostRoomContext()
  const { announce, ... } = room
  // claim once, stage or send, show a toast
  return <RoomToast feedback={notice} onDismiss={dismiss} onAction={...} />
}
```

Rules:

1. The claim is one module scoped promise, exactly as today, so a StrictMode or remount cannot read the same payload twice.
2. Strip the `shared` query synchronously before the await, as today.
3. If `shared=error`, show `ERR_SHARE_MISSED` with a `Pick a file` action that opens the hub file picker or scrolls to the send card. Do not attempt a claim.
4. On success:
   - Convert files with `sharePayloadToFiles`.
   - Build the note with a new `sharePayloadText(payload)` helper.
   - If `room.peers.length > 0`: call `sendFiles` then `sendText`, and show `SUCCESS_SHARE_SENT`.
   - Else: `addPendingFiles(files)` and `setPendingText(text)` (or `stashPendingDrop`), and show `SUCCESS_SHARE_CAUGHT`.
5. Do not show `Beam Now` when the room is already linked. The send already happened.
6. When staged, the pending card is the next step. The toast action can be `Open my room` on the hub, or nothing on a room route. The pending card has the real actions.
7. If both the send and the stage fail, show `ERR_SHARE_MISSED` with a `Pick a file` action.
8. Remove `useShareIntake` from `HomeHub`. Remove the old `handleBeamNow`. Keep the page clean.
9. Keep `sweepExpiredShareHandoffOnce()` in `AppShell`.

### 3.4 Note from share

`web/src/lib/shareHandoff.ts` gets:

```ts
export function sharePayloadText(payload: ShareHandoffPayload): string | null
```

Rules:

1. Start with `payload.text` trimmed.
2. If `payload.url` exists and is not already contained in the text, append it on a new line.
3. If no text and no url, use `payload.title`.
4. If the title is also empty, return null.
5. Preserve new lines. Do not collapse whitespace.
6. Do not fetch the URL, do not preview it, and do not store it.

Tests:

- text only
- url only
- text plus url not contained
- text already contains the url
- title only
- all empty
- text with new lines preserved

### 3.5 Room route presentation

When a share stages a pending drop on a room route and no peer is linked:

1. Step 17 already renders `PendingDropCard` above `ConnectionBridge` and above the mobile send card, and already mounts `usePendingDropFlush`. Step 19 verifies the share path stages into that card. It does not duplicate the card.
2. `ConnectionBridge` gets a `defaultQrOpen?: boolean` prop. Pass `Boolean(pending) && !isLinked`. The host sees the QR immediately.
3. When a peer joins, the existing `usePendingDropFlush` hook sends the queue. The pending card disappears.
4. If the share arrives while already linked, nothing is staged and the room continues normally.

### 3.6 Install guidance

Add a small `ShareHintCard` on `HowItWorks` and, when installed, on the hub:

- Installed: `Share a photo from any app and pick GhostDrop. It lands in your open room.`
- Not installed: `Add GhostDrop to your home screen, then share photos straight from your gallery.`
- Supported platforms note: `Works on Android, ChromeOS, and Edge. iPhone and Firefox do not offer share targets.`
- Use a `Share2` or `Smartphone` icon.
- Do not promise iOS support.

This card is informational. It does not gate the feature.

---

## 4. Teleport Counter Contract

### 4.1 Event rules

One teleport means one delivered item at the sender:

- One file counts once.
- One note counts once.
- A batch may carry a `count`, but the stats query must sum it.
- Receiving side does not emit a teleport event, so one file cannot count twice.
- Multi-peer fan out counts once at the sender, not once per receiver.

### 4.2 Client events

`web/src/lib/analytics.ts`:

```ts
export interface TeleportMetrics {
  count: number
  totalBytes: number
  ttl: string
}

export function trackFileTeleported(metrics: TeleportMetrics): void {
  trackEvent('file_teleported', {
    count: metrics.count,
    total_bytes: metrics.totalBytes,
    size_bucket_mb: formatSizeBucket(metrics.totalBytes),
    ttl: metrics.ttl,
  })
}

export function trackNoteTeleported(metrics: TeleportMetrics): void {
  trackEvent('note_teleported', {
    count: metrics.count,
    total_bytes: metrics.totalBytes,
    size_bucket_mb: formatSizeBucket(metrics.totalBytes),
    ttl: metrics.ttl,
  })
}
```

- File teleport stays where it is in `sendFiles`, with `count: sent`.
- Add note teleport in `sendText` after a successful engine send, with `count: 1` and `totalBytes: textByteLength(value)`.
- Do not log the note text, file name, or room code.
- Do not log a teleport when the engine send throws.

### 4.3 Stats query

`api/stats.ts` and `web/api/stats.ts`:

Replace the current `count()` query with:

```sql
SELECT sum(ifNull(toFloat(properties.count), 1)) AS total
FROM events
WHERE event IN ('file_teleported', 'note_teleported')
```

Rules:

1. Validate the result shape exactly as today.
2. If the query fails, returns a non number, or is negative, use `FALLBACK_STATS`.
3. Keep the 4 second timeout and `Cache-Control: public, s-maxage=600, stale-while-revalidate=1200`.
4. Historical batch events without a `count` fall back to 1, which is the best available estimate. State this in the completion notes.
5. Do not query `count()` of events only. That is the current bug.
6. Keep `activeRooms` at 1. Do not change the response shape.

### 4.4 Badge copy

`web/src/components/brand/TeleportCounterBadge.tsx`:

- Visible label: `Over {count}+ files and notes teleported safely`.
- Aria label: `Over {count} files and notes teleported safely with zero accounts or tracking`.
- Keep the `Zap` icon, the lime circle, and the hidden below 100 rule.
- Do not say files. A note is a drop too.
- If the count is under 100, render nothing as today.

---

## 5. Files

Changed:

- `web/vite.config.ts` only if a manifest correction is needed. Prefer no change.
- `web/src/sw.ts`
- `web/src/lib/shareHandoff.ts`
- `web/src/hooks/useShareIntake.ts` or replaced by `ShareIntakeHost`
- `web/src/components/pwa/ShareIntakeHost.tsx` new
- `web/src/components/pwa/ShareHintCard.tsx` new
- `web/src/components/shell/AppShell.tsx`
- `web/src/pages/HomeHub.tsx`
- `web/src/pages/ConnectedWorkspace.tsx`
- `web/src/pages/MobileJoin.tsx`
- `web/src/pages/HowItWorks.tsx`
- `web/src/components/room/ConnectionBridge.tsx`
- `web/src/components/room/PendingDropCard.tsx` from step 17
- `web/src/lib/analytics.ts`
- `web/src/hooks/useGhostRoom.ts`
- `web/src/components/brand/TeleportCounterBadge.tsx`
- `api/stats.ts`
- `web/api/stats.ts`
- `web/src/lib/copyDeck.ts`
- `web/src/lib/constants.ts`
- `web/src/lib/changelog.ts`
- `docs/02-brand-persona-and-copy.md`
- `docs/06-protocol-and-tech-spec.md`

No new dependency.

---

## 6. Version And Changelog

- `web/package.json` version `0.22`.
- `web/package-lock.json` root version `0.22`.
- `web/src/lib/constants.ts` `APP_VERSION = '0.22'`.
- `web/src/lib/changelog.ts` new top entry, current date, `isCurrent: true`.
- Headline: `Share into GhostDrop, and count every drop.`
- Items:
  - `Share straight into your room` / `Pick GhostDrop in your share sheet and the photo lands in the room you already have open.`
  - `It waits if you are not linked` / `The shared photo waits on screen with the code until your other screen joins.`
  - `Every drop counts` / `The community counter now counts each file and each note.`
- No jargon.
- After QA PASS, the orchestrator updates the baseline version in `AGENTS.md` section 5 and the step status in `docs/07-build-order.md`. The specialist does not edit `AGENTS.md`.

---

## 7. Ownership And Order

1. `@ghostdrop-backend`: service worker return URL, share payload text helper, stats query, note teleport event.
2. `@ghostdrop-web`: `ShareIntakeHost`, remove old hook from hub, pending card on room routes, `ConnectionBridge` default QR, share hint card, badge copy, version and changelog.
3. `@ghostdrop-qa`: share matrix, counter query, build, privacy checks.

The share flow must be tested on a real Android device with the PWA installed. A browser tab that is not installed cannot pass the share target check.

---

## 8. Acceptance

- [ ] Sharing a photo while the app is closed opens `/` with the pending card and QR.
- [ ] Sharing a photo while a host room is open returns to `/room/CODE?host=1&shared=1` and shows the pending card with the QR open.
- [ ] Sharing a photo while a guest join page is open returns to `/join?room=CODE&shared=1` and shows the pending card.
- [ ] Sharing while a peer is linked sends immediately and shows `SUCCESS_SHARE_SENT`.
- [ ] A link only share becomes a note.
- [ ] A title only share becomes a note, not a missed share.
- [ ] A reload after a successful share does not resend.
- [ ] A share over the 100MB handoff cap shows the friendly error.
- [ ] The install guidance explains Android only support.
- [ ] Three files in one batch increase the count by 3 after the cache window.
- [ ] One note increases the count by 1.
- [ ] Badge copy says files and notes, and a note counts once.
- [ ] No content, file name, note text, or room code reaches analytics.
- [ ] Version `0.22` and changelog updated.
- [ ] `npm test`, `type-check`, `lint`, `build` exit 0.

---

## 9. Risks

1. **Full page reload.** A POST share navigates the window, so the PWA reloads. The room is restored from the URL, not from memory. The engine reconnects in about a second. This is acceptable and must be stated in the completion notes.
2. **Installed PWA required.** A home screen shortcut will never appear in the share sheet. The hint card is the only remedy in the web app. An older installed WebAPK may also keep an older service worker, so QA must install fresh or force the update before testing the share handler.
3. **iOS cannot receive shares.** Do not fake it. The hint card says so.
4. **Existing share records.** A record parked by an older build may point at `/?shared=1`. The claim still handles it. A boot sweep clears expired records.
5. **Historical counter data.** Past batch events cannot be split into individual files. The new count is accurate from `0.22` forward. Do not backfill or guess.
6. **PostHog HogQL function support.** Verify `ifNull` and `toFloat` in the project's SQL editor before shipping. If either is unavailable, use the simplest working equivalent and record the exact query in the completion notes.
7. **Cache delay.** `/api/stats` caches for 10 minutes. A fresh send may not show in the badge immediately. That is expected and must be stated in QA.

---

## 10. Backend Completion Notes (`@ghostdrop-backend`, 2026-12-14)

### 10.1 Exact files

New:

- `web/src/lib/shareReturn.ts` (`chooseShareReturnPath`, `ShareReturnFlag`)
- `web/test/shareReturn.test.ts`
- `web/test/shareHandoff.test.ts`

Changed:

- `web/src/sw.ts`
- `web/src/lib/shareHandoff.ts`
- `web/src/lib/analytics.ts`
- `web/src/hooks/useGhostRoom.ts`
- `api/stats.ts`
- `web/api/stats.ts`
- `web/tsconfig.test.json`

Not touched on purpose: `web/src/types/protocol.ts`, `web/src/lib/p2p/fileStreamer.ts`, `web/src/lib/p2p/chunkReceiver.ts`, `web/src/lib/shareQuery.ts`, `web/vite.config.ts`, any dependency manifest. No TURN file, no `/api/turn`, no `iceConfig.ts`, no `peer:path`, no path chip, no new dependency. `api/stats.ts` and `web/api/stats.ts` are still byte identical.

### 10.2 Service worker return URL

`sw.ts` maps `clients.matchAll` to `client.url`, passes the list to `chooseShareReturnPath(clientUrls, self.location.origin, flag)`, and returns one `Response.redirect(..., 303)` for both success and error. Measured paths:

| Live client | Flag | Returned path |
| :--- | :--- | :--- |
| `/room/ABCDEF?host=1` | `1` | `/room/ABCDEF?host=1&shared=1` |
| `/join?room=ABCDEF` | `1` | `/join?room=ABCDEF&shared=1` |
| `/` | `1` | `/?shared=1` |
| none | `1` | `/?shared=1` |
| only `/share-target` | `1` | `/?shared=1` |
| only a cross origin client | `1` | `/?shared=1` |
| `/room/ABCDEF?host=1&shared=old` | `1` | `/room/ABCDEF?host=1&shared=1` (one `shared`, replaced) |
| no client | `error` | `/?shared=error` |

A `/room/CODE` client wins over a `/join` client wherever it sits in the list, and a trailing slash still matches. A `clients.matchAll` rejection resolves to `/?shared=<flag>`. The 100MB cap, `saveSharePayload`, and the non cached response are unchanged, and the 303 is still the only response for a successful POST.

`SHARE_HANDOFF_SUCCESS_PATH` and `SHARE_HANDOFF_ERROR_PATH` stay exported and are marked legacy in `shareHandoff.ts`; the worker no longer imports them. `shareQuery.ts` was not duplicated or edited: `shareHandoff.ts` keeps the only `wasShareClaimBoot` import, and the worker needs a pure URL chooser, which step 18 does not provide for the write side of the flag.

### 10.3 Share payload text

`sharePayloadText` resolves in this order: text alone, text plus url when the url is not already inside the text, url alone, title, then `null`. No fetch, no decode, no URL validation. The rule trims the whole value, so a leading space on the first line goes with the outer edge; inner new lines and inner spacing are preserved exactly.

### 10.4 Final HogQL query

```sql
SELECT sum(ifNull(toFloat(properties.count), 1)) AS total
FROM events
WHERE event IN ('file_teleported', 'note_teleported')
```

Both stats files send it as `TELEPORT_TOTAL_QUERY`. Kept: 4 second timeout, `@current` project default, `Authorization: Bearer`, `Cache-Control: public, s-maxage=600, stale-while-revalidate=1200`, `FALLBACK_STATS` on every failure, `activeRooms: 1`, and no logging of a raw result. `$pageview`, `room_created`, and `peer_connected` are excluded.

### 10.5 PostHog result (read key loaded from `web/.env.local`, key never printed)

| Check | Result |
| :--- | ---: |
| Old `count()` of `file_teleported` | 105 |
| New summed query, before any probe | 186 |
| Rows feeding that sum | 105 |
| Stored `properties.count` distribution | 80 x 1, 8 x 3, 4 x 5, 4 x 4, 4 x 2, 2 x 7, 2 x 9, 1 x 6 |
| Hand sum of the distribution | 186 (matches the query) |
| One `note_teleported` probe, `count: 1` | 186 then 187 |
| A second identical probe | 187 then 188 |

So one note adds exactly 1, a batch of 3 adds 3, and the old `count()` was undercounting by 81 before any note shipped.

### 10.6 Function support and the fallback

- `sum`, `toFloat`, and `ifNull` all run in this project, no substitute needed.
- `ifNull` fallback proven on `$pageview`, an event with no `count` property at all: 1043 rows, summed total 1043, so every row counted 1.
- `toFloat` proven on real batch events: the 8 events carrying `count: 3` contribute 24.
- No stored event has a null or missing `count` today, so the historical fallback is unexercised by current data but verified through the `$pageview` probe.
- `note_teleported` had zero rows before the probes, because `0.22` has not shipped.

### 10.7 Endpoint check

`web/api/stats.ts` was imported and executed in Node with the local env. It returned `{ "totalTeleports": 187, "activeRooms": 1 }` in 1179 ms, HTTP 200, `Content-Type: application/json`, `Cache-Control: public, s-maxage=600, stale-while-revalidate=1200`. With `POSTHOG_API_KEY` unset it returned `{ "totalTeleports": 0, "activeRooms": 1 }`, which is the documented fallback.

### 10.8 Commands, all from `web/`

| Command | Result |
| :--- | :--- |
| `npm test` | 65 tests, 65 pass, 0 fail. 22 are new: 12 in `shareReturn.test.ts`, 10 in `shareHandoff.test.ts` |
| `npm run type-check` | exit 0, app, node, and sw projects |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0, `dist/sw.js` emitted with the room preserving chooser inside |

### 10.9 Checks that could not run in Node

Browser testing is halted by owner request, so these three are code verified only:

1. `curl -I /share-target` with a GET never reaches the POST branch: the fetch handler calls `handleShareTarget` only when `request.method === 'POST'`.
2. A real multipart POST returning a 303 whose `Location` preserves the room needs an installed PWA and a live service worker.
3. The return paths above are measured from the Node unit tests of the same pure function the worker calls, not from a browser window.

### 10.10 Caveats

1. Two `note_teleported` probe events now exist in the production project: `distinct_id` `step19-probe-note` (`probe` `step19`) and `step19-probe-note-b` (`probe` `step19b`), both `count: 1`, `total_bytes: 12`, `size_bucket_mb: <1MB`, `ttl: 50m`. The first looked dropped and landed roughly 100 seconds later, so the public counter is now 2 above real usage. Delete both in PostHog if an exact number matters.
2. PostHog ingestion lag for these probes was about 100 seconds, and identical HogQL text can answer from a short result cache, so a repeat read needed fresh query text to see the new row.
3. A share POST navigates the window, so the room is restored from the URL, never from memory. The engine reconnects in about a second.
4. Historical batch events without `count` cannot be split and count 1 each.
5. Version `0.22`, the changelog entry, the badge copy, `ShareIntakeHost`, the pending card wiring, and the share hint card belong to `@ghostdrop-web` and were not touched here.

---

## 11. Web Completion Notes (`@ghostdrop-web`, 2026-12-14)

### 11.1 Exact files

New:

- `web/src/components/pwa/ShareIntakeHost.tsx`
- `web/src/components/pwa/ShareHintCard.tsx`

Changed:

- `web/src/lib/copyDeck.ts` (`SUCCESS_SHARE_SENT`, revised `SUCCESS_SHARE_CAUGHT`, `SHARE_HINT_TITLE`, `SHARE_HINT_BODY_INSTALLED`, `SHARE_HINT_BODY_NOT_INSTALLED`, `SHARE_HINT_FOOTNOTE`, `TELEPORT_COUNTER_LABEL`)
- `web/src/lib/constants.ts` (`APP_VERSION = '0.22'`)
- `web/src/lib/changelog.ts` (new top entry, `isCurrent: true`, previous entry cleared)
- `web/src/components/shell/AppShell.tsx` (`<ShareIntakeHost />` inside `ShellChrome`, boot sweep kept)
- `web/src/pages/HomeHub.tsx` (`useShareIntake`, `shareNotice`, `dismissShareNotice`, `handleBeamNow` and the second toast removed, `ShareHintCard variant="hub"` added after `InstallCard`)
- `web/src/pages/ConnectedWorkspace.tsx` (`defaultQrOpen={Boolean(pending) && !isLinked}`, nothing else duplicated from step 17)
- `web/src/pages/HowItWorks.tsx` (`ShareHintCard variant="info"` near the footer)
- `web/src/components/room/ConnectionBridge.tsx` (`defaultQrOpen?: boolean`, initial state, open-only effect)
- `web/src/components/brand/TeleportCounterBadge.tsx` (visible text and aria label say files and notes)
- `web/src/components/room/FeedbackNotice.tsx` (icon map row for the new key, stale action comment)
- `web/src/components/room/RoomToast.tsx` (stale `Beam Now` comment only)
- `web/package.json`, `web/package-lock.json` (`0.22`)
- `docs/02-brand-persona-and-copy.md` was read and already carried section 2.6 and both share rows, so no edit was needed.

Deleted:

- `web/src/hooks/useShareIntake.ts`. Nothing imported it after the move and it had no test, so the dead hook is gone rather than left behind.

Not touched on purpose: `web/src/types/protocol.ts`, `web/src/lib/p2p/*`, `web/src/sw.ts`, `web/src/lib/shareHandoff.ts`, `web/src/lib/shareQuery.ts`, `web/src/lib/pendingDrop.ts`, `web/src/pages/MobileJoin.tsx` (verified only, step 17 card and flush stay), `api/stats.ts`, `web/api/stats.ts`, `web/vite.config.ts`, `web/tsconfig.test.json`, `AGENTS.md`. `MobileJoin` already renders `PendingDropCard` above the send card and already mounts `usePendingDropFlush`.

**No TURN or ICE file was added.** There is no `api/turn.ts`, no `web/api/turn.ts`, no `web/src/lib/p2p/iceConfig.ts`, no `peer:path`, no path chip, and no `iceTransportPolicy` change. `web/package.json` diff is the version line only, so there is no new dependency.

### 11.2 Claim behaviour as shipped

1. One module scoped `claimPromise` plus `claimSettled` gate the claim, so StrictMode, a remount and a later route change can never read the same payload twice.
2. `readSharedFlag()` and `stripSharedQuery()` come from `web/src/lib/shareQuery.ts`. The flag is stripped before the first await.
3. `shared=error` announces `ERR_SHARE_MISSED` without a claim.
4. A claimed payload composes files with `sharePayloadToFiles` and the note with `sharePayloadText`, so a link only or title only share never reads as missed.
5. Linked room: `sendFiles` runs with `onFileResult`, then `sendText`. Exactly the files reported as failed and a failed note are staged. Anything delivered announces `SUCCESS_SHARE_SENT`.
6. Unlinked room: `addPendingFiles` and `setPendingText`, then `SUCCESS_SHARE_CAUGHT`. The pending card from step 17 is the visible result and `usePendingDropFlush` sends it on the link.
7. A send that throws stages the whole batch instead of losing it, and a store that throws announces `ERR_SHARE_MISSED`. A share cannot crash the page.
8. The toast goes through `room.announceFeedback`. No second `RoomToast` exists on any page.
9. `sendFiles` and `sendText` raise their own success words internally, so `SUCCESS_SHARE_SENT` is announced last and replaces them in the single toast slot.

### 11.3 Commands, all from `web/`

| Command | Result |
| :--- | :--- |
| `npm test` | 65 tests, 65 pass, 0 fail, exit 0 |
| `npm run type-check` | exit 0, app, node, and sw projects |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0, `dist/sw.js` emitted, 18 precache entries |

### 11.4 Deviations and notes

1. `FeedbackNotice` already mapped `SUCCESS_SHARE_CAUGHT` to `Share2`, while `docs/02` names `Inbox`. The icon was left as it was, because this step names copy only. `SUCCESS_SHARE_SENT` maps to `Send`, which matches the doc table.
2. `docs/design.md` section 6.1 still carries the legacy share row with `Beam Now`. It is an older draft whose other rows already disagree with `docs/02`, which is the source of truth, so it was not edited here.
3. The changelog marker is `14 Dec 2026, 12:42 PM`, the local device time at write.
4. Version anatomy: `0.21` to `0.22` is a decimal bump because no dependency was added.

### 11.5 Manual checks still needed (browser testing halted by owner)

Code inspection only, so these still need a real installed PWA:

1. Share while the app is closed: `/` opens with the pending card and the QR ring.
2. Share while a host room is open: the browser returns to `/room/CODE?host=1&shared=1`, the card sits above the bridge, and the QR is already open.
3. Share while a guest join page is open: `/join?room=CODE&shared=1` shows the card above the send card.
4. Share while linked: the toast reads `Sent to your open room!` and nothing stays pending.
5. Link only, title only, and empty share each behave as named.
6. Reload after an unlinked share: no repeat send and no repeated toast.
7. Counter: three files plus one note add 4 after the cache window, and the badge says `files and notes teleported safely`.
8. Hint card: visible on an installed Android PWA, hidden on a desktop browser, always visible on How It Works, and it never promises iPhone support.

### 11.6 QA Findings F-02 and F-03 Closed (`@ghostdrop-web`, 2026-12-14)

**F-02, the share error had no recovery action.** `ERR_SHARE_MISSED` now says `Pick a file` instead of `Got It`, so the button names the one step that recovers. Each page that owns a toast passes `onAction` only for that key:

- `web/src/pages/HomeHub.tsx`: `pendingFileInputRef.current?.click()`, the hub root picker the pending card already uses.
- `web/src/pages/ConnectedWorkspace.tsx`: `fileInputRef.current?.click()`, the room send card picker.
- `web/src/pages/MobileJoin.tsx`: `fileRef.current?.click()` through the page's `toast` value, not the raw feedback.

The action opens the picker instead of dismissing, there is still one toast slot per page, `RoomToast` and `FeedbackNotice` props are unchanged, and every other feedback key keeps its current action. A page without a toast is out of scope, because the share target only returns to `/`, `/room/CODE`, or `/join`, and all three have one.

**F-03, the caught share icon disagreed with the docs.** `web/src/components/room/FeedbackNotice.tsx` imports `Inbox` and maps `SUCCESS_SHARE_CAUGHT: Inbox`, which matches the `docs/02` table. `SUCCESS_SHARED` stays on `Share2`.

Also changed: `web/src/lib/copyDeck.ts` (`ERR_SHARE_MISSED` action label only).

Commands from `web/` after the fixes: `npm test` 65 pass, exit 0; `npm run type-check` exit 0; `npm run lint` exit 0; `npm run build` exit 0. No TURN or ICE file, no new dependency, no `any`, no em dash, no emoji, and browser testing stayed halted, so the picker wiring is code inspected only.
