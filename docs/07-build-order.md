# 07-build-order.md: GhostDrop Sequential Agent Build Order

> **Orchestrator Gate Rule:** Do not advance to Step `N+1` until Step `N` has been verified against its acceptance criteria and signed off.

---

## Step-by-Step Build Sequence (21 Gates)

1. **Step 1: Stage UI Design Import and Audit (`ghostdrop-orchestrator`)**
   - Verify Stage/Stitch design exports are placed in `design/` or `docs/design/`.
   - Audit screen designs against `docs/design.md` and `docs/01-wireframe-and-pages.md`.
2. **Step 2: Vite + React + TypeScript + Tailwind + Tokens Scaffold (`ghostdrop-web`)**
   - Initialize Vite React-TS app, install `lucide-react`, load `docs/laroka.otf` (`Laroka` font), and wire `docs/tokens/tokens.css` and `docs/tokens/tokens.json`.
   - Build reusable `<SquiggleLine />` and `<SquiggleCardBg />` SVG components with `pathLength="1"` self-drawing animation (`stroke-dashoffset: 1 -> 0`), Nested Circle-Icon Pill buttons, Desktop Floating Top Pill Bar / FAB, and Mobile Sleek Floating Bottom Navbar.
3. **Step 3: P2P Wire Protocol, 16KB File Streamer and Signaling Adapter (`ghostdrop-backend`)**
   - Implement `src/types/protocol.ts`, `src/lib/p2p/adapter.ts`, `src/lib/p2p/peerjsEngine.ts` (`0.peerjs.com` multi-peer host/client rooms), and `src/lib/p2p/fileStreamer.ts` (`16,384-byte` chunks with `bufferedAmountLowThreshold` backpressure + `FILE_ACK`).
4. **Step 4: Ephemeral Memory Store and TTL Self-Destruct Janitor (`ghostdrop-backend` + `ghostdrop-web`)**
   - Implement `useGhostRoom.ts` and `useTtlJanitor.ts` with live countdown timers (`15m`, `50m`, `24h`, `Burn on Copy`), automatic `URL.revokeObjectURL` cleanup, and `beforeunload` memory scrub.
5. **Step 5: Desktop/Tablet Host View and Connected Workspace UI (`ghostdrop-web`)**
   - Build Screen 1 (Pairing Hub with `#CDF22B` QR card + `#1E45FB` Dropzone + Desktop Top Pill Bar) and Screen 2 (Connected Multi-Peer Workspace with `<SquiggleConnectionBridge />`, global `Ctrl+V` paste listener, drag-and-drop file streamer, and Live Transfer Feed).
6. **Step 6: Mobile Web Join View, Sleek Bottom Navbar and Built-in In-App QR Scanner (`ghostdrop-web`)**
   - Build Screen 3 (`/join?room=XXXXXX` thumb-zone mobile deck + Sleek Floating Bottom Navbar) and Screen 4 (`QrScannerModal` using `jsQR` + 6-character `Laroka` code input + playful camera-shy fallback).
7. **Step 7: Installable PWA and Web Share Target API (`ghostdrop-web` + `ghostdrop-backend`)**
   - Configure `vite-plugin-pwa`, `manifest.webmanifest` (`share_target`), and `src/sw.ts` (`POST /share-target` handoff) so mobile users can share screenshots directly from their OS share menu into GhostDrop.
8. **Step 8: Playful Microcopy, Zero Emojis / Zero Em-Dashes, Self-Drawing Squiggle and Reduced-Motion Polish (`ghostdrop-ui-polish`)**
   - Audit every success toast, error state, empty state, SVG icon, and TTL poof animation against `docs/design.md`, `docs/02-brand-persona-and-copy.md`, and `docs/05-motion-spec.md`.
9. **Step 9: Comprehensive 6-Gate QA Audit (`ghostdrop-qa`)**
   - Execute all checks in `docs/08-qa-checklist.md` and write `docs/tasks/<slug>/qa-report.md`.
10. **Step 10: v0.7 Offline, Hotspot, Camera, TTL and UX Fixes (`ghostdrop-backend` -> `ghostdrop-web` -> `ghostdrop-ui-polish` -> `ghostdrop-qa`)**
   - Same-port `/peerjs` signaling, `/__ghostdrop/lan-info`, offline ICE, `burnOnRead` protocol, dynamic device identity, QR camera fallback, `BURN_ON_COPY` sync, clipboard and share actions. Signed off PASS.
11. **Step 11: Improvements (`docs/tasks/step-11-improvements/`)** (`ghostdrop-backend` -> `ghostdrop-ui-polish` -> `ghostdrop-web` -> `ghostdrop-qa`)
   - Resumed 2026-10-24 after Steps 12, 13 and 14, rebased onto `0.13` and shipped at version `0.14` (zero new dependencies).
   - Receiver live progress (`ChunkReceiver.onStart` plus placeholder promotion), `SUCCESS_FILE_RECEIVED` arrival toast, manual `Remove item now` burn, desktop timer popover with one global TTL publisher (`RoomShellSync`), in-room QR drawer, mobile `<SquiggleConnectionBridge />`, safe `http/https` links with expandable notes, `Show all (N)` feed toggle, lazy `QrScannerModal` (`jsqr` isolated), boot share handoff sweep, `HowItWorks` alerts section removed, and five second auto-closing toasts with a drain bar.
   - **Status: Signed off PASS.** QA report `docs/tasks/step-11-improvements/qa-report.md` records 12 of 12 items, 6 of 6 gates, 0 P0, 0 P1, one open P2 manual two device run, one open P3 768px measurement, and 10 findings fixed in session. Entry chunk `222.67 kB` raw, `jsqr` isolated, precache 18 entries, `type-check`, `lint` and `build` all exit `0`.
12. **Step 12: v0.8 Coming Soon Wall and Teaser Animation (`ghostdrop-ui-polish` -> `ghostdrop-web` -> `ghostdrop-qa`)**
   - Gate every route behind a public teaser rendered above `GhostRoomProvider` so no signaling or room state is consumed while locked.
   - Hidden unlock gestures only: `Ctrl+Alt+C` on desktop and tapping the GhostDrop logo 3 times fast on any device, persisted in `localStorage`.
   - Live countdown to 23 October 2026 13:00 local with a live state at zero and no auto-launch.
   - Full-bleed brand colour slabs drifting up, right, down, and left on 18s to 30s loops, `translate3d` only, with a mandatory reduced-motion override and a Warm Stone legibility scrim. Recorded as D-015. Signed off PASS.
13. **Step 13: v0.11 Total Offline and Hotspot Direct WebRTC Bridge (`ghostdrop-backend` -> `ghostdrop-ui-polish` -> `ghostdrop-web` -> `ghostdrop-qa`)**
   - Build `compactSdp.ts`, `iceUnmask.ts`, and `offlineDirectEngine.ts` (`P2PSignalingAdapter` over native `RTCPeerConnection` + `RTCDataChannel` + `BroadcastChannel` shortcut) so two cached PWAs on the same Wi-Fi or phone hotspot connect with zero internet and zero server via a 2-step QR or copyable Offline Code (`GD1...` / `#gd=...`) handshake.
   - Fix `navigator.onLine` false positives on offline Wi-Fi/hotspots with fast `2,500ms` signaling failover and unmask RFC1918 hotspot IPv4 `host` candidates when mobile data is ON or OFF. Recorded as D-016.
   - Version `0.10` to `0.11` (zero new dependencies).
   - **Status: Signed off PASS.** QA report `docs/tasks/step-13-v011-total-offline-and-hotspot-direct-bridge/qa-report.md` records 0 P0, 0 P1, 0 P2, 5 P3 at version `0.11`. `type-check`, `lint`, and `build` all exit `0`. Token length exceeds the plan estimate (P3-1, measured 231 to 405 chars) but shipped QR pitch stays at or above `2.96 px`.
14. **Step 14: v0.12 Grandma Changelog, Google Sheets Feedback and PostHog Analytics**
   - `/whats-new` with date-time markers, in-app feedback to Google Sheets, privacy-first PostHog events and a cached `/api/stats` counter. Recorded as D-017, D-018 and D-019. Signed off PASS at `0.12`.
15. **Step 15: v0.17 GD2 Binary Offline Token, Acoustic Pairing and Compact Pairing Card (`ghostdrop-backend` -> `ghostdrop-ui-polish` -> `ghostdrop-web` -> `ghostdrop-qa`)**
   - Add `GD2.` bit-packed tokens with peer id and device name omitted, 3 candidate cap and safe fallback to `GD1Z.`, so a realistic offer drops from ~423 to ~115 characters and the reply QR from version 13 to version 6.
   - Add `acousticModem.ts`, a zero dependency dual band 16-FSK channel with CRC-16-CCITT, so the guest can return the reply by sound and the host can complete with no laptop camera.
   - Add a zero dependency Node test harness (`npm test`, 31 cases) covering codec round trips, legacy tokens and acoustic frame DSP.
   - Compact the pairing card: guest sound CTA plus Copy and Share pills, host Scan and Listen row plus a single inline paste pill, offline QR at 248.
   - Version `0.16` to `0.17` (zero new dependencies). Recorded as D-022.
   - **Status: Signed off PASS.** QA report `docs/tasks/step-15-v017-offline-codec-and-acoustic/qa-report.md` records 0 P0, 0 P1, 5 P2, 10 P3, 31 of 31 tests and all four commands at exit `0`. Real room sound remains a manual two device check.
16. **Step 16: v0.19 Text Fidelity and Honest Connection Copy (`ghostdrop-backend` -> `ghostdrop-ui-polish` -> `ghostdrop-web` -> `ghostdrop-qa`)**
    - Replace the single line note input with a formatting safe textarea, normalize CRLF only, cap notes at 64 KiB, and render received notes with preserved new lines, indentation, and tabs at every length.
    - Replace the wrong `ERR_ROOM_NOT_FOUND` / `ERR_PEER_DISCONNECTED` blame on timeout and signaling errors with `ERR_LINK_BLOCKED`, a same Wi-Fi recovery action, and a two line help disclosure.
    - Version `0.18` to `0.19` (zero new dependencies).
    - **Status: PASS WITH MANUAL CHECKS.** QA report `docs/tasks/step-16-v019-text-fidelity-and-connection-copy/qa-report.md` records 0 P0, 0 P1, 3 P2 evidence bundles, 2 P3, 43 of 43 tests and all four commands at exit `0`. Manual checks owed: two device same Wi-Fi run, 360/768/1440 viewport and pointer run, installed PWA plus camera plus offline navigation.
17. **Step 17: v0.20 First Run Clarity, Pending Drop and Upload Ergonomics (`ghostdrop-web` -> `ghostdrop-ui-polish` -> `ghostdrop-qa`)**
    - Replace the one shot pending drop with an observable in memory store. A file or note picked before linking stays on the hub, is named in a pending card, pulses the QR ring, and sends itself when a peer joins.
    - Collapse the mobile send card until one tap, keep desktop two cards, and make paste and drag and drop obvious on the upload card.
    - Version `0.19` to `0.20` (zero new dependencies).
    - **Status: PASS WITH MANUAL CHECKS.** QA report `docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/qa-report.md` records 0 P0, 0 P1, 0 P2, 4 P3, 43 of 43 tests and all four commands at exit `0`. Manual checks owed: M1 to M10 in the report, including the two device auto send, duplicate guard, share target, camera, clipboard, drag, offline handshake and TTL runs.
18. **Step 18: v0.21 Replayable Guided Tour (`ghostdrop-web` -> `ghostdrop-ui-polish` -> `ghostdrop-qa`)**
    - Add a four step spotlight tour that auto shows once on a clean hub, traps focus, respects reduced motion, and never opens on a share claim, a room route, a linked room, or a waiting drop.
    - Add replay entry points in the desktop top bar, the mobile status header, and How It Works.
    - Version `0.20` to `0.21` (zero new dependencies).
    - **Status: PASS WITH MANUAL CHECKS.** QA report `docs/tasks/step-18-v021-guided-tour/qa-report.md` records 0 P0, 0 P1, 0 P2, 8 P3, 43 of 43 tests and all four commands at exit `0`. F-01 and F-02 are closed on measured evidence. F-06 is code fixed with the live scroll re-measure owed. Manual checks still owed: two device transfer and peer guard, iOS safe area and scroll restore, screen reader order, install nudge visual, F-06 live re-measure, and the halted browser re-run list. Browser testing remains halted by owner request.
19. **Step 19: v0.22 Share Target End To End and Per Item Teleport Counter (`ghostdrop-backend` -> `ghostdrop-web` -> `ghostdrop-qa`)**
    - Make the service worker return a share to the room URL that was already open, claim on every route, send immediately when linked, and stage a pending drop with the QR open when not.
    - Preserve link only and title only shares, explain Android only share target support, and count individual files and notes in `/api/stats` and the public badge.
    - Version `0.21` to `0.22` (zero new dependencies).
    - **Status: PASS WITH MANUAL CHECKS.** QA report `docs/tasks/step-19-v022-share-target-and-teleport-counter/qa-report.md` records 0 P0, 0 P1, 0 P2, 1 P3, 65 of 65 tests and all four commands at exit `0`. Manual checks owed: all 11 Android WebAPK share scenarios, one live service worker `Location` header, 3 files plus 1 note adding 4 after the cache window, live PostHog body inspection, and 360/768/1024/1440 overflow. Delete the two `step19-probe-note` events in PostHog to remove the +2 counter offset. Browser testing remains halted by owner request.
20. **Deferred: Cross Network Relay (TURN)**
    - A provider switched `/api/turn`, client ICE resolver, and `Direct link` / `Safe relay` path chip were designed but not scheduled.
    - **Status: Deferred by owner on 2026-12-13.** No build task. See `plans/deferred-cross-network-relay.md` for the provider research, capacity math, code design, and the decision gate to resume.
    - Same Wi-Fi direct transfer remains the active path and must not regress.
21. **Step 21: Nearby Device Discovery Decision**
    - An auto detected nearby list is not possible in a browser. `plans/nearby-device-discovery-feasibility.md` records the evidence and the consent rules for a future backend lobby.
    - **Status: Deferred.** No build task. Revisit only with a new dependency approval and a privacy review.
