/**
 * One memory cell for the guided tour.
 * Source: docs/tasks/step-18-v021-guided-tour/web-task.md section 3,
 * decisions.md D-027 item 3.
 *
 * The tour auto shows once per browser and then stays quiet until someone asks
 * for it again. Only a `'1'` value is written, and every read and write is
 * wrapped: a browser with storage blocked (private mode, a locked down profile)
 * simply sees the tour again next visit, which is the safe failure. No user
 * content, no room code, and no device name ever lands in this key.
 */

/** Versioned so a materially different tour in a later release can use `v2`. */
export const TOUR_COMPLETED_KEY = 'ghostdrop.tour.v1.completed'

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    // A blocked or absent localStorage must never break the page.
    return null
  }
}

/** True when this browser has finished or dismissed the tour before. */
export function hasCompletedTour(): boolean {
  try {
    return storage()?.getItem(TOUR_COMPLETED_KEY) === '1'
  } catch {
    return false
  }
}

/** Remembers the tour. A blocked write is a soft miss, never an error. */
export function markTourCompleted(): void {
  try {
    storage()?.setItem(TOUR_COMPLETED_KEY, '1')
  } catch {
    // Storage blocked: the tour still closes, it just may greet again later.
  }
}

/** Tests only. Clears the memory so a fresh first visit can be simulated. */
export function resetTourCompletion(): void {
  try {
    storage()?.removeItem(TOUR_COMPLETED_KEY)
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
