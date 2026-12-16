/**
 * The four stops of the replayable guided tour.
 * Source: docs/tasks/step-18-v021-guided-tour/web-task.md section 2,
 * docs/tasks/step-18-v021-guided-tour/brief.md section 2, decisions.md D-027.
 *
 * Every title and body comes from the copy deck, so the tooltip can never drift
 * from `docs/02-brand-persona-and-copy.md` section 2.5. The anchors are inert
 * attributes on the hub cards; a step whose anchor is missing (How It Works, a
 * room route, an offline card that swapped views) still renders, centred, with
 * the same words, so the tour never blocks on layout.
 *
 * Step 4 is the rescue path and sits last on purpose: a new reader meets the
 * normal code, send and cleanup flow first.
 */

import { Clock, QrCode, Send, Wifi } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  TOUR_STEP_OFFLINE_BODY,
  TOUR_STEP_OFFLINE_TITLE,
  TOUR_STEP_PAIRING_BODY,
  TOUR_STEP_PAIRING_TITLE,
  TOUR_STEP_SEND_BODY,
  TOUR_STEP_SEND_TITLE,
  TOUR_STEP_TTL_BODY,
  TOUR_STEP_TTL_TITLE,
} from '../../lib/copyDeck'

export type TourStepId = 'pairing' | 'send' | 'ttl' | 'offline'

export interface TourStep {
  id: TourStepId
  /** CSS selector for the element the spotlight rings, when it is on screen. */
  anchor: string
  title: string
  body: string
  icon: LucideIcon
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'pairing',
    anchor: '[data-tour="pairing"]',
    title: TOUR_STEP_PAIRING_TITLE,
    body: TOUR_STEP_PAIRING_BODY,
    icon: QrCode,
  },
  {
    id: 'send',
    anchor: '[data-tour="send"]',
    title: TOUR_STEP_SEND_TITLE,
    body: TOUR_STEP_SEND_BODY,
    icon: Send,
  },
  {
    id: 'ttl',
    anchor: '[data-tour="ttl"]',
    title: TOUR_STEP_TTL_TITLE,
    body: TOUR_STEP_TTL_BODY,
    icon: Clock,
  },
  {
    id: 'offline',
    anchor: '[data-tour="offline-link"]',
    title: TOUR_STEP_OFFLINE_TITLE,
    body: TOUR_STEP_OFFLINE_BODY,
    icon: Wifi,
  },
]
