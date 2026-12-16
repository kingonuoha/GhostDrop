# Deferred: Cross Network Relay (TURN)

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

**Status:** DEFERRED by owner on 2026-12-13. Do not build in `0.19` to `0.22`. Resume only when the owner approves a relay provider, a quota, and a cost model.

## 1. What Is Deferred

The cross network fix for pairs like:

- PC on home Wi-Fi to phone on mobile data.
- Phone on carrier A to phone on carrier B.
- Office network to home network.

Same Wi-Fi already works. Nothing in the active steps changes that path.

## 2. Why It Is Needed

A public HTTPS origin currently receives STUN servers only. STUN discovers a public address. It cannot fix a symmetric carrier grade NAT, which is common on mobile data. RFC 8835 requires TURN for endpoint dependent NAT mapping. PeerJS only brokers the session and does not relay data.

Without TURN, those pairs fail ICE and fall back to the same Wi-Fi offline link, which cannot cross networks.

## 3. Provider Research

### 3.1 Metered Open Relay

| Item | Detail |
| :--- | :--- |
| Free allowance | 20 GB per month on the Open Relay page |
| Card | No card required for the no-card path |
| Endpoint | `GET https://<app>.metered.live/api/v1/turn/credentials?apiKey=<key>` |
| Response | An `iceServers` array with STUN plus TURN on ports 80 and 443, UDP, TCP, TLS |
| Catch | New accounts may only see the 500 MB Free Trial plan. The 20 GB Open Relay allowance is not guaranteed. |
| 500 MB plan | Too small for 10k transfers. Do not ship production on 500 MB. |

### 3.2 Cloudflare Realtime TURN

| Item | Detail |
| :--- | :--- |
| Free allowance | 1,000 GB per month, then 0.05 USD per GB |
| Card | Billing setup is reported to require a card even inside the free allowance |
| Endpoint | `POST https://rtc.live.cloudflare.com/v1/turn/keys/<id>/credentials/generate-ice-servers` |
| Response | `{ iceServers: [...] }` with STUN plus TURN on UDP 3478, TCP 3478, TLS 5349, TLS 443 |
| Catch | The card requirement conflicts with a strict no-card policy. |

### 3.3 Self Hosted coturn

- Software is free.
- Needs a public server, a public IP, TLS, monitoring, and bandwidth.
- Oracle Cloud Always Free gives 10 TB outbound per month, but signup needs a credit card for identity verification.
- A home PC with a public IP can work, but residential CGNAT, port forwarding, power, and security make it fragile.
- Not zero ops.

### 3.4 Public shared TURN

The old `openrelayproject` public credential was retired in 2026. Public shared relays are gone or unreliable. Do not hardcode one.

## 4. Capacity Math

Assumptions: Metered counts ingress plus egress, so a 1 MB file uses about 2 MB. TURN is used only by the share of transfers that cannot connect directly.

| Monthly mix | Relayed | Average size | Usage | 500 MB? | 20 GB? | 1 TB? |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| 10k notes | 3,000 | 2 KB | 12 MB | Yes | Yes | Yes |
| 10k screenshots | 3,000 | 500 KB | 3 GB | No | Yes | Yes |
| 10k photos | 3,000 | 2 MB | 12 GB | No | Yes | Yes |
| 10k photos, 50% relayed | 5,000 | 2 MB | 20 GB | No | At limit | Yes |
| 10k large photos | 3,000 | 5 MB | 30 GB | No | No | Yes |
| 10k videos | 3,000 | 20 MB | 120 GB | No | No | Yes |

For 1k users and 10k transfers per month:

- 500 MB is a demo quota. It covers notes and small screenshots only.
- 20 GB fits screenshot-sized transfers. It does not fit large photos or videos.
- 1 TB is the only free tier with comfortable headroom.

## 5. Proposed Architecture When Resumed

### 5.1 `/api/turn`

Add `api/turn.ts` at the repository root and `web/api/turn.ts` for a `web` root deployment.

`GET /api/turn` returns:

```ts
export interface TurnResponse {
  configured: boolean
  iceServers: RTCIceServer[]
  expiresAt: number | null
  provider: 'metered' | 'cloudflare' | 'static' | 'none'
}
```

Provider switch:

| `TURN_PROVIDER` | Variables | Notes |
| :--- | :--- | :--- |
| `metered` | `METERED_APP_NAME`, `METERED_API_KEY` | 20 GB free if available |
| `cloudflare` | `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | 1 TB free, card likely |
| `static` | `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` | Local or emergency |
| none | none | STUN only |

Rules:

1. Missing environment returns 200 with `configured: false`.
2. Upstream failure returns 200 with `configured: true, iceServers: []`, never a raw body.
3. Validate every `urls` entry. Allow `stun:`, `turn:`, `turns:`.
4. Drop port 53 URLs. Browsers block them.
5. Keep UDP, TCP, port 80, TLS 443 variants.
6. `Cache-Control: no-store`.
7. Same origin check on `Origin` and `Sec-Fetch-Site`.
8. Never log the key, token, username, or credential.
9. Metered credentials can take up to two minutes to propagate.
10. Do not force `iceTransportPolicy: 'relay'`.

### 5.2 Client ICE resolver

New `web/src/lib/p2p/iceConfig.ts` with no PeerJS import:

```ts
export function isPrivateLanHost(hostname: string): boolean
export function buildStaticIceServers(env?, hostname?): RTCIceServer[]
export function mergeIceServers(base, extra): RTCIceServer[]
export function parseTurnResponse(value: unknown): TurnResponse | null
export function filterBrowserSafeIceUrls(server: RTCIceServer): RTCIceServer | null
export async function resolveIceServers(options?): Promise<RTCIceServer[]>
export function primeIceServers(): void
export function resetIceServerCache(): void
```

Behavior:

- Private LAN or hotspot origin returns the static list immediately. Default `[]`.
- Public origin reads static `VITE_TURN_*` first, then `/api/turn`.
- Cache the result for 45 minutes.
- Warm the cache after the launch gate.
- Cold fetch cap 1,500 ms.
- Any failure returns the static STUN list. Never throws.
- `PeerJsEngine` gains `resolveIceServers?: () => Promise<readonly RTCIceServer[]>` and resolves once before creating the Peer.
- Keep `buildIceServers` and `isPrivateLanHost` as re-exports.

### 5.3 Connection path detection

- Extend `PeerInfo` with `connectionPath?: 'direct' | 'relay' | 'unknown'`.
- Add `peer:path` to `P2PEventMap`.
- After a channel opens, read `connection.peerConnection.getStats()`, find the nominated succeeded candidate pair, and inspect the local candidate type.
- `relay` means relay. `host`, `srflx`, `prflx` mean direct. Otherwise unknown.
- Emit once per peer. A failed stats read shows nothing, never a guess.
- Bridge copy: `Direct link`, `Safe relay`, and one helper line.

### 5.4 UI

- Show the path chip only when a peer is linked and the path is known.
- `Safe relay` helper: `Your networks needed a helper, so GhostDrop took a safer route.`
- Connection help:
  - `Same Wi-Fi is the fastest route.`
  - `Different networks use a safe relay when one is available.`
  - `A VPN or office firewall can block the link. Try turning it off for a moment.`
- Keep `ERR_LINK_BLOCKED` copy from the active text step.
- Never use TURN, STUN, ICE, NAT, or candidate in visible copy.

## 6. Testing When Resumed

1. `/api/turn` with no env returns `configured: false`.
2. Metered or Cloudflare env returns a TURN entry with no port 53.
3. Private LAN origin makes no `/api/turn` request.
4. PC on Wi-Fi to phone on mobile data connects in 12 seconds or less.
5. Reverse direction passes.
6. Two phones on different carriers pass.
7. Same Wi-Fi still selects a direct pair and shows `Direct link`.
8. Same Wi-Fi with TURN configured uses no relay allocation.
9. TURN removed: same Wi-Fi still works, cross network fails with the playful card.
10. `npm test`, `type-check`, `lint`, `build` exit 0.

## 7. Decision Gate To Resume

Do not start the relay work until all of these are true:

1. The owner approves a provider and a quota.
2. The provider does not require a card, or the owner accepts a card on file with a zero spend cap.
3. The owner accepts the capacity math in section 4.
4. A QA device on mobile data is available for the cross network matrix.
5. The active `0.22` share and counter work is signed off, or the owner explicitly reprioritizes.

## 8. Active Work Without TURN

The active steps `0.19` to `0.22` still fix:

- Text formatting and note fidelity.
- Honest connection failure copy and the same Wi-Fi recovery action.
- First run hierarchy, pending drop, QR pulse, auto send.
- Paste and drop ergonomics.
- Replayable guided tour.
- Room preserving share target.
- Per item teleport counter for files and notes.

Cross network stays a known limitation until this deferred plan is approved.
