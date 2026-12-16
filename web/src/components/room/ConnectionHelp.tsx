import { useId, useState } from 'react'
import { ChevronDown, ShieldAlert, Wifi } from 'lucide-react'
import { cn } from '../../lib/cn'
import {
  CONNECTION_HELP_CTA,
  CONNECTION_HELP_FIREWALL,
  CONNECTION_HELP_SAME_WIFI,
} from '../../lib/copyDeck'

type ConnectionHelpProps = {
  /** Aligns the closed disclosure with the action it sits under. */
  className?: string
}

/**
 * Two honest lines about why a link can fail, folded away until asked for.
 *
 * Nothing here promises a relay or a different network route: cross network
 * relay is deferred (decisions.md D-024). The two lines only name the fast route
 * and the two common blockers.
 * Source: docs/02-brand-persona-and-copy.md section 2.3, decisions.md D-025.
 */
export function ConnectionHelp({ className }: ConnectionHelpProps) {
  const [open, setOpen] = useState(false)
  const panelId = `connection-help-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-2 text-xs font-bold text-brand-ink-muted transition-colors duration-200 motion-reduce:transition-none hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cobalt focus-visible:ring-offset-2"
      >
        <span>{CONNECTION_HELP_CTA}</span>
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={cn(
            'transition-transform duration-200 motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>

      <div id={panelId}>
        {open ? (
          <ul className="flex flex-col gap-1.5 rounded-[18px] bg-brand-stone px-4 py-3 text-xs font-semibold leading-snug text-brand-ink/80">
            <li className="flex items-start gap-2">
              <Wifi
                size={14}
                strokeWidth={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-brand-cobalt"
              />
              <span>{CONNECTION_HELP_SAME_WIFI}</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert
                size={14}
                strokeWidth={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-brand-cobalt"
              />
              <span>{CONNECTION_HELP_FIREWALL}</span>
            </li>
          </ul>
        ) : null}
      </div>
    </div>
  )
}
