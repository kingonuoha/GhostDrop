/**
 * The `?shared=1` boot flag and its one time strip.
 * Source: docs/06-protocol-and-tech-spec.md section 4, decisions.md D-004, D-028.
 *
 * The share claim needs to know whether this page life started on a share URL,
 * but the claim strips the flag synchronously so a refresh cannot replay it. A
 * live read after that point cannot tell a plain boot from a live claim, so the
 * flag is captured once at module load. The guided tour uses that captured
 * value to stay closed on a share boot, and step 19 reuses the same helpers so
 * the app never grows a second copy.
 *
 * Written against `globalThis` with narrow local types on purpose: the service
 * worker build compiles this file under the WebWorker lib, which has no
 * `window`.
 */

type BrowserScope = {
  location?: {
    href?: string
    search?: string
  }
  history?: {
    replaceState?: (data: unknown, title: string, url?: string) => void
  }
}

function browserScope(): BrowserScope {
  return globalThis as BrowserScope
}

function readFlagFromSearch(): string | null {
  const search = browserScope().location?.search
  if (typeof search !== 'string' || search.length === 0) return null

  try {
    return new URLSearchParams(search).get('shared')
  } catch {
    return null
  }
}

/** Captured before any effect can strip it. */
const SHARED_FLAG_AT_BOOT = readFlagFromSearch()

/** Live read of the `shared` flag, for the caller that owns the claim. */
export function readSharedFlag(): string | null {
  return readFlagFromSearch()
}

/** Removes only the `shared` flag, so the rest of the URL survives untouched. */
export function stripSharedQuery(): void {
  const scope = browserScope()
  const href = scope.location?.href
  const replaceState = scope.history?.replaceState
  if (typeof href !== 'string' || typeof replaceState !== 'function') return

  let url: URL
  try {
    url = new URL(href)
  } catch {
    return
  }

  if (!url.searchParams.has('shared')) return

  url.searchParams.delete('shared')
  const next = `${url.pathname}${url.search}${url.hash}`
  replaceState.call(scope.history, null, '', next)
}

/**
 * True when this page life booted on a share claim URL, even after the claim
 * already stripped the flag.
 */
export function wasShareClaimBoot(): boolean {
  return SHARED_FLAG_AT_BOOT !== null
}
