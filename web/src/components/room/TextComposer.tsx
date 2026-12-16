import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  RefObject,
} from 'react'
import { Send } from 'lucide-react'
import { cn } from '../../lib/cn'
import { COMPOSER_HINT } from '../../lib/copyDeck'
import { readClipboardFiles } from '../../lib/paste'
import { normalizeTextPayload } from '../../lib/text'
import { NestedPillButton } from '../brand/NestedPillButton'

/** The field stops growing here, so a long note never pushes Send off screen. */
const MAX_FIELD_HEIGHT = 160
/** Above this height the pill shell opens into a rounded rectangle. */
const PILL_MAX_HEIGHT = 48

type TextComposerProps = {
  onSend: (text: string) => Promise<boolean> | boolean
  placeholder?: string
  label?: string
  inputId?: string
  /** Lets the mobile dock focus this field from the Send tab. */
  inputRef?: RefObject<HTMLTextAreaElement | null>
  /**
   * A screenshot pasted while this field has focus. The paste never lands in
   * the text, because a file is an upload, not a note.
   */
  onFilesPaste?: (files: File[]) => void
  disabled?: boolean
  className?: string
}

/**
 * Note sender. The field is a textarea, so new lines, blank lines, leading
 * spaces and tabs all survive the composer exactly as typed.
 *
 * Enter sends on a mouse and keyboard screen. On a touch screen Enter inserts a
 * new line and the Send button sends, so a half written note is never sent by
 * accident. The typed value is kept until the send succeeds, so a failed send
 * never eats the person's words.
 * Source: decisions.md D-025, docs/06-protocol-and-tech-spec.md section 3.
 */
export function TextComposer({
  onSend,
  placeholder = 'Type or paste a link or note...',
  label = 'Type or paste a link or note',
  inputId = 'ghostdrop-note',
  inputRef,
  onFilesPaste,
  disabled = false,
  className,
}: TextComposerProps) {
  const [value, setValue] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [fieldHeight, setFieldHeight] = useState(0)
  const fieldRef = useRef<HTMLTextAreaElement | null>(null)
  const hintId = `${inputId}-hint`

  /**
   * Read once per mount and never on a resize. A coarse pointer means a finger,
   * where Enter belongs to the person's own line break, not to the send.
   */
  const coarsePointer = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(pointer: coarse)').matches
  }, [])

  const assignFieldRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      fieldRef.current = node
      if (inputRef) inputRef.current = node
    },
    [inputRef],
  )

  /**
   * Grow to fit, capped at 160px. Measuring from `auto` first is what lets the
   * field shrink again after a backspace or after a send clears it.
   */
  const syncHeight = useCallback(() => {
    const node = fieldRef.current
    if (!node) return

    node.style.height = 'auto'
    const next = Math.min(node.scrollHeight, MAX_FIELD_HEIGHT)
    node.style.height = `${next}px`
    setFieldHeight((current) => (current === next ? current : next))
  }, [])

  // Runs after React commits the value, so the empty value of a finished send
  // already measures at the base height and the shell snaps back to a pill.
  useEffect(() => {
    syncHeight()
  }, [value, syncHeight])

  const isEmpty = normalizeTextPayload(value).length === 0

  const submit = useCallback(async () => {
    if (isSending || isEmpty) return

    setIsSending(true)
    try {
      // The value is handed over as typed. Only the shared helper normalizes.
      const sent = await onSend(value)
      if (sent) setValue('')
    } finally {
      setIsSending(false)
    }
  }, [isEmpty, isSending, onSend, value])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submit()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter') return
    // A composing input method owns Enter until the person commits the word.
    if (event.nativeEvent.isComposing) return
    // A touch screen inserts a line break: the Send button is the only send.
    if (coarsePointer) return
    // Shift and Enter always inserts a line break, on every pointer type.
    if (event.shiftKey) return

    event.preventDefault()
    void submit()
  }

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onFilesPaste) return

    const data = event.clipboardData
    if (!data) return

    const files = readClipboardFiles(data)
    // A text paste is left to the browser, so nothing typed is ever replaced.
    if (files.length === 0) return

    event.preventDefault()
    onFilesPaste(files)
  }

  // A perfect pill reads as "one line". The moment a note becomes a block, the
  // shell opens up so the corners never cut into the second line.
  const multiline = value.includes('\n') || fieldHeight > PILL_MAX_HEIGHT

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'flex items-end gap-2 bg-brand-surface p-1.5 pl-5 shadow-soft',
        multiline ? 'rounded-[24px]' : 'rounded-full',
        className,
      )}
    >
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      {/*
        `break-words` breaks one unbroken token, such as a very long link, so the
        field wraps it instead of forcing a sideways scrollbar at 360px.
      */}
      <textarea
        id={inputId}
        ref={assignFieldRef}
        name="note"
        rows={1}
        autoComplete="off"
        value={value}
        disabled={disabled}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder={placeholder}
        aria-describedby={coarsePointer ? undefined : hintId}
        className="min-h-[44px] w-full min-w-0 resize-none break-words bg-transparent py-2.5 text-sm font-medium leading-snug text-brand-ink placeholder:text-brand-ink-muted disabled:opacity-60"
      />
      {/*
        Enter only sends on a fine pointer. On a touch screen Enter inserts the
        person's own line break, so the hint is not rendered at all there: a
        screen reader would otherwise be told the wrong key does the send. The
        field keeps its label, and the Send button is always visible.
        Source: docs/02-brand-persona-and-copy.md section 2.3 rule 3.
      */}
      {coarsePointer ? null : (
        <p id={hintId} className="sr-only">
          {COMPOSER_HINT}
        </p>
      )}
      <NestedPillButton
        type="submit"
        variant="cobalt-on-lime"
        size="sm"
        icon={Send}
        disabled={disabled || isSending || isEmpty}
        className="shrink-0"
      >
        Send
      </NestedPillButton>
    </form>
  )
}
