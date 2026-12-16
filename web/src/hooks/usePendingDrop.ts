/**
 * Subscribes a component to the in memory pending drop.
 * Source: decisions.md D-026 item 2.
 *
 * The same snapshot function serves as the server snapshot: nothing is ever
 * staged during a server render, so it returns `null` there.
 */

import { useSyncExternalStore } from 'react'
import { peekPendingDrop, subscribePendingDrop } from '../lib/pendingDrop'
import type { PendingDrop } from '../lib/pendingDrop'

export function usePendingDrop(): PendingDrop | null {
  return useSyncExternalStore(subscribePendingDrop, peekPendingDrop, peekPendingDrop)
}
