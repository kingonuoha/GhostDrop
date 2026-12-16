/**
 * In memory pending drop store.
 * Source: decisions.md D-026, docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md
 * section 4.
 *
 * A file or note picked before the other screen is linked waits here, so the hub
 * and the room routes can name it, let it be removed, and send it the moment a
 * peer joins. Nothing is written to storage of any kind: a reload loses the
 * queue on purpose, and the UI says the drop waits for the link.
 *
 * Every mutation replaces the snapshot object, because `useSyncExternalStore`
 * compares the value it reads by reference.
 */

export interface PendingDrop {
  files: File[]
  text: string | null
  createdAt: number
}

type PendingDropInput = {
  files: File[]
  text: string | null
}

let pending: PendingDrop | null = null
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) listener()
}

/**
 * Builds the next snapshot. An empty pair collapses to `null`, and the note is
 * cleared only when it holds nothing but whitespace, so a real note keeps every
 * inner space and line break exactly as typed.
 */
function snapshot(
  files: readonly File[],
  text: string | null,
  createdAt?: number,
): PendingDrop | null {
  const note = text !== null && text.trim().length > 0 ? text : null
  if (files.length === 0 && note === null) return null
  return {
    files: [...files],
    text: note,
    createdAt: createdAt ?? Date.now(),
  }
}

/** Adds and returns the unsubscribe for one subscriber. */
export function subscribePendingDrop(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The live snapshot. Never cloned, so the reference is stable between mutations. */
export function peekPendingDrop(): PendingDrop | null {
  return pending
}

/**
 * Replaces the slot. The `createdAt` clock is kept while the slot already holds
 * something, so a re-stash of failed files does not read as a brand new drop.
 */
export function stashPendingDrop(next: PendingDropInput): void {
  pending = snapshot(next.files, next.text, pending?.createdAt)
  notify()
}

/**
 * Appends files and keeps any pending note. A file is a duplicate only when its
 * name, its size and its last modified stamp all match.
 */
export function addPendingFiles(files: readonly File[]): void {
  if (files.length === 0) return

  const current = pending
  const merged = current ? [...current.files] : []
  for (const file of files) {
    if (merged.some((existing) => isSameFile(existing, file))) continue
    merged.push(file)
  }

  if (current && merged.length === current.files.length) return

  pending = snapshot(merged, current?.text ?? null, current?.createdAt)
  notify()
}

/** Replaces the note and keeps the files. A blank note removes the note only. */
export function setPendingText(text: string): void {
  const current = pending
  pending = current
    ? snapshot(current.files, text, current.createdAt)
    : snapshot([], text, undefined)
  notify()
}

/** Removes one file by position. An out of range index is a no-op. */
export function removePendingFile(index: number): void {
  const current = pending
  if (!current) return
  if (index < 0 || index >= current.files.length) return

  const files = current.files.filter((_, position) => position !== index)
  pending = snapshot(files, current.text, current.createdAt)
  notify()
}

/** Empties the slot. */
export function clearPendingDrop(): void {
  if (pending === null) return
  pending = null
  notify()
}

/**
 * Hands the queue to the one consumer that sends it. Clearing and notifying in
 * the same call is what makes the handover atomic, so no second flush can read
 * the same drop.
 */
export function takePendingDrop(): PendingDrop | null {
  const captured = pending
  if (captured === null) return null
  pending = null
  notify()
  return captured
}

function isSameFile(a: File, b: File): boolean {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
}
