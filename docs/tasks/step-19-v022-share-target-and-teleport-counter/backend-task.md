# Step 19: Backend Task - Room Preserving Share Handoff and Per Item Stats

**Device stamp:** `ASUS-LAPTOP-DNLA241D` - created - 2026-12-13

## Assigned Agent

`@ghostdrop-backend`

## Workspace Target

`web/src/sw.ts`, `web/src/lib/shareHandoff.ts`, `web/src/lib/analytics.ts`, `web/src/hooks/useGhostRoom.ts`, `api/stats.ts`, `web/api/stats.ts`, and the Node tests.

## Mandatory Pre-Read References

- `AGENTS.md`, `.agent/rules/GEMINI.md`, `.agent/BRAND.md`
- `decisions.md` D-004, D-009, D-011, D-017
- `docs/06-protocol-and-tech-spec.md` section 4
- `docs/tasks/step-19-v022-share-target-and-teleport-counter/brief.md`
- `web/src/sw.ts`
- `web/src/lib/shareHandoff.ts`
- `web/src/lib/analytics.ts`
- `web/src/hooks/useGhostRoom.ts`
- `api/stats.ts`
- `web/api/stats.ts`
- `web/vite.config.ts` share target block

## Objective

1. Make the service worker return a share to the room URL that was already open.
2. Add a fail soft `sharePayloadText` helper that never loses a link or title.
3. Count individual files and notes with a stats query that sums the count property.
4. Keep the privacy guardrails and the zero dependency rule.

Do not change the wire protocol, text normalization, or the pending store from step 17. Cross network relay is deferred, so do not add TURN or ICE code here.

---

## 1. Service Worker Return URL

`web/src/sw.ts`

Add a helper near `redirectTo`:

```ts
async function chooseShareReturnUrl(flag: '1' | 'error'): Promise<string>
```

Implementation:

```ts
async function chooseShareReturnUrl(flag: '1' | 'error'): Promise<string> {
  const origin = self.location.origin
  let candidates: URL[] = []

  try {
    const windowClients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    })
    candidates = windowClients
      .map((client) => {
        try {
          return new URL(client.url)
        } catch {
          return null
        }
      })
      .filter((url): url is URL => url !== null && url.origin === origin)
  } catch {
    candidates = []
  }

  const room = candidates.find((url) => /^\/room\/[A-Za-z0-9]+\/?$/.test(url.pathname))
  const join = candidates.find(
    (url) => url.pathname === '/join' && url.searchParams.has('room'),
  )
  const base = room ?? join ?? new URL('/', origin)

  const next = new URL(base.href)
  next.searchParams.set('shared', flag)
  return `${next.pathname}${next.search}${next.hash}`
}
```

Change `handleShareTarget`:

- Remove `redirectTo(SHARE_HANDOFF_SUCCESS_PATH)` and `redirectTo(SHARE_HANDOFF_ERROR_PATH)` calls.
- Use:

```ts
return Response.redirect(
  new URL(await chooseShareReturnUrl('1'), self.location.origin).href,
  303,
)
```

and the same with `'error'`.

Rules:

- Preserve `host=1` and `room=CODE`.
- Drop any other `shared` value before setting the new one.
- Never put file names, note text, or a title in the URL.
- If `clients.matchAll` throws, fall back to `/`.
- Keep `SHARE_HANDOFF_SUCCESS_PATH` and `SHARE_HANDOFF_ERROR_PATH` exports for backward compatibility, but the worker no longer uses them for the redirect. If the constants are unused elsewhere, keep them and mark them as legacy in a comment.
- The 303 response must remain the only response for a successful POST.
- Keep the existing size check and `saveSharePayload` behavior.
- Do not cache the share target response.

Add a unit test if the helper is exported. If it cannot be exported without a service worker global, extract the pure URL choice into `web/src/lib/shareReturn.ts`:

```ts
export interface ShareClientUrl {
  url: string
}

export function chooseShareReturnPath(clientUrls: readonly string[], origin: string, flag: '1' | 'error'): string
```

Then `sw.ts` maps `clients` to `{ url }` and calls it. This is the preferred shape because the Node harness can test it.

Step 18 already creates `web/src/lib/shareQuery.ts` with `readSharedFlag`, `stripSharedQuery`, and `wasShareClaimBoot`. Reuse it in `ShareIntakeHost` and the service worker return helper. Do not create a second version. If step 18 has not landed, stop and escalate rather than duplicating the helper.

Test cases:

1. A `/room/ABCDEF?host=1` client returns `/room/ABCDEF?host=1&shared=1`.
2. A `/join?room=ABCDEF` client returns `/join?room=ABCDEF&shared=1`.
3. A `/` client returns `/?shared=1`.
4. No client returns `/?shared=1`.
5. A `/share-target` client is ignored.
6. A cross origin client is ignored.
7. An existing `shared` value is replaced, not duplicated.
8. The error flag produces `shared=error`.

---

## 2. Share Payload Text

`web/src/lib/shareHandoff.ts`

Add:

```ts
export function sharePayloadText(payload: ShareHandoffPayload): string | null
```

Rules:

1. `const text = payload.text?.trim() ?? ''`
2. `const url = payload.url?.trim() ?? ''`
3. If `text` and `url` and `text` does not already include `url`, return `${text}\n${url}`.
4. If `text` and `url` and `text` includes `url`, return `text`.
5. If only `text`, return `text`.
6. If only `url`, return `url`.
7. If no text and no url, return `payload.title?.trim() || null`.
8. Preserve new lines inside `text`.
9. Do not decode, fetch, or validate the URL. The feed's `Open` action already validates `http:` and `https:` at render time.

Tests in `web/test/shareHandoff.test.ts`:

1. Text only.
2. URL only.
3. Text plus URL not contained.
4. Text that already contains the URL.
5. Title only.
6. All empty.
7. Text with new lines preserved.
8. A URL with trailing whitespace.

The test file imports only pure helpers, no IndexedDB.

---

## 3. Analytics Events

`web/src/lib/analytics.ts`

Keep `TeleportMetrics` and `trackFileTeleported`. Add:

```ts
export function trackNoteTeleported(metrics: TeleportMetrics): void {
  trackEvent('note_teleported', {
    count: metrics.count,
    total_bytes: metrics.totalBytes,
    size_bucket_mb: formatSizeBucket(metrics.totalBytes),
    ttl: metrics.ttl,
  })
}
```

Rules:

- `count` is `1` per note.
- `total_bytes` is the UTF-8 byte length, not the character length.
- No text content, no file name, no room code, no device name.
- The forbidden key sanitizer already blocks `text`, `content`, `note`, `room`, and `code`. Do not add a property that trips it accidentally.
- `trackFileTeleported` already sends `count`, `total_bytes`, `size_bucket_mb`, and `ttl`. Keep the shape.

`web/src/hooks/useGhostRoom.ts`:

- Import `trackNoteTeleported` and `textByteLength`.
- In `sendText`, after a successful `engine.send(...)` and after the store item is added, call:
  ```ts
  trackNoteTeleported({
    count: 1,
    totalBytes: textByteLength(value),
    ttl: preset,
  })
  ```
- Do not call it in the catch branch.
- Do not call it when the engine send throws.
- Multi peer sends still count once, because this is one user action.
- Keep `trackFileTeleported` in `sendFiles` with `count: sent`. `sent` already counts per file, not per transport.

---

## 4. Stats Query

`api/stats.ts` and `web/api/stats.ts`

Replace the HogQL query with:

```sql
SELECT sum(ifNull(toFloat(properties.count), 1)) AS total
FROM events
WHERE event IN ('file_teleported', 'note_teleported')
```

Rules:

1. Keep the 4 second timeout.
2. Keep the Project ID default `@current`.
3. Keep `Authorization: Bearer`.
4. Keep `Cache-Control: public, s-maxage=600, stale-while-revalidate=1200`.
5. Parse `data.results[0][0]`.
6. Accept a number or a numeric string.
7. Require a finite value `>= 0`.
8. Return `FALLBACK_STATS` on any failure.
9. Keep `activeRooms: 1`.
10. Do not count `$pageview`, `room_created`, or `peer_connected`.
11. Do not expose the PostHog read key.
12. Do not log the raw query result.

Before shipping, run the query in the PostHog SQL editor:

1. Confirm `ifNull`, `toFloat`, and `sum` work in this project.
2. Confirm an old `file_teleported` event without `count` is counted as 1.
3. Confirm a batch event with `count: 3` adds 3.
4. Confirm a `note_teleported` event adds 1.

If a function is unavailable, use the simplest working equivalent and record the exact query in the completion notes. Do not silently fall back to `count()`.

Optional: add a `?debug=1` check that returns the query and count? Do not add a public debug surface. QA can run the query in PostHog.

---

## 5. Tests

Add to `web/tsconfig.test.json` include:

- `src/lib/shareReturn.ts`
- `src/lib/shareHandoff.ts`
- `test/shareReturn.test.ts`
- `test/shareHandoff.test.ts`

`shareHandoff.ts` imports `Blob` and `indexedDB` only inside functions, so the pure helper can be imported in Node. If the import drags a DOM type that fails under the test config, extract `sharePayloadText` into a small `web/src/lib/shareText.ts` with no IndexedDB import and re-export it from `shareHandoff.ts`. Prefer the extraction if the test compiler complains.

Commands from `web/`:

```text
npm test
npm run type-check
npm run lint
npm run build
```

All four exit 0.

Manual backend checks:

1. `curl -I` the share target with a GET. It must not hit the POST branch.
2. A real multipart POST to `/share-target` returns 303 and a `Location` that preserves the room path.
3. `/api/stats` returns a number and no personal data.
4. The PostHog query total changes by the expected amount after a known test event.

---

## 6. Completion Notes

Append to the step brief:

- exact files changed
- the final HogQL query
- the PostHog SQL editor result for a batch and a note
- the measured share return URL for host, guest, and no client
- any test that could not run in Node and why
