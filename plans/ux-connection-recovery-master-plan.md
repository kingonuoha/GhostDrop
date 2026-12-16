# GhostDrop UX and Connection Recovery Master Plan

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## 1. Why This Plan Exists

Kingsley reported eight real user problems after using the shipped `0.18` build:

1. Cross network connections fail. A PC on Wi-Fi cannot link to a phone on mobile data, and mobile data to mobile data also fails. Same Wi-Fi works and must keep working. **Deferred by owner on 2026-12-13.** The full TURN plan is in `plans/deferred-cross-network-relay.md`.
2. Formatting in notes is lost. A pasted block with new lines and indentation arrives as one smashed paragraph.
3. First time visitors do not know what to do when they land on the hub.
4. On mobile, the QR card and the send card compete for attention on first open. A file picked before linking is not clearly shown as waiting, and the QR does not visibly invite a scan.
5. File upload should clearly support copy and paste and drag and drop on the upload zone.
6. The public "Over 103+ files teleported safely" counter counts batches, not individual files, and ignores notes.
7. A simple guided tour is missing, plus a place to replay it.
8. The PWA does not reliably receive files from the OS share sheet. It should also respect an already connected room instead of dropping the user back on a fresh hub.

Kingsley also asked for a bonus nearby device list. That request has a hard browser limitation. The verdict and the safe alternatives are in section 7 and in `plans/nearby-device-discovery-feasibility.md`.

This plan is the single source of truth for the four build steps that follow. It does not replace `docs/`, `decisions.md`, or `AGENTS.md`. When this plan and a locked decision disagree, the locked decision wins and the orchestrator must escalate.

---

## 2. Root Cause Findings From The Current Code

| Report | Root cause | Evidence |
| :--- | :--- | :--- |
| Mobile data to Wi-Fi cannot connect (DEFERRED) | No TURN relay is configured. A public HTTPS origin only receives public STUN servers. Mobile carriers commonly use symmetric carrier grade NAT, so the STUN discovered address is useless to the other peer. WebRTC then has no candidate pair and fails after ICE. | `web/src/lib/p2p/peerjsEngine.ts` lines 170 to 185 return STUN only on a public origin. `.env.local` has no `VITE_TURN_*` values. `docs/06-protocol-and-tech-spec.md` section 2 lists TURN as optional and no credentials ship. Deferred work is in `plans/deferred-cross-network-relay.md`. |
| Same Wi-Fi works | Both devices gather `host` candidates on the same subnet. `buildIceServers` correctly returns an empty list for a private LAN origin, so no DNS stall and no relay. This path must not regress. | `buildIceServers` returns `[]` when `isPrivateLanHost` is true. |
| Notes lose line breaks and indentation | The composer is an `<input type="text">`. HTML input value sanitization strips line breaks on paste before the text is ever sent. The feed card then collapses every whitespace run with `replace(/\s+/g, ' ')` for the collapsed preview. The formatted view only appears after a manual expand. | `web/src/components/room/TextComposer.tsx` line 61. `web/src/lib/format.ts` line 118. `web/src/components/room/TransferCard.tsx` lines 270 to 278. |
| New users do not know the first action | The hub shows two equal cards plus a counter and a headline. There is no first run state, no tour, and no "do this first" signal. On mobile both cards are always expanded. | `web/src/pages/HomeHub.tsx` lines 97 to 170. |
| File picked before linking is unclear | The hub immediately navigates to the room and hides the pairing QR. The waiting is implicit, the QR is not on screen, and the queued drop is not named. | `web/src/pages/HomeHub.tsx` lines 63 to 86 call `openRoom()` on pick. `ConnectedWorkspace` only flushes on the `isLinked` transition. |
| Upload paste and drop are hidden | Both handlers are window level and correct, but the upload card never mentions paste and has no local drop affordance. A paste while the composer is focused is ignored because the global handler skips typing targets. | `web/src/hooks/useFileDropTarget.ts`, `web/src/hooks/useClipboardPaste.ts` line 68, `web/src/components/room/DropZone.tsx`. |
| Counter undercounts | The sender fires one `file_teleported` event per batch with a `count` property. `/api/stats` runs `count()` of events, so three files count as one. Notes are never counted. | `web/src/lib/analytics.ts` `trackFileTeleported`, `web/src/hooks/useGhostRoom.ts` line 1745, `api/stats.ts` query. |
| No tour | No tour component, hook, copy, or replay entry exists. | Grep for `tour` under `web/src` returns nothing. |
| Share target misses files or loses the room | The service worker always redirects to `/?shared=1`. A guest who was in `/room/CODE` or `/join?room=CODE` is rebuilt as a hub host, so the live session and role are lost. The claim UI only mounts on the hub. Title and URL are dropped when `text` is empty. The installed PWA requirement is not explained anywhere in the app. | `web/src/sw.ts` lines 57 to 80, `web/src/hooks/useShareIntake.ts` lines 52 to 60, `web/src/App.tsx` lines 35 to 55, `web/src/pages/HomeHub.tsx` line 38. |

---

## 3. Research Verdicts

### 3.1 Cross network relay is deferred

A cross network pair like PC on Wi-Fi to phone on mobile data has no direct path when the carrier uses symmetric carrier grade NAT. RFC 8835 requires TURN for that case. STUN alone cannot fix it, and PeerJS only signals.

The provider research, capacity math, `/api/turn` contract, client ICE resolver, and connection path design are complete. They are **not scheduled** in `0.19` to `0.22`. They live in `plans/deferred-cross-network-relay.md` until the owner approves a provider, a quota, and a cost model.

**Verdict:** defer the relay. Keep the same Wi-Fi path untouched. Do not add a TURN endpoint, ICE resolver, or path chip in the active steps.

### 3.2 Nearby device discovery is not possible in a browser

There is no browser API that lists devices on the same Wi-Fi. Chrome's Local Network Access permission gates requests to local addresses, but it does not expose discovery, mDNS, SSDP, or UDP broadcast. WebRTC still needs a signaling channel before it can offer or answer. Web Bluetooth was already rejected in D-023 because it is central only, cannot advertise, and has no iOS or Firefox support.

The honest options are a signaling lobby that groups users by a network fingerprint (new backend, new dependency, privacy review, false positives behind carrier grade NAT), a native app with mDNS, or the existing acoustic and QR pairing that requires both people to act.

**Verdict:** do not build an auto detected nearby list in this phase. Add the evidence, the options, and the consent rules to `plans/nearby-device-discovery-feasibility.md`. If Kingsley later approves a backend and a new dependency, it becomes a separate step with a major version bump.

### 3.3 Web Share Target is Android and ChromeOS only

The installed PWA must be a WebAPK on Android. A plain home screen shortcut never receives shares. Safari on iOS and iPadOS does not implement `share_target`, and Firefox does not either. The current manifest declaration is structurally valid, including `POST`, `multipart/form-data`, and a `files` entry.

The fix is not a new manifest trick. The fix is to redirect the share back to the client URL that was already open, claim the payload on every route, combine `text`, `url`, and `title` without losing links, send immediately when a peer is already linked, and explain the install requirement in the app.

**Verdict:** repair the handoff and the claim path. Keep the honest platform limits in the UI and docs.

---

## 4. Architecture Decisions For This Work

1. **Cross network relay is out of the active build.** No `/api/turn`, no TURN provider, no ICE resolver, and no `Direct link` / `Safe relay` chip ships in `0.19` to `0.22`. The published design is in `plans/deferred-cross-network-relay.md`.
2. **Same Wi-Fi stays untouched.** The private LAN and hotspot path keeps its empty public STUN list and direct host candidates. No active step may add a public ICE lookup to it.
3. **Connection failure copy is honest.** A timeout or signaling error says the network blocked the link, not that the other screen closed the page. The recovery action points at the same Wi-Fi path.
4. **Text is plain text and keeps its formatting.** The composer becomes a textarea. The wire packet does not change. A shared pure helper normalizes CRLF to LF, trims only the outer blank edges, and rejects whitespace only payloads. The feed renders with `white-space: pre-wrap` and `tab-size: 2` at every length.
5. **Pending drops are memory only.** A file or note picked before linking stays in memory, is named on screen, and is sent automatically when a peer joins. It never goes to localStorage or IndexedDB. A reload loses it by design and the UI says so.
6. **One lead action per state.** Not linked means pairing leads. Linked means sending leads. A pending drop means the waiting card and the QR lead. Desktop keeps both cards visible because it has room. Mobile collapses the secondary card.
7. **The tour is local, replayable, and optional.** One versioned localStorage key remembers completion. Replay lives in both headers and on How It Works. It never runs during a share intake or behind the launch gate.
8. **The share target preserves the room URL.** The service worker reads the most relevant live client URL, appends `shared=1`, and redirects there. The app claims on every route. If a peer is already linked, it sends immediately. If not, it stages the pending drop and shows the waiting card.
9. **Teleport means one delivered item at the sender.** One file counts once, one note counts once. A batch event may carry a count, but the stats query sums the count property. Historical batch events cannot be reconstructed and will stay slightly undercounted.
10. **Zero new runtime dependencies.** Every item in this plan uses the platform, the existing dependencies, or a serverless function. If a specialist believes a dependency is unavoidable, stop and escalate. A new dependency forces a whole number version bump under the AGENTS rule.

---

## 5. Phase Map

| Step | Version | Theme | Primary agents | Gate |
| :--- | :--- | :--- | :--- | :--- |
| 16 | `0.19` | Text fidelity and honest connection copy | `ghostdrop-backend`, `ghostdrop-web`, `ghostdrop-ui-polish`, `ghostdrop-qa` | A formatted note survives the composer, the wire, the card, and Copy. A failed link stops blaming the other screen. |
| 17 | `0.20` | First run clarity, pending drop auto send, upload ergonomics | `ghostdrop-web`, `ghostdrop-ui-polish`, `ghostdrop-qa` | A first time mobile visitor sees one lead action, and a pre link file waits visibly then sends itself. |
| 18 | `0.21` | Replayable guided tour | `ghostdrop-web`, `ghostdrop-ui-polish`, `ghostdrop-qa` | The tour shows once, is keyboard usable, and replays from desktop, mobile, and How It Works. |
| 19 | `0.22` | Share target end to end and per item teleport counter | `ghostdrop-backend`, `ghostdrop-web`, `ghostdrop-qa` | A shared photo lands in the open room, and the counter counts every file and note. |
| Deferred | later | Cross network relay (TURN) | unassigned | `plans/deferred-cross-network-relay.md` is approved, funded, and scheduled. |

Each step is a gate. Do not start step `N+1` until step `N` has a QA report with zero P0 and zero P1 findings.

Version bumps are decimal only because no dependency is added. Each step updates `web/package.json`, `web/package-lock.json`, `web/src/lib/constants.ts`, and the top of `web/src/lib/changelog.ts` with a `DD MMM YYYY, H:MM AM/PM` marker and grandma-friendly words.

After a step passes QA, the orchestrator updates the baseline version in `AGENTS.md` section 5, marks the step status in `docs/07-build-order.md`, and records the completion notes in that step's `brief.md`. The specialist does not edit `AGENTS.md`.

---

## 6. Cross Cutting Guardrails

1. **Zero em dashes and zero emojis.** This includes task files, briefs, copy, code comments, changelog entries, and QA reports. Use hyphens, colons, periods, or commas. Use `lucide-react` SVG icons only.
2. **Squiggly lines still draw only.** `stroke-dashoffset: 1 -> 0` with `pathLength="1"`. The new pending QR pulse is a ring outside the QR, not a squiggle, and it must stop under `prefers-reduced-motion: reduce`.
3. **Responsive navigation split.** Desktop keeps the floating top pill bar. Mobile keeps the compact status header and the floating bottom dock. New help and tour controls use the existing split.
4. **Design tokens only.** Acid Lime `#CDF22B`, Electric Cobalt `#1E45FB`, Warm Stone `#EBEAE4` and `#F7F6F2`, Deep Forest `#124B38`, Jet Ink `#0D0F12`, `Laroka` for headings and room codes.
5. **Playful copy on every state.** Success, error, waiting, empty, and permission denial all use `buildFeedback` or copy deck constants. No raw transport text, no `alert()`.
6. **Privacy.** No file names, note text, room codes, IP addresses, TURN credentials, or candidate addresses in analytics. Only aggregate counts and coarse buckets.
7. **Ephemeral memory.** No user drop goes to localStorage or IndexedDB. Share handoff stays in IndexedDB only until claimed, with the existing short TTL.
8. **No drive by refactors.** If unrelated breakage blocks the task, label the minimal repair `OUT-OF-CONTRACT REPAIR` and surface it in the completion notes.

---

## 7. Nearby Discovery Verdict

Not built in this phase. The browser cannot enumerate Wi-Fi devices. A future consent based lobby would need:

1. A backend presence channel, likely Supabase Realtime, which is a new dependency and a whole number version bump.
2. A network fingerprint that is computed on the server, never sent to other users, and explained in a privacy notice.
3. A two sided confirmation code before any link, because a lobby of strangers must never auto connect.
4. A clear warning that carrier grade NAT can group unrelated people, so proximity is approximate even then.
5. A kill switch and a privacy review before any rollout.

The shipped substitutes are the QR scan, the six letter code, the two scan offline path, and the acoustic pairing. All of them require both people to act, which is the consent property Kingsley asked for. Full analysis is in `plans/nearby-device-discovery-feasibility.md`.

---

## 8. Acceptance Metrics

| Area | Target |
| :--- | :--- |
| Cross network relay | Deferred. Not part of the `0.19` to `0.22` acceptance. |
| Same Wi-Fi regression | Two devices on one Wi-Fi still connect. No public STUN, TURN, or relay code was added to the LAN path. |
| Connection copy | A timeout or signaling error shows `ERR_LINK_BLOCKED` with a same Wi-Fi recovery action, not `ERR_PEER_DISCONNECTED` or `ERR_ROOM_NOT_FOUND`. |
| Text fidelity | A 20 line note with leading spaces, tabs, and blank lines arrives with identical characters. Copy returns the exact text. CRLF is normalized to LF. |
| First run | At 360px with empty storage, only the pairing card reads as the primary action. The send card is collapsed but reachable in one tap. |
| Pending drop | A file picked before linking is named, shows `Waiting for a connection`, pulses the QR ring, and sends automatically once a peer joins. No duplicate send. |
| Tour | Auto shows once on the hub after first run. Skip works. Replay works from desktop header, mobile header, and How It Works. Keyboard and reduced motion pass. |
| Share target | Android installed PWA share from Gallery while the app is closed opens a pending drop. While a room is open, the share returns to that room and sends when linked. While connected, it sends immediately. A reload never duplicates a send. |
| Counter | Sending 3 files in one batch increases the public count by 3 after the cache window. Sending one note increases it by 1. Badge says files and notes. |
| Build | `npm test`, `npm run type-check`, `npm run lint`, and `npm run build` exit 0 in `web/`. |

---

## 9. Owner Actions (Kingsley)

**No owner action right now.** Cross network relay is deferred. No Metered account, Cloudflare key, Vercel environment variable, or `/api/turn` endpoint is needed for `0.19` to `0.22`.

When the relay work is resumed, the owner action is in `plans/deferred-cross-network-relay.md` section 7. At that point the owner must approve one provider, its quota, and whether a card on file is acceptable.

---

## 10. Out Of Scope

1. Cross network relay and TURN, deferred by owner decision. See `plans/deferred-cross-network-relay.md`.
2. Auto detected nearby devices, for the reasons in section 7.
3. iOS share target, because Safari does not implement it.
4. A Supabase Realtime signaling fallback. This is the next reliability lever if PeerJS cloud is blocked on a carrier, but it adds a dependency and must be a separate decision.
5. Large file throughput changes from `docs/09-large-file-throughput-and-media-transfer-spec.md`.
6. Native Android Phase 2.
7. Any change to the 16,384 byte chunk budget or the `FILE_CHUNK` header and binary pairing rule.

---

## 11. Task File Index

- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/brief.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/backend-task.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/web-task.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/ui-polish-task.md`
- `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-task.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/web-task.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/ui-polish-task.md`
- `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/qa-task.md`
- `docs/tasks/step-18-v021-guided-tour/brief.md`
- `docs/tasks/step-18-v021-guided-tour/web-task.md`
- `docs/tasks/step-18-v021-guided-tour/ui-polish-task.md`
- `docs/tasks/step-18-v021-guided-tour/qa-task.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/brief.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/backend-task.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/web-task.md`
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/qa-task.md`
- `plans/deferred-cross-network-relay.md`
- `plans/nearby-device-discovery-feasibility.md`
