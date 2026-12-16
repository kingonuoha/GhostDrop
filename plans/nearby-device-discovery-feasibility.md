# Nearby Device Discovery Feasibility

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## 1. The Request

Kingsley asked for a bonus feature: when two people are on the same Wi-Fi, GhostDrop should show a list of nearby devices. Selecting a device would require both people to enter a code before linking, so strangers cannot connect without consent.

This document answers one question: can a browser do that today, at zero cost, with no new dependency?

**Answer: no.** The rest of this document records why, what the safe alternatives are, and what a future version would need.

---

## 2. What The Browser Actually Allows

| Capability | What it does | Why it does not give a nearby list |
| :--- | :--- | :--- |
| WebRTC `RTCPeerConnection` | Opens a data channel between two peers once they have exchanged an offer and an answer. | There is no discovery message. Both sides need a signaling path first. A candidate is an address, not a device identity, and the browser hides local addresses behind mDNS in most public origin cases. |
| Local Network Access permission | Chrome 142 and later can prompt before a public page talks to a local address. Chrome 145 split it into `local-network` and `loopback-network`. | It gates requests. It does not enumerate devices, and it exposes no list. |
| `fetch`, WebSocket, WebTransport | Can reach a known local address. | You must already know the address. There is no scan API, and port scanning is blocked or impractical. |
| mDNS and SSDP | The operating system can discover printers, speakers, and TVs. | Not exposed to web pages. No browser API for multicast DNS or SSDP. |
| Web Bluetooth | Can connect to a known peripheral. | Central role only, cannot advertise, no iOS or Firefox support. Already rejected in D-023. |
| WebUSB and Web Serial | Can talk to a user selected device. | Requires a physical cable or a user gesture per device. Not a Wi-Fi list. |
| `getInstalledRelatedApps` | Lists related apps installed on the same device. | Not nearby devices, and it is for app handoff, not discovery. |
| BroadcastChannel | Talks between tabs of the same browser profile. | Same device only. Already used as the same device shortcut in `offlineDirectEngine.ts`. |

The important consequence: a browser cannot be the first mover in a local discovery protocol. Something must already be listening at a known address, or a server must introduce the two peers.

---

## 3. Options Considered

### Option A: Server side presence lobby

A backend channel lists users who are online, grouped by a coarse network fingerprint such as a hashed public IP and a time bucket. Each entry shows a random display name. Selecting one requires both sides to confirm a short code.

Why it is not true proximity:

1. Carrier grade NAT puts thousands of unrelated phone users behind one public IP, so the list would be wrong on mobile data.
2. A home Wi-Fi with several family members is a genuinely shared network, so the list would be plausible there, but a coffee shop or office is also shared.
3. The server learns who is on which network. That needs a privacy notice and a retention rule.
4. Supabase Realtime, or an equivalent, is a new dependency. Under the AGENTS version rule that forces a whole number bump.
5. A stranger list without mutual consent is a safety risk. A code confirmation helps, but the social engineering surface remains.

**Verdict:** technically possible, not a zero cost zero risk change, and not actually "same Wi-Fi detection". Defer.

### Option B: Local helper or native app

A small desktop helper advertises a service with mDNS. A native Android app uses `NsdManager` or the Android 17 local network permission. The web app could then ask the helper for a list.

This is the only way to get real proximity. It is also a second product surface: installers, updates, firewall prompts, OS permissions, and platform review. It belongs to Phase 2, not this recovery batch.

**Verdict:** real but out of scope.

### Option C: Local signaling server on the LAN

The dev and preview server already embeds a PeerJS server and can expose `/peers` when `allow_discovery` is on. On a production PWA this does not exist, and an HTTPS page cannot open a plain `ws://` connection to a random LAN server without mixed content and Local Network Access problems.

**Verdict:** useful for development, not a product feature.

### Option D: Acoustic proximity

The existing `acousticModem.ts` sends a pairing token over sound. Sound only travels a short distance, so it is a physical proximity check that both people must perform. It already exists and is consent based.

**Verdict:** keep and improve the explanation. Do not call it a device list.

### Option E: QR and code as the nearby path

The host shows a QR. The guest scans it. Both screens show what is happening. This is the current path, and it already requires both people to act. The missing piece is clarity, not discovery.

**Verdict:** invest in the pending drop card, the tour, and the two scan explanation. That is what steps 17 and 18 do.

---

## 4. Decision

1. Do not build an auto detected nearby list in versions `0.19` to `0.22`.
2. Do not add a presence backend or a new dependency for this request.
3. Keep the QR, six letter code, two scan offline link, and acoustic pairing as the consent based proximity paths.
4. If Kingsley still wants a lobby later, start a new decision with these preconditions:
   - A written privacy notice that names the network fingerprint and its retention.
   - Server side grouping only. No raw IP ever reaches another user.
   - A mutual six digit confirmation before any data channel opens.
   - A kill switch and a per room report control.
   - A new dependency approval, which means a whole number version bump.
   - A QA pass on carrier grade NAT, shared offices, and public Wi-Fi.

---

## 5. What The User Sees Instead

| Situation | Current path | Improvement in this batch |
| :--- | :--- | :--- |
| Same Wi-Fi, no internet | Two scan offline link | Pending card names the queued file, QR pulses, tour explains the two scans, host reply scanner is one tap. |
| Same Wi-Fi, internet | One QR scan | Tour and first run hierarchy make the QR the obvious first action. |
| Different networks | Cloud signaling plus TURN relay | Step 16 adds TURN and a `Safe relay` chip, so this path finally works. |
| Nearby phone, no camera | Six letter code or acoustic | Code entry remains, sound stays under `More ways to link`. |

The product answer to "who is nearby" is "the person you are already standing next to, with a code you both can see". That is a safer promise than a list that cannot be verified.
