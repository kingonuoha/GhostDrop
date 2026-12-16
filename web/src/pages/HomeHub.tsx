import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { OrbBadge } from '../components/brand/OrbBadge'
import { SquiggleCardBg } from '../components/brand/SquiggleCardBg'
import { TeleportCounterBadge } from '../components/brand/TeleportCounterBadge'
import { InstallCard } from '../components/pwa/InstallCard'
import { ShareHintCard } from '../components/pwa/ShareHintCard'
import { DropOverlay } from '../components/room/DropOverlay'
import { DropZone } from '../components/room/DropZone'
import { PendingDropCard } from '../components/room/PendingDropCard'
import { RoomCodeCard } from '../components/room/RoomCodeCard'
import { RoomToast } from '../components/room/RoomToast'
import { TextComposer } from '../components/room/TextComposer'
import { TtlPicker } from '../components/room/TtlPicker'
import { useGhostRoomContext } from '../components/shell/GhostRoomProvider'
import { useShell } from '../components/shell/ShellProvider'
import { useClipboardPaste } from '../hooks/useClipboardPaste'
import { useFileDropTarget } from '../hooks/useFileDropTarget'
import { useJoinUrl } from '../hooks/useJoinUrl'
import { usePendingDrop } from '../hooks/usePendingDrop'
import { SEND_CARD_COLLAPSED_BODY, SEND_CARD_COLLAPSED_TITLE, SEND_CARD_HIDE_CTA } from '../lib/copyDeck'
import { cn } from '../lib/cn'
import { waitingLabel } from '../lib/device'
import { addPendingFiles, clearPendingDrop, removePendingFile, setPendingText } from '../lib/pendingDrop'
import { navigate } from '../lib/router'
import { normalizeTextPayload } from '../lib/text'

/**
 * Screen 1: the desktop hub.
 * Layout reference: docs/design/ghostdrop_ultra_clean_desktop_hub_grandma_edition.
 * Two cards only, no marketing strip.
 *
 * The room comes from the app level provider, so handing over to the workspace
 * keeps the same engine and the other screen never sees a disconnect.
 *
 * Not linked means pairing leads. A file or note picked before the link stays
 * here in the pending store, named on screen, with a ring around the QR that
 * invites the scan. The send card is one tap away on mobile and the handover
 * still belongs to the link effect. Source: decisions.md D-026.
 */
export function HomeHub() {
  const room = useGhostRoomContext()
  const { openScanner, registerComposer } = useShell()
  const { sendFiles, sendText, dismissFeedback, feedback, peers } = room
  const roomCode = room.roomCode
  const isLinked = peers.length > 0
  const pending = usePendingDrop()
  const localDeviceType = room.localDeviceType
  const fileInputRef = useRef<HTMLInputElement>(null)
  /** Lives at the hub root so the pending card never depends on the collapsed send card. */
  const pendingFileInputRef = useRef<HTMLInputElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  /** The expanded Cobalt card, so a tap on the compact card can land focus there. */
  const sendSectionRef = useRef<HTMLElement>(null)
  const [sendOpen, setSendOpen] = useState(isLinked || Boolean(pending))
  const { joinUrl, offlineJoinUrl, lanCandidates, activeLanUrl, setActiveLanUrl } = useJoinUrl(
    roomCode,
    room.offlineInviteToken,
  )

  const openRoom = useCallback(() => {
    if (!roomCode) return
    // `host=1` keeps this screen as the room host after the route change, so
    // the same six letters stay live for the other device.
    navigate(`/room/${roomCode}?host=1`)
  }, [roomCode])

  /**
   * The compact card unmounts as the full card appears, so focus moves to the
   * card itself instead of dropping back to the page top. No scroll, because
   * the brief forbids a jump.
   */
  const openSendCard = useCallback(() => {
    setSendOpen(true)
    requestAnimationFrame(() => sendSectionRef.current?.focus({ preventScroll: true }))
  }, [])

  // The moment another screen joins, the hub hands over to the workspace.
  useEffect(() => {
    if (isLinked) openRoom()
  }, [isLinked, openRoom])

  // Linked means sending leads, so the full card takes the screen back.
  useEffect(() => {
    if (isLinked) setSendOpen(true)
  }, [isLinked])

  // A pending drop is the reason the send card exists right now, so a drop that
  // appears opens it. A remove inside the card does not reopen a hidden card.
  const hadPendingRef = useRef(Boolean(pending))
  useEffect(() => {
    const hasPending = Boolean(pending)
    if (hasPending && !hadPendingRef.current) setSendOpen(true)
    hadPendingRef.current = hasPending
  }, [pending])

  // Dock Send tab: open the card and focus the note field instead of routing.
  useEffect(
    () =>
      registerComposer(() => {
        setSendOpen(true)
        requestAnimationFrame(() => {
          const input = noteRef.current
          if (!input) return
          input.scrollIntoView({ block: 'center' })
          input.focus({ preventScroll: true })
        })
      }),
    [registerComposer],
  )

  const handleFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0 || !roomCode) return
      if (isLinked) {
        void sendFiles(files)
        return
      }
      // A pick before the link waits on screen. The link effect owns the
      // handover, so this screen never leaves the pairing code.
      addPendingFiles(files)
    },
    [isLinked, roomCode, sendFiles],
  )

  const handleNote = useCallback(
    async (text: string): Promise<boolean> => {
      if (!roomCode) return false
      if (isLinked) return sendText(text)
      // The staged note is the exact payload that will travel, so the preview
      // and the sent text can never disagree about their outer blank edges.
      const value = normalizeTextPayload(text)
      if (value.length > 0) setPendingText(value)
      return true
    },
    [isLinked, roomCode, sendText],
  )

  /** The hub root picker, used by the pending card's `Pick another file`. */
  const handlePendingPick = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) handleFiles(Array.from(files))
    // Reset so picking the same file twice still fires a change event.
    event.target.value = ''
  }

  const isDragging = useFileDropTarget({ onFiles: handleFiles })

  useClipboardPaste({
    onFiles: handleFiles,
    onText: (text) => {
      void handleNote(text)
    },
  })

  return (
    <section aria-labelledby="hub-title" className="flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col items-center gap-3.5 text-center">
        <TeleportCounterBadge />
        <h1 id="hub-title" className="type-h1 hub-title mx-auto text-balance">
          Send photos and text between your screens.
        </h1>
      </div>

      {pending ? (
        <PendingDropCard
          pending={pending}
          isLinked={isLinked}
          onConnect={() => openScanner('join')}
          onAddFiles={() => pendingFileInputRef.current?.click()}
          onRemoveFile={removePendingFile}
          onClearText={() => setPendingText('')}
          onCancel={clearPendingDrop}
        />
      ) : null}

      <div className="grid items-stretch gap-5 md:grid-cols-12 md:gap-6">
        <div data-tour="pairing" className="md:col-span-5">
          <RoomCodeCard
            code={roomCode ?? '......'}
            joinUrl={joinUrl}
            offlineJoinUrl={offlineJoinUrl}
            deviceType={localDeviceType}
            lanOptions={lanCandidates}
            activeLanUrl={activeLanUrl}
            onSelectLan={setActiveLanUrl}
            onCopyFeedback={room.announceFeedback}
            isOfflineDirect={room.isOfflineDirect}
            offlineInviteToken={room.offlineInviteToken}
            onOpenReplyScanner={() => openScanner('reply')}
            onAcceptReplyCode={(raw) => room.acceptOfflineToken(raw)}
            onActivateOffline={() => {
              void room.activateOfflineDirect()
            }}
            isWaitingForLink={Boolean(pending) && !isLinked}
            className="h-full"
          />
        </div>

        <div data-tour="send" className="flex flex-col md:col-span-7">
          {/*
            Mobile only, and only while closed: one calm invitation in the
            thumb zone. Tapping it opens the real Cobalt card in place.
          */}
          {!isLinked && !sendOpen ? (
            <button
              type="button"
              onClick={openSendCard}
              aria-expanded={false}
              aria-controls="hub-send-card"
              className="flex min-h-[64px] w-full items-center gap-3 rounded-[28px] border border-brand-line bg-brand-stone px-3 py-2.5 text-left shadow-soft transition-colors hover:bg-brand-surface md:hidden"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink">
                <Plus size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="type-h3 block text-brand-ink">
                  {SEND_CARD_COLLAPSED_TITLE}
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-brand-ink-muted">
                  {SEND_CARD_COLLAPSED_BODY}
                </span>
              </span>
              <ChevronDown
                size={20}
                strokeWidth={2}
                aria-hidden="true"
                className="shrink-0 text-brand-ink-muted"
              />
            </button>
          ) : null}

          <section
            id="hub-send-card"
            ref={sendSectionRef}
            tabIndex={-1}
            aria-labelledby="send-title"
            className={cn(
              'relative flex-col justify-between gap-5 overflow-hidden rounded-[32px] bg-brand-cobalt p-6 text-white shadow-pop-cobalt md:flex md:flex-1 md:p-8',
              sendOpen ? 'flex' : 'hidden',
            )}
          >
            <SquiggleCardBg
              tone="lime"
              variant="double-loop"
              opacity={0.14}
              placement="bottom-right"
            />

            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-2">
                <OrbBadge size="md">2</OrbBadge>
                <h2 id="send-title" className="type-h2">
                  Pick what to send
                </h2>
              </div>

              <p className="inline-flex items-center gap-2 rounded-full bg-brand-ink/25 px-3.5 py-1.5 text-xs font-semibold text-white">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-brand-lime"
                />
                {isLinked ? 'Your screens are linked' : waitingLabel(localDeviceType)}
              </p>
            </div>

            <DropZone inputRef={fileInputRef} onFiles={handleFiles} className="relative" />

            <TextComposer
              inputId="hub-note"
              inputRef={noteRef}
              onSend={handleNote}
              onFilesPaste={handleFiles}
              placeholder="Type or paste a link or note..."
              className="relative"
            />

            <div data-tour="ttl" className="relative flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-white/85">
                Cleans up after
              </p>
              <TtlPicker value={room.ttlPreset} onChange={room.setTtlPreset} />
            </div>

            {/*
              Quiet way back to the pairing card on a phone. Desktop keeps both
              cards visible, so it never renders there.
            */}
            {!isLinked ? (
              <button
                type="button"
                onClick={() => setSendOpen(false)}
                className="relative mx-auto inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline md:hidden"
              >
                <ChevronUp size={16} strokeWidth={2} aria-hidden="true" />
                <span>{SEND_CARD_HIDE_CTA}</span>
              </button>
            ) : null}
          </section>
        </div>
      </div>

      <InstallCard />

      {/*
        Only an installed app can receive a share, so the hub keeps the hint
        quiet for everyone else. It returns null when the app is not installed.
      */}
      <ShareHintCard variant="hub" />

      {/*
        The pending card's own picker. It lives outside the collapsible card, so
        a phone that has not opened the send card can still add another file.
      */}
      <input
        ref={pendingFileInputRef}
        type="file"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={handlePendingPick}
        className="hidden"
      />

      <DropOverlay visible={isDragging} />
      {/*
        A missed share is the only toast whose action is a real next step, so
        it opens this page's picker. Every other key keeps plain dismissal.
      */}
      <RoomToast
        feedback={feedback}
        onDismiss={dismissFeedback}
        onAction={
          feedback?.key === 'ERR_SHARE_MISSED'
            ? () => {
                pendingFileInputRef.current?.click()
              }
            : undefined
        }
      />
    </section>
  )
}
