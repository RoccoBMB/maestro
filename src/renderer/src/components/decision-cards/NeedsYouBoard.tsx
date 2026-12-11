import { conductorAppearanceEnabled } from '../../../../shared/maestro-settings'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { NeedsYouCards, useNeedsYou } from './NeedsYouMount'

/**
 * Dashboard main pane before an agent is picked: the waiting agents as decision cards.
 * Shows the pane's own empty state (`fallback`) when no agent is waiting.
 */
export function NeedsYouBoard({ fallback }: { fallback: React.ReactNode }): React.ReactNode {
  const enabled = useAppStore((state) => conductorAppearanceEnabled(state.settings))
  return enabled ? <WaitingAgents fallback={fallback} /> : fallback
}

function WaitingAgents({ fallback }: { fallback: React.ReactNode }): React.ReactNode {
  const { shown } = useNeedsYou(true)
  if (shown.length === 0) {
    return fallback
  }
  return (
    <div className="scrollbar-sleek h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-6 py-10">
        <header className="flex flex-col gap-1 px-1">
          <h2 className="text-lg font-medium">
            {translate('components.decision-cards.sheetTitle', 'Needs you')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {translate(
              'components.decision-cards.sheetDescription',
              'Answer here. The agent keeps going without you opening its chat.'
            )}
          </p>
        </header>
        <NeedsYouCards shown={shown} />
      </div>
    </div>
  )
}
