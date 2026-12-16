/**
 * Share sheet intake for every route.
 * Source: docs/06-protocol-and-tech-spec.md section 4, decisions.md D-028.
 *
 * The service worker parks a share in IndexedDB and returns the browser to the
 * room URL that was already open, with `shared=1` appended. This host is mounted
 * once in the shell, above the route switch, so a share is claimed on `/`, on
 * `/room/CODE`, on `/join` and on every other page.
 *
 * A linked room sends the payload right away. An unlinked room stages it in the
 * memory only pending store, where the pending card names it and the flush hook
 * sends it the moment the other screen joins. The toast goes through the room
 * context, so the page still owns exactly one toast slot.
 *
 * The claim promise is module scoped, so StrictMode's double mount and any later
 * remount can never read the same payload twice. The query flag is stripped
 * before the first await, so a refresh cannot replay a share either.
 */

import { useEffect } from 'react'
import { useGhostRoomContext } from '../shell/GhostRoomProvider'
import type { GhostRoomContextValue } from '../shell/GhostRoomProvider'
import { addPendingFiles, setPendingText } from '../../lib/pendingDrop'
import {
  sharePayloadToFiles,
  sharePayloadText,
  takeSharePayload,
} from '../../lib/shareHandoff'
import { readSharedFlag, stripSharedQuery } from '../../lib/shareQuery'

/** Only the room members a claim needs, so the helper stays easy to reason about. */
type ShareIntakeRoom = Pick<
  GhostRoomContextValue,
  'peers' | 'sendFiles' | 'sendText' | 'announceFeedback'
>

let claimPromise: Promise<void> | null = null
let claimSettled = false

/**
 * Puts the drop in the pending store. Resolves false only when the store threw,
 * which is the one case the caller reports as a missed share.
 */
function stageShare(files: readonly File[], text: string | null): boolean {
  try {
    if (files.length > 0) addPendingFiles(files)
    if (text) setPendingText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Claims one share and either sends it or stages it. Every failure inside the
 * send is caught here, so a share can never crash the page.
 */
async function claimShare(room: ShareIntakeRoom): Promise<void> {
  if (typeof window === 'undefined') return

  const shared = readSharedFlag()
  if (shared === null) return

  // Strip before the await so a refresh during the claim cannot replay it.
  stripSharedQuery()

  if (shared === 'error') {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  const payload = await takeSharePayload()
  if (!payload) {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  const files = sharePayloadToFiles(payload)
  const text = sharePayloadText(payload)

  if (files.length === 0 && !text) {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  if (room.peers.length > 0) {
    let sentSomething = false
    const failedFiles: File[] = []

    if (files.length > 0) {
      try {
        const sent = await room.sendFiles(files, {
          onFileResult: (file, ok) => {
            if (!ok) failedFiles.push(file)
          },
        })
        sentSomething = sent > 0
      } catch {
        // The send never reported a single file, so the whole batch is staged.
        failedFiles.push(...files)
      }
    }

    let failedText: string | null = null
    if (text) {
      try {
        if (await room.sendText(text)) sentSomething = true
        else failedText = text
      } catch {
        failedText = text
      }
    }

    // Exactly the items that did not land wait for the next link, so a partly
    // delivered share is never sent twice and never silently dropped.
    if (failedFiles.length > 0 || failedText !== null) {
      stageShare(failedFiles, failedText)
    }

    if (sentSomething) {
      room.announceFeedback('SUCCESS_SHARE_SENT')
      return
    }
  }

  if (!stageShare(files, text)) {
    room.announceFeedback('ERR_SHARE_MISSED')
    return
  }

  room.announceFeedback('SUCCESS_SHARE_CAUGHT')
}

/** Runs the claim once per page life, never twice for the same payload. */
function claimOnce(room: ShareIntakeRoom): Promise<void> {
  if (claimSettled) return Promise.resolve()

  claimPromise ??= claimShare(room)
    .catch(() => {
      room.announceFeedback('ERR_SHARE_MISSED')
    })
    .finally(() => {
      claimSettled = true
      claimPromise = null
    })

  return claimPromise
}

/**
 * Non visual host. It renders nothing; the pending card and the single room
 * toast are the visible result of a share.
 */
export function ShareIntakeHost(): null {
  const room = useGhostRoomContext()

  useEffect(() => {
    void claimOnce(room)
  }, [room])

  return null
}
