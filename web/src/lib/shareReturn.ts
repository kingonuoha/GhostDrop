/**
 * Room preserving share return path.
 * Source: docs/06-protocol-and-tech-spec.md section 4, decisions.md D-028.
 *
 * A finished share has to land where the person already is. The service worker
 * cannot know which room is open unless it asks the live window clients, so the
 * choice lives here as pure string work. That keeps the Node harness able to
 * test it with no service worker global in sight.
 *
 * Rules:
 * 1. A live `/room/CODE` client wins, and its `host=1` survives the trip.
 * 2. A live `/join?room=CODE` client comes next, and `room=CODE` survives.
 * 3. No live client falls back to `/`, exactly as the old fixed redirect did.
 * 4. A `/share-target` client and a cross origin client are never a candidate.
 * 5. Only the `shared` flag is written, and it replaces any stale value. No
 *    share content, file name, note text, or title ever reaches a URL.
 */

/** What the `shared` flag carries back to the app. */
export type ShareReturnFlag = '1' | 'error'

/** `/room/ABCDEF` and `/room/ABCDEF/` are both a live host room. */
const ROOM_PATH_PATTERN = /^\/room\/[A-Za-z0-9]+\/?$/
const JOIN_PATH = '/join'
const SHARE_TARGET_PATH = '/share-target'

function parseCandidate(rawUrl: string, origin: string): URL | null {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }

  if (parsed.origin !== origin) return null
  if (parsed.pathname === SHARE_TARGET_PATH) return null
  return parsed
}

/**
 * Resolves the path a completed share returns to, with `shared=<flag>` set.
 * Never throws for a plausible origin: the service worker always passes its
 * own `self.location.origin`.
 */
export function chooseShareReturnPath(
  clientUrls: readonly string[],
  origin: string,
  flag: ShareReturnFlag,
): string {
  const candidates: URL[] = []
  for (const rawUrl of clientUrls) {
    const candidate = parseCandidate(rawUrl, origin)
    if (candidate) candidates.push(candidate)
  }

  const room = candidates.find((url) => ROOM_PATH_PATTERN.test(url.pathname))
  const join = candidates.find(
    (url) => url.pathname === JOIN_PATH && url.searchParams.has('room'),
  )
  const base = room ?? join ?? new URL('/', origin)

  // Copied first, so `set` replaces a stale `shared` value in place instead of
  // appending a duplicate flag.
  const next = new URL(base.href)
  next.searchParams.set('shared', flag)
  return `${next.pathname}${next.search}${next.hash}`
}
