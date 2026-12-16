/**
 * Auto send for the in memory pending drop.
 * Source: decisions.md D-026 item 4, docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md
 * section 8.
 *
 * The hub hands a pre link drop to the room routes, and a share or a paste can
 * stage one while the room is already linked. This hook is the one consumer: it
 * takes the queue atomically, sends files first and then the note, and re-stages
 * exactly the items that did not land.
 *
 * Two guards keep a dead channel from becoming a retry loop:
 * - at most two automatic attempts per link, so a fresh peer join gets a fresh
 *   chance while a broken one stops asking;
 * - the same queue content is never retried automatically twice, so a re-stash
 *   is not immediately re-read. After the budget the card stays on screen with
 *   `Clear this drop`, and the person decides.
 *
 * Success is announced by `sendFiles` and `sendText` already, so nothing here
 * raises a toast.
 */

import { useEffect, useRef } from 'react'
import { stashPendingDrop, takePendingDrop } from '../lib/pendingDrop'
import type { PendingDrop } from '../lib/pendingDrop'
import { usePendingDrop } from './usePendingDrop'

const MAX_AUTO_ATTEMPTS = 2

type PendingDropFlushOptions = {
  isLinked: boolean
  sendFiles: (
    files: readonly File[],
    sendOptions?: { onFileResult?: (file: File, ok: boolean) => void },
  ) => Promise<number>
  sendText: (text: string) => Promise<boolean>
}

/** Identity of one queue, so a re-stash of the same items is recognised. */
function dropSignature(drop: PendingDrop): string {
  const files = drop.files
    .map((file) => `${file.name}:${file.size}:${file.lastModified}`)
    .join('|')
  return `${files}\u0000${drop.text ?? ''}`
}

export function usePendingDropFlush(options: PendingDropFlushOptions): void {
  const pending = usePendingDrop()
  const flushingRef = useRef(false)
  const attemptsRef = useRef(0)
  const attemptedSignatureRef = useRef<string | null>(null)
  const linkedRef = useRef(options.isLinked)

  useEffect(() => {
    const justLinked = options.isLinked && !linkedRef.current
    linkedRef.current = options.isLinked

    // A new link is a new channel, so the automatic budget starts over.
    if (justLinked) {
      attemptsRef.current = 0
      attemptedSignatureRef.current = null
    }

    if (!pending) {
      // A deliberate clear empties the slot while nothing is in flight, so the
      // next drop gets a fresh budget. A take owns the slot while it sends, so
      // the same clear is never mistaken for a fresh intent.
      if (!flushingRef.current) {
        attemptsRef.current = 0
        attemptedSignatureRef.current = null
      }
      return
    }

    if (!options.isLinked) return
    if (flushingRef.current) return
    if (attemptsRef.current >= MAX_AUTO_ATTEMPTS) return

    const signature = dropSignature(pending)
    if (attemptedSignatureRef.current === signature) return

    attemptsRef.current += 1
    attemptedSignatureRef.current = signature
    flushingRef.current = true

    // Taking is atomic: the slot empties and every subscriber is notified, so a
    // second consumer can never read the same queue.
    const captured = takePendingDrop()
    if (!captured) {
      flushingRef.current = false
      return
    }

    void (async () => {
      try {
        const failedFiles: File[] = []
        const reported = new Set<File>()

        if (captured.files.length > 0) {
          try {
            await options.sendFiles(captured.files, {
              onFileResult: (file, ok) => {
                if (reported.has(file)) return
                reported.add(file)
                if (!ok) failedFiles.push(file)
              },
            })
          } catch {
            // The sender threw before it could report every file, so the loop
            // below re-stages every file it never named.
          }

          // One result per file is the contract. Anything unreported, including
          // a batch that stopped at the first error, is treated as not landed.
          for (const file of captured.files) {
            if (!reported.has(file)) failedFiles.push(file)
          }
        }

        // Files first, then the note. A failed note is kept beside the failed
        // files instead of overwriting them.
        const sentText = captured.text ? await options.sendText(captured.text) : true

        if (failedFiles.length > 0 || !sentText) {
          stashPendingDrop({
            files: failedFiles,
            text: sentText ? null : captured.text,
          })
        } else {
          // Nothing is waiting, so the next drop starts with a fresh budget.
          attemptsRef.current = 0
          attemptedSignatureRef.current = null
        }
      } finally {
        flushingRef.current = false
      }
    })()
  }, [options.isLinked, options.sendFiles, options.sendText, pending])
}
