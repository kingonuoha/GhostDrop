/**
 * Replayable four step guided tour.
 * Source: docs/tasks/step-18-v021-guided-tour/web-task.md section 4,
 * decisions.md D-027, docs/02-brand-persona-and-copy.md section 2.5.
 *
 * One modal surface: a Jet Ink scrim carried by the outer box-shadow of a two
 * tone ring, Lime outside and Jet Ink inside, so the card keeps its full colour
 * and the ring still reads against the Acid Lime code card. The highlight is not
 * a colour wash over the thing it points at. The tooltip is a Warm Stone card
 * that sits beside the anchor on desktop and becomes a bottom sheet on a phone,
 * where a thumb lives.
 *
 * The tour renders through a portal on a dedicated top layer, traps focus,
 * restores focus, locks body scroll, and never closes on a backdrop tap: a
 * mis-tap on a phone must not eat the explanation. `Skip tour` is always on
 * screen, so the modal always has a visible exit.
 *
 * No squiggly line here. The tour snaps or fades, it never flies, bounces or
 * draws, per docs/05-motion-spec.md and decisions.md D-027 item 6.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight } from 'lucide-react'
import { TOUR_STEPS } from './tourSteps'
import { useGhostRoomContext } from '../shell/GhostRoomProvider'
import { useShell } from '../shell/ShellProvider'
import { usePendingDrop } from '../../hooks/usePendingDrop'
import { useRoute } from '../../lib/router'
import { trackEvent } from '../../lib/analytics'
import {
  TOUR_BACK_CTA,
  TOUR_DIALOG_LABEL,
  TOUR_DONE_CTA,
  TOUR_NEXT_CTA,
  TOUR_SKIP_CTA,
  tourStepCounter,
} from '../../lib/copyDeck'
import { hasCompletedTour, markTourCompleted } from '../../lib/tourStorage'
import { wasShareClaimBoot } from '../../lib/shareQuery'
import { cn } from '../../lib/cn'

const DESKTOP_QUERY = '(min-width: 768px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Tooltip width on desktop. The mobile sheet is width driven by CSS instead. */
const DIALOG_WIDTH = 380
const GAP = 16
const VIEWPORT_MARGIN = 16
/** The 4px breathing room around the anchor, and the ring's inner padding. */
const HIGHLIGHT_INFLATE = 4
const AUTO_SHOW_DELAY_MS = 700
/** Jet Ink at 55 percent, carried as one large shadow so the ring has a hole. */
const SCRIM_SHADOW = '0 0 0 9999px rgba(13, 15, 18, 0.55)'

/**
 * Two tone highlight. The outer 2px is the Acid Lime border, the inner 2px is
 * Jet Ink drawn as an inset shadow. Lime alone vanishes against the Acid Lime
 * pairing card, and ink alone would drop the brand ring, so the pair stays
 * readable on all four anchors: the lime code card, the Cobalt send card, the
 * timer row inside it, and the quiet offline link.
 */
const HIGHLIGHT_SHADOW = `inset 0 0 0 2px var(--color-ink-950), ${SCRIM_SHADOW}`

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** A measured anchor, plus the viewport it was measured in. */
type TourRect = {
  top: number
  left: number
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
}

type TooltipPlacement = {
  top: number
  left: number
  width: number
}

function readDesktopQuery(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(DESKTOP_QUERY).matches
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/**
 * Measures one anchor, inflated by 4px and clamped to the viewport. A collapsed
 * or zero sized card returns null, which centres the tooltip instead of pointing
 * at nothing.
 */
function measureAnchor(element: HTMLElement): TourRect | null {
  const box = element.getBoundingClientRect()
  if (box.width <= 0 || box.height <= 0) return null

  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const top = Math.max(0, box.top - HIGHLIGHT_INFLATE)
  const left = Math.max(0, box.left - HIGHLIGHT_INFLATE)
  const bottom = Math.min(viewportHeight, box.bottom + HIGHLIGHT_INFLATE)
  const right = Math.min(viewportWidth, box.right + HIGHLIGHT_INFLATE)

  if (bottom <= top || right <= left) return null

  return {
    top,
    left,
    width: right - left,
    height: bottom - top,
    viewportWidth,
    viewportHeight,
  }
}

/** Sub-pixel jitter from scroll and zoom must not queue a render. */
function sameRect(current: TourRect | null, next: TourRect | null): boolean {
  if (!current || !next) return current === next
  return (
    Math.abs(current.top - next.top) < 0.5 &&
    Math.abs(current.left - next.left) < 0.5 &&
    Math.abs(current.width - next.width) < 0.5 &&
    Math.abs(current.height - next.height) < 0.5 &&
    current.viewportWidth === next.viewportWidth &&
    current.viewportHeight === next.viewportHeight
  )
}

/**
 * Where the page must scroll to put an anchor in the strip above the mobile
 * sheet. The result is a delta in page pixels, never an absolute position, so
 * the browser still owns the clamping and a second call settles at zero.
 *
 * Source: docs/tasks/step-18-v021-guided-tour/qa-report.md finding F-02. The
 * phone sheet covers the bottom third of the screen, so the viewport centre is
 * not the centre of the space a person can actually see.
 */
function mobileScrollDelta(anchorTop: number, anchorHeight: number, sheetTop: number): number {
  const freeTop = VIEWPORT_MARGIN
  const freeBottom = Math.max(freeTop, sheetTop)
  const freeHeight = freeBottom - freeTop

  if (anchorHeight <= freeHeight) {
    // Short enough to sit whole in the strip: centre it there, not in the
    // viewport, so the sheet never hides the thing the step is talking about.
    const anchorCenter = anchorTop + anchorHeight / 2
    return anchorCenter - (freeTop + freeBottom) / 2
  }

  // Taller than the strip: this is the Lime pairing card on a phone. Centring it
  // would push the code and the heading under the sheet, so show its head and
  // keep the ring's top edge and side edges in view.
  return anchorTop - freeTop
}

/**
 * Global CSS sets `scroll-behavior: smooth`, which wins over `behavior: 'auto'`
 * and makes the page glide while the ring stands still. The tour always jumps,
 * so the highlight and the card land in the same frame. The close path uses the
 * same helper, because a restore should not animate either.
 */
function withoutSmoothScroll(run: () => void) {
  const root = document.documentElement
  const previous = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  try {
    run()
  } finally {
    root.style.scrollBehavior = previous
  }
}

/**
 * Desktop placement: below the anchor when it fits, otherwise above, otherwise
 * beside it when the anchor is taller than the screen, and only then pinned to
 * the bottom edge. The side branch exists so a tall hub card is never covered by
 * the card that explains it.
 */
function desktopPlacement(rect: TourRect, dialogHeight: number): TooltipPlacement {
  const maxLeft = Math.max(VIEWPORT_MARGIN, rect.viewportWidth - DIALOG_WIDTH - VIEWPORT_MARGIN)
  const left = Math.min(Math.max(rect.left, VIEWPORT_MARGIN), maxLeft)
  const below = rect.top + rect.height + GAP
  const above = rect.top - GAP - dialogHeight
  const maxTop = Math.max(VIEWPORT_MARGIN, rect.viewportHeight - dialogHeight - VIEWPORT_MARGIN)
  const clampTop = (value: number) =>
    Math.min(Math.max(value, VIEWPORT_MARGIN), maxTop)

  if (below + dialogHeight <= rect.viewportHeight - VIEWPORT_MARGIN) {
    return { top: below, left, width: DIALOG_WIDTH }
  }

  if (above >= VIEWPORT_MARGIN) {
    return { top: above, left, width: DIALOG_WIDTH }
  }

  // No vertical room above or below: sit beside the ring, never on top of it.
  const right = rect.left + rect.width + GAP
  if (right + DIALOG_WIDTH <= rect.viewportWidth - VIEWPORT_MARGIN) {
    return { top: clampTop(rect.top), left: right, width: DIALOG_WIDTH }
  }

  const leftOfAnchor = rect.left - GAP - DIALOG_WIDTH
  if (leftOfAnchor >= VIEWPORT_MARGIN) {
    return { top: clampTop(rect.top), left: leftOfAnchor, width: DIALOG_WIDTH }
  }

  return { top: maxTop, left, width: DIALOG_WIDTH }
}

const QUIET_CONTROL_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-full px-3 text-sm font-semibold text-brand-ink-muted transition-colors hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-brand-stone disabled:pointer-events-none disabled:opacity-40'

const PRIMARY_CONTROL_CLASS =
  'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-cobalt px-5 text-sm font-bold text-white shadow-pop-cobalt transition-colors hover:bg-brand-cobalt-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 focus-visible:ring-offset-brand-stone sm:ml-auto sm:w-auto sm:min-w-[120px]'

export function GuidedTour() {
  const { tourOpen, tourSource, openTour, closeTour, scannerOpen, feedbackOpen } = useShell()
  const { peers } = useGhostRoomContext()
  const pending = usePendingDrop()
  const { path } = useRoute()

  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<TourRect | null>(null)
  const [dialogHeight, setDialogHeight] = useState(0)
  const [isDesktop, setIsDesktop] = useState(readDesktopQuery)
  const [reducedMotion] = useState(readReducedMotion)
  /** Drives the one fade the tour allows: the tooltip, never the ring. */
  const [shown, setShown] = useState(false)

  const dialogRef = useRef<HTMLElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  /** One auto greeting per page life, never again after a manual close. */
  const autoShownRef = useRef(false)
  const startedRef = useRef(false)
  const lastTrackedStepRef = useRef<number | null>(null)
  /** The page position before the tour moved anything, used by the close path. */
  const preTourScrollRef = useRef(0)
  /** True once the tour has opened, so a plain mount never scrolls the page. */
  const hasOpenedRef = useRef(false)
  /** The pending close restore frame, so a reopen can cancel it. */
  const closeFrameRef = useRef<number | null>(null)

  /**
   * Latest state for the delayed auto open, read at fire time. The person may
   * have opened the scanner, linked a screen, or staged a drop during the 700ms.
   */
  const liveStateRef = useRef({
    tour: tourOpen,
    scanner: scannerOpen,
    feedback: feedbackOpen,
    peers: peers.length,
    pending: Boolean(pending),
  })

  useEffect(() => {
    liveStateRef.current = {
      tour: tourOpen,
      scanner: scannerOpen,
      feedback: feedbackOpen,
      peers: peers.length,
      pending: Boolean(pending),
    }
  }, [tourOpen, scannerOpen, feedbackOpen, peers.length, pending])

  // Desktop or phone decides how the tooltip is positioned and shaped.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const query = window.matchMedia(DESKTOP_QUERY)
    const handleChange = () => setIsDesktop(query.matches)
    handleChange()
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  /*
    Capture the page position before the anchor effect scrolls the first card to
    the middle of the screen. This layout effect is declared above that effect, so
    it runs first, and the close path can put the reader back where they were.
    The flag keeps a plain mount, which never opened the tour, from scheduling a
    restore that would yank an untouched page to offset zero.
  */
  useLayoutEffect(() => {
    if (!tourOpen) return
    preTourScrollRef.current = window.scrollY
    hasOpenedRef.current = true
  }, [tourOpen])

  // Open lifecycle: the start ping and the body scroll lock.
  // The lock stays passive so `scrollIntoView` below behaves like a normal page
  // scroll. The position to restore is captured earlier, in its own layout effect,
  // and applied later by the dedicated close restore effect, because the teardown
  // in here runs before the padding and focus cleanups have settled.
  //
  // Deliberately keyed on `tourOpen` alone: re-running for a source change while
  // the tour is already open would record `hidden` as the previous overflow and
  // leave the page locked after the close. The source is read at open time,
  // which is when `openTour` set both values in the same batch.
  useEffect(() => {
    if (!tourOpen) {
      // Reset so the next open always starts at step one.
      setStepIndex(0)
      startedRef.current = false
      lastTrackedStepRef.current = null
      return
    }

    if (!startedRef.current) {
      startedRef.current = true
      trackEvent('tour_started', { source: tourSource })
    }

    const previousOverflow = document.body.style.overflow
    const previousTouchAction = document.body.style.touchAction
    const previousPaddingRight = document.body.style.paddingRight
    /*
      Hiding the scrollbar widens the page by its width, which shifts every
      centred card sideways while the ring stays put. Reserving the gutter keeps
      the page still, so the ring measured before the lock stays on the card.
    */
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.touchAction = previousTouchAction
      document.body.style.paddingRight = previousPaddingRight
    }
  }, [tourOpen])

  /**
   * Close restore, and the last word on the page position.
   *
   * The order on close is the whole point. Layout cleanups settle first: the
   * focus restore re-focuses the opener, which can pull its own element into
   * view, and the phone padding cleanup removes the reserved bottom space, which
   * shrinks the document under a scrolled page and lets the browser clamp the
   * offset to the new maximum. Both happen before the passives run, and either
   * one can move the page. So the target position is applied one frame later,
   * after the browser has laid the page out again, and it is applied
   * unconditionally: comparing the current offset first would skip the restore
   * exactly when a clamp has already put the reader at the document bottom.
   *
   * Desktop and phone take the same path. The frame is cancelled if the tour
   * reopens before it fires, so a quick replay never lands on a stale position.
   */
  useEffect(() => {
    if (tourOpen) {
      if (closeFrameRef.current !== null) {
        cancelAnimationFrame(closeFrameRef.current)
        closeFrameRef.current = null
      }
      return
    }

    if (!hasOpenedRef.current) return

    closeFrameRef.current = requestAnimationFrame(() => {
      closeFrameRef.current = null
      withoutSmoothScroll(() => window.scrollTo(0, preTourScrollRef.current))
    })

    return () => {
      if (closeFrameRef.current !== null) {
        cancelAnimationFrame(closeFrameRef.current)
        closeFrameRef.current = null
      }
    }
  }, [tourOpen])

  /**
   * Focus capture, autofocus and restore. A layout effect rather than a frame
   * callback: a tab that is not painting (background tab, a dropped frame) must
   * still hand focus to the tour, because Escape and the arrow keys live on the
   * dialog and a lost focus would leave no keyboard exit.
   */
  useLayoutEffect(() => {
    if (!tourOpen) return

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const primary = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')
    primary?.focus()

    return () => {
      previousFocusRef.current?.focus?.()
      previousFocusRef.current = null
    }
  }, [tourOpen])

  // One step ping per rendered step, and never a duplicate from a re-render.
  useEffect(() => {
    if (!tourOpen) return
    const viewedStep = stepIndex + 1
    if (lastTrackedStepRef.current === viewedStep) return
    lastTrackedStepRef.current = viewedStep
    trackEvent('tour_step_viewed', { step: viewedStep })
  }, [stepIndex, tourOpen])

  /*
    The tooltip fades in over 120ms and the ring snaps, which is the only motion
    the spec allows here. Reduced motion renders both at once, so nothing
    transitions at all.
  */
  useEffect(() => {
    if (!tourOpen) {
      setShown(false)
      return
    }
    if (reducedMotion) {
      setShown(true)
      return
    }
    const frame = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(frame)
  }, [tourOpen, reducedMotion])

  /*
    Phone only: the sheet covers the bottom of the page and the hub cards end
    near the document end, so the scroll that lifts an anchor above the sheet
    would clamp early and leave the ring underneath it. Reserving the sheet
    height as temporary bottom padding gives that scroll somewhere to go. It is
    applied inside `withoutSmoothScroll` so the reservation never nudges the page
    with an animation, only the sheet's own height is reserved, and the exact
    previous value comes back on close. Desktop never reserves anything.
  */
  useLayoutEffect(() => {
    if (!tourOpen || isDesktop || dialogHeight <= 0) return

    const previous = document.body.style.paddingBottom
    withoutSmoothScroll(() => {
      document.body.style.paddingBottom = `${Math.ceil(dialogHeight + VIEWPORT_MARGIN)}px`
    })

    return () => {
      document.body.style.paddingBottom = previous
    }
  }, [tourOpen, isDesktop, dialogHeight])

  // Follow the anchor: scroll it into the strip above the sheet, then track
  // scroll, resize and card growth.
  useLayoutEffect(() => {
    if (!tourOpen) {
      setRect(null)
      return
    }

    const step = TOUR_STEPS[stepIndex]
    const element = step ? document.querySelector<HTMLElement>(step.anchor) : null
    if (!element) {
      setRect(null)
      return
    }

    if (isDesktop || dialogHeight <= 0) {
      /*
        Desktop keeps the viewport centre, and the first mobile pass before the
        sheet height is known does the same. That measurement lands in the same
        layout pass, so this effect reruns with the real strip before paint.
      */
      // `behavior: 'auto'` with smooth scrolling suspended: the tour lands on the
      // anchor in the same frame as the ring, it never glides past it.
      withoutSmoothScroll(() =>
        element.scrollIntoView({ block: 'center', behavior: 'auto' }),
      )
    } else {
      /*
        Phone: park the anchor in the visible strip above the sheet instead of the
        viewport centre. Computed from the live box each time, so a rerun after
        the padding or the sheet height changes settles at zero instead of
        scrolling twice. The sheet's measured top is preferred over the height
        arithmetic because it already includes the safe area inset and the sheet's
        own bottom offset.
      */
      const box = element.getBoundingClientRect()
      const sheetTop =
        dialogRef.current?.getBoundingClientRect().top ??
        window.innerHeight - dialogHeight - VIEWPORT_MARGIN
      const delta = mobileScrollDelta(box.top, box.height, sheetTop)
      if (Math.abs(delta) >= 1) {
        withoutSmoothScroll(() => window.scrollBy({ top: delta, behavior: 'auto' }))
      }
    }

    const measure = () => {
      setRect((current) => {
        const next = measureAnchor(element)
        return sameRect(current, next) ? current : next
      })
    }

    measure()
    const frame = requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(element)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      observer?.disconnect()
    }
  }, [stepIndex, tourOpen, isDesktop, dialogHeight])

  // The tooltip's own height decides above or below, so it is measured before
  // paint on every step. Same guard as the anchor: no jitter, no render loop.
  useLayoutEffect(() => {
    if (!tourOpen) {
      setDialogHeight(0)
      return
    }

    const node = dialogRef.current
    if (!node) return

    const measure = () => {
      const next = node.getBoundingClientRect().height
      setDialogHeight((current) => (Math.abs(current - next) < 0.5 ? current : next))
    }

    measure()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(node)
    window.addEventListener('resize', measure)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [tourOpen, stepIndex])

  /**
   * Auto show, once, on a clean hub. Every dependency is also re-checked at fire
   * time, and a change while the timer waits cancels and reschedules it, so an
   * opened scanner or a new screen joining never gets a tooltip in the face.
   */
  useEffect(() => {
    if (autoShownRef.current) return
    if (tourOpen || scannerOpen || feedbackOpen) return
    if (path !== '/') return
    if (wasShareClaimBoot()) return
    if (peers.length > 0) return
    if (pending) return
    if (hasCompletedTour()) return

    const timer = window.setTimeout(() => {
      const live = liveStateRef.current
      if (live.tour || live.scanner || live.feedback) return
      if (live.peers > 0 || live.pending) return
      if (hasCompletedTour()) return

      autoShownRef.current = true
      openTour('auto')
    }, AUTO_SHOW_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [tourOpen, scannerOpen, feedbackOpen, path, peers.length, pending, openTour])

  /** Done, Skip and Escape all land here. The key is written before the close. */
  const finish = useCallback(
    (completed: boolean) => {
      markTourCompleted()
      if (completed) {
        trackEvent('tour_completed', { steps_viewed: stepIndex + 1 })
      } else {
        trackEvent('tour_skipped', { step: stepIndex + 1 })
      }
      closeTour()
    },
    [closeTour, stepIndex],
  )

  const skip = useCallback(() => finish(false), [finish])

  const advance = useCallback(() => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      finish(true)
      return
    }
    setStepIndex(stepIndex + 1)
  }, [finish, stepIndex])

  const goBack = useCallback(() => {
    setStepIndex((current) => Math.max(0, current - 1))
  }, [])

  /**
   * Keys live on the dialog, never on `window`, so a field behind the tour can
   * not be typed into by accident.
   */
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      skip()
      return
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      advance()
      return
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goBack()
      return
    }

    if (event.key !== 'Tab') return

    const node = dialogRef.current
    if (!node) return

    const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return

    const active = document.activeElement
    if (active === node || !node.contains(active)) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
      return
    }

    if (event.shiftKey) {
      if (active === first) {
        event.preventDefault()
        last.focus()
      }
      return
    }

    if (active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!tourOpen) return null

  const step = TOUR_STEPS[stepIndex]
  if (!step) return null

  const StepIcon = step.icon
  const isFirstStep = stepIndex === 0
  const isLastStep = stepIndex === TOUR_STEPS.length - 1
  const placement =
    isDesktop && rect && dialogHeight > 0 ? desktopPlacement(rect, dialogHeight) : null

  // The tooltip is the only surface that fades. The ring always snaps, so a
  // step change never glides across the page. Reduced motion drops the fade.
  const motionClass = reducedMotion
    ? ''
    : cn(
        'transition-opacity duration-[120ms] ease-[var(--ease-out)]',
        shown ? 'opacity-100' : 'opacity-0',
      )

  const dialogStyle: CSSProperties = isDesktop
    ? placement
      ? { top: placement.top, left: placement.left, width: placement.width }
      : { inset: 0, margin: 'auto', width: DIALOG_WIDTH, height: 'fit-content' }
    : {}

  const highlightStyle: CSSProperties | null = rect
    ? {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        boxShadow: HIGHLIGHT_SHADOW,
      }
    : null

  return createPortal(
    <div className="fixed inset-0 z-[90]" role="presentation">
      {highlightStyle ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[24px] border-2 border-brand-lime"
          style={highlightStyle}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-brand-ink/55" />
      )}

      {/*
        Absorbs pointer input so a tap on the dimmed page does nothing at all.
        It has no handler on purpose: the backdrop never closes the tour.
      */}
      <div aria-hidden="true" className="absolute inset-0" />

      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        style={dialogStyle}
        className={cn(
          'fixed flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto overscroll-contain rounded-[24px] bg-brand-stone p-5 text-brand-ink shadow-lift focus-visible:outline-none',
          motionClass,
          isDesktop
            ? 'max-w-[calc(100vw-2rem)]'
            : 'bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 w-[calc(100%-2rem)] max-w-[520px] -translate-x-1/2',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink">
            <StepIcon size={20} strokeWidth={2} aria-hidden="true" />
          </span>

          <div className="flex items-center gap-2.5">
            <span className="type-eyebrow hidden text-brand-ink-muted sm:inline">
              {TOUR_DIALOG_LABEL}
            </span>
            <span className="type-numeral shrink-0 rounded-full bg-brand-surface px-2.5 py-1 text-xs font-bold text-brand-ink">
              {tourStepCounter(stepIndex + 1, TOUR_STEPS.length)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 id="tour-title" className="type-h3 text-balance text-brand-ink">
            {step.title}
          </h2>
          <p id="tour-body" className="max-w-[38ch] text-sm font-semibold leading-relaxed text-brand-ink-muted">
            {step.body}
          </p>
        </div>

        <div aria-hidden="true" className="flex items-center gap-1.5">
          {TOUR_STEPS.map((entry, index) => (
            <span
              key={entry.id}
              className={cn(
                'h-2 w-2 rounded-full',
                index === stepIndex ? 'bg-brand-cobalt' : 'bg-brand-line',
              )}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={goBack}
            disabled={isFirstStep}
            className={QUIET_CONTROL_CLASS}
          >
            {TOUR_BACK_CTA}
          </button>

          <button type="button" onClick={skip} className={QUIET_CONTROL_CLASS}>
            {TOUR_SKIP_CTA}
          </button>

          <button type="button" data-autofocus onClick={advance} className={PRIMARY_CONTROL_CLASS}>
            <span>{isLastStep ? TOUR_DONE_CTA : TOUR_NEXT_CTA}</span>
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
