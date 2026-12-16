import { useSyncExternalStore } from 'react'
import { Clock, FileImage, FileText, Plus, ScanLine, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import {
  PENDING_ADD_CTA,
  PENDING_BODY_SENDING,
  PENDING_BODY_WAITING,
  PENDING_CLEAR_CTA,
  PENDING_CONNECT_CTA,
  PENDING_EYEBROW,
  PENDING_STATUS_SENDING,
  PENDING_STATUS_WAITING,
  PENDING_TITLE,
  pendingMoreFilesLabel,
} from '../../lib/copyDeck'
import { formatFileSize } from '../../lib/format'
import type { PendingDrop } from '../../lib/pendingDrop'
import { NestedPillButton } from '../brand/NestedPillButton'
import { SquiggleCardBg } from '../brand/SquiggleCardBg'

/** The card stays short on purpose: three rows plus one line for the rest. */
const MAX_FILE_ROWS = 3
/** A short phone screen folds the third row and the last note line away. */
const COMPACT_FILE_ROWS = 2
/** A phone row cannot hold a long name, so the middle is folded away. */
const MAX_NAME_CHARS = 34

/*
  Short viewport guard. The task file asks the pending card to keep the pairing
  card on screen at 640px tall, and offers two folded rows plus a two line note
  as the adjustment. The query is 640px rather than the 560px named there,
  because 560 would never match the very viewport the fold check runs at.
*/
const SHORT_VIEWPORT_QUERY = '(max-height: 640px)'
let shortViewportQuery: MediaQueryList | null = null

function getShortViewportQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
  shortViewportQuery ??= window.matchMedia(SHORT_VIEWPORT_QUERY)
  return shortViewportQuery
}

function subscribeShortViewport(onChange: () => void): () => void {
  const query = getShortViewportQuery()
  if (!query) return () => {}
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function readShortViewport(): boolean {
  return getShortViewportQuery()?.matches ?? false
}

function readServerShortViewport(): boolean {
  return false
}

/** True while the viewport is too short for the full card. */
function useShortViewport(): boolean {
  return useSyncExternalStore(
    subscribeShortViewport,
    readShortViewport,
    readServerShortViewport,
  )
}

export type PendingDropCardProps = {
  pending: PendingDrop
  isLinked: boolean
  onConnect: () => void
  onAddFiles: () => void
  onRemoveFile: (index: number) => void
  onClearText: () => void
  onCancel: () => void
  className?: string
}

/** Keeps the first and last characters of a long name visible. */
function shortName(name: string): string {
  if (name.length <= MAX_NAME_CHARS) return name
  const head = Math.ceil((MAX_NAME_CHARS - 3) / 2)
  const tail = Math.floor((MAX_NAME_CHARS - 3) / 2)
  return `${name.slice(0, head)}...${name.slice(-tail)}`
}

function FileIcon({ mime }: { mime: string }) {
  const Icon: LucideIcon = mime.startsWith('image/') ? FileImage : FileText
  return <Icon size={20} strokeWidth={2} aria-hidden="true" />
}

/**
 * The waiting queue, named on screen.
 * Source: docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md
 * section 6, docs/02-brand-persona-and-copy.md section 2.4 and decisions.md D-026.
 *
 * Waiting is normal, so the card is Warm Stone, never Cobalt and never warning
 * red. Only the status pill is a live region, so a screen reader hears one
 * update instead of every file name twice. The card never takes focus.
 */
export function PendingDropCard({
  pending,
  isLinked,
  onConnect,
  onAddFiles,
  onRemoveFile,
  onClearText,
  onCancel,
  className,
}: PendingDropCardProps) {
  const compact = useShortViewport()
  const rowLimit = compact ? COMPACT_FILE_ROWS : MAX_FILE_ROWS
  const noteClamp = compact ? 'line-clamp-2' : 'line-clamp-3'
  // The folded rows stay counted, so the fourth line never under-reports the drop.
  const visibleFiles = pending.files.slice(0, rowLimit)
  const remainingFiles = pending.files.length - visibleFiles.length

  return (
    <section
      aria-labelledby="pending-drop-title"
      className={cn(
        'relative overflow-hidden rounded-[32px] border border-brand-line bg-brand-stone p-5 shadow-soft md:p-6',
        className,
      )}
    >
      <SquiggleCardBg
        tone="cobalt"
        variant="single-loop"
        opacity={0.06}
        placement="bottom-right"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-eyebrow text-brand-ink-muted">{PENDING_EYEBROW}</p>
          <h2 id="pending-drop-title" className="type-h2 mt-1">
            {PENDING_TITLE}
          </h2>
          <p className="mt-1 text-sm font-semibold text-brand-ink-muted">
            {isLinked ? PENDING_BODY_SENDING : PENDING_BODY_WAITING}
          </p>
        </div>

        <span
          aria-live="polite"
          className="inline-flex min-h-[32px] shrink-0 items-center gap-2 rounded-full bg-brand-surface px-3 text-xs font-bold text-brand-ink-muted"
        >
          <Clock size={14} strokeWidth={2} aria-hidden="true" />
          {isLinked ? PENDING_STATUS_SENDING : PENDING_STATUS_WAITING}
        </span>
      </div>

      <div className="relative mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          {visibleFiles.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {visibleFiles.map((file, index) => {
                const size = formatFileSize(file.size)
                return (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center gap-3 rounded-[22px] bg-brand-surface px-3 py-2"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-stone text-brand-cobalt">
                      <FileIcon mime={file.type} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        title={file.name}
                        className="truncate text-sm font-semibold text-brand-ink"
                      >
                        {shortName(file.name)}
                      </p>
                      {size ? (
                        <p className="text-xs font-semibold text-brand-ink-muted">{size}</p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveFile(index)}
                      aria-label={`Remove ${file.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand-ink-muted transition-colors hover:bg-brand-line hover:text-brand-error focus-visible:bg-brand-line focus-visible:text-brand-error"
                    >
                      <X size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </li>
                )
              })}

              {remainingFiles > 0 ? (
                <li className="pl-3 text-xs font-bold text-brand-ink-muted">
                  {pendingMoreFilesLabel(remainingFiles)}
                </li>
              ) : null}
            </ul>
          ) : null}

          {pending.text ? (
            <div
              className={cn(
                'flex items-start gap-3 rounded-[22px] bg-brand-surface p-3',
                visibleFiles.length > 0 ? 'mt-2' : 'mt-0',
              )}
            >
              <p
                className={cn(
                  'min-w-0 flex-1 whitespace-pre-wrap break-words text-sm font-medium leading-snug text-brand-ink [tab-size:2]',
                  noteClamp,
                )}
              >
                {pending.text}
              </p>
              <button
                type="button"
                onClick={onClearText}
                aria-label="Remove this note"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand-ink-muted transition-colors hover:bg-brand-line hover:text-brand-error focus-visible:bg-brand-line focus-visible:text-brand-error"
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 lg:w-[260px] lg:shrink-0">
          {isLinked ? (
            <p className="flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brand-surface px-4 text-sm font-semibold text-brand-ink-muted">
              <Clock size={16} strokeWidth={2} aria-hidden="true" />
              {PENDING_STATUS_SENDING}
            </p>
          ) : (
            <NestedPillButton
              size="md"
              variant="lime-on-cobalt"
              icon={ScanLine}
              onClick={onConnect}
              className="w-full justify-between"
            >
              {PENDING_CONNECT_CTA}
            </NestedPillButton>
          )}

          <button
            type="button"
            onClick={onAddFiles}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-brand-line bg-brand-surface px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-line"
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            <span>{PENDING_ADD_CTA}</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-sm font-semibold text-brand-ink-muted underline-offset-4 transition-colors hover:text-brand-ink hover:underline focus-visible:text-brand-ink focus-visible:underline"
          >
            {PENDING_CLEAR_CTA}
          </button>
        </div>
      </div>
    </section>
  )
}
