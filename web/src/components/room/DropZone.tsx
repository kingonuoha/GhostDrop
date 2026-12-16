import { useRef, useState } from 'react'
import type { DragEvent, RefObject } from 'react'
import { ClipboardPaste, CloudUpload, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { DROPZONE_OVER_LABEL, DROPZONE_PASTE_HINT } from '../../lib/copyDeck'

type DropZoneProps = {
  onFiles: (files: File[]) => void
  /** Lets a page open the picker from another surface, such as an empty feed. */
  inputRef?: RefObject<HTMLInputElement | null>
  label?: string
  helper?: string
  disabled?: boolean
  className?: string
}

function carriesFiles(event: DragEvent<HTMLDivElement>): boolean {
  return Array.from(event.dataTransfer.types).includes('Files')
}

/**
 * Cobalt card dropzone. One big target: the whole zone opens the picker, so a
 * grandma has one obvious button and the keyboard has one obvious stop.
 * Layout reference: docs/design/ghostdrop_ultra_clean_desktop_hub_grandma_edition.
 *
 * The card is also a real drop target. A drop here stops the event, so the
 * window level handler never sends the same files a second time.
 * Source: docs/tasks/step-17-v020-first-run-pending-drop-and-uploads/brief.md
 * section 9.
 */
export function DropZone({
  onFiles,
  inputRef,
  label = 'Choose Photos or Files',
  helper = 'Or drag files right here',
  disabled = false,
  className,
}: DropZoneProps) {
  const localRef = useRef<HTMLInputElement>(null)
  const pickerRef = inputRef ?? localRef
  const depthRef = useRef(0)
  const [over, setOver] = useState(false)

  const handleChange = (files: FileList | null) => {
    if (!files || files.length === 0) return
    onFiles(Array.from(files))
    // Reset so picking the same file twice still fires a change event.
    if (pickerRef.current) pickerRef.current.value = ''
  }

  const handleEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    depthRef.current += 1
    setOver(true)
  }

  const handleOver = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event)) return
    event.stopPropagation()
    depthRef.current = Math.max(0, depthRef.current - 1)
    if (depthRef.current === 0) setOver(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    depthRef.current = 0
    setOver(false)

    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) onFiles(files)
  }

  const resetDrag = () => {
    depthRef.current = 0
    setOver(false)
  }

  return (
    <div
      className={cn(
        'relative rounded-[24px] border bg-white/10 p-5 text-center transition-colors duration-200 sm:p-7',
        over ? 'border-brand-lime bg-white/20' : 'border-white/15 hover:bg-white/15',
        className,
      )}
      onDragEnter={handleEnter}
      onDragOver={handleOver}
      onDragLeave={handleLeave}
      onDrop={handleDrop}
      onDragEnd={resetDrag}
    >
      <input
        ref={pickerRef}
        type="file"
        multiple
        disabled={disabled}
        onChange={(event) => handleChange(event.target.files)}
        aria-label="Choose photos or files to send"
        className="hidden"
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => pickerRef.current?.click()}
        className="group flex w-full flex-col items-center gap-3.5 rounded-[20px] text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-60"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-lime text-brand-ink shadow-soft transition-transform duration-200 ease-[var(--ease-spring)] group-hover:scale-105">
          <CloudUpload size={26} strokeWidth={2} aria-hidden="true" />
        </span>

        <span className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-brand-lime py-2 pl-5 pr-2 text-[0.95rem] font-bold text-brand-ink shadow-soft">
          <span>{label}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-cobalt text-white">
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
          </span>
        </span>

        <span className="text-sm font-semibold text-white/90">
          {over ? DROPZONE_OVER_LABEL : helper}
        </span>

        {/*
          A phone keyboard rarely pastes a file, so the hint is desktop only.
          Source: docs/02-brand-persona-and-copy.md section 2.4 rule 5.
        */}
        <span className="mt-1 hidden items-center justify-center gap-1.5 text-xs font-semibold text-white/80 md:inline-flex">
          <ClipboardPaste size={13} strokeWidth={2} aria-hidden="true" />
          <span>{DROPZONE_PASTE_HINT}</span>
        </span>
      </button>
    </div>
  )
}
