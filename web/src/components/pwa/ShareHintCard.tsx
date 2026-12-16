/**
 * Share sheet hint.
 * Source: docs/02-brand-persona-and-copy.md section 2.6, decisions.md D-028 item 7.
 *
 * The installed app can receive a photo straight from any gallery share sheet on
 * Android, ChromeOS, and Edge. Everything else cannot, so the card tells the
 * plain truth instead of promising a feature the browser does not have.
 *
 * It is information only: no install button, because the install card on the hub
 * already owns that action, and no iOS promise, because Safari has no share
 * target at all.
 */

import { Share2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import {
  SHARE_HINT_BODY_INSTALLED,
  SHARE_HINT_BODY_NOT_INSTALLED,
  SHARE_HINT_FOOTNOTE,
  SHARE_HINT_TITLE,
} from '../../lib/copyDeck'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { SquiggleCardBg } from '../brand/SquiggleCardBg'

type ShareHintCardProps = {
  /**
   * `hub` renders only on an installed app, so most first time visitors never
   * see it. `info` always renders on How It Works, where a curious reader is.
   */
  variant?: 'hub' | 'info'
  className?: string
}

export function ShareHintCard({ variant = 'hub', className }: ShareHintCardProps) {
  const { isInstalled } = usePwaInstall()

  if (variant === 'hub' && !isInstalled) return null

  const body = isInstalled ? SHARE_HINT_BODY_INSTALLED : SHARE_HINT_BODY_NOT_INSTALLED

  return (
    <section
      aria-labelledby="share-hint-title"
      className={cn(
        'relative overflow-hidden rounded-[32px] border border-brand-line bg-brand-stone p-5 shadow-soft md:p-6',
        className,
      )}
    >
      <SquiggleCardBg
        variant="single-loop"
        tone="forest"
        opacity={0.08}
        placement="bottom-right"
      />

      <div className="relative flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink">
          <Share2 size={20} strokeWidth={2} aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <h2 id="share-hint-title" className="type-h3">
            {SHARE_HINT_TITLE}
          </h2>
          <p className="mt-1 text-sm font-medium text-brand-ink-muted">{body}</p>
          <p className="mt-2 text-xs font-semibold text-brand-ink-muted">
            {SHARE_HINT_FOOTNOTE}
          </p>
        </div>
      </div>
    </section>
  )
}
