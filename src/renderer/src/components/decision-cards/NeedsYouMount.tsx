import { useEffect, useMemo, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { conductorAppearanceEnabled } from '../../../../shared/maestro-settings'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { getIndexedWorktreeById } from '@/store/slices/worktrees/listing/worktree-catalog-index'
import { getStructuredAgentSessionStatusFeed } from '@/runtime/structured-agent-session-status-feed'
import { openDesktopStructuredSession } from '@/lib/activate-ai-vault-structured-session'
import type { AgentSessionStatusSummary } from '../../../../shared/agent-session/agent-session-wire'
import type { RuntimeClientTarget } from '../../../../shared/runtime-client-target'
import { SessionDecisionCards } from './SessionDecisionCards'

const LOCAL: RuntimeClientTarget = { kind: 'local' }
const AGENT_NAMES: Record<string, string> = { claude: 'Claude', codex: 'Codex' }

export type Waiting = { summary: AgentSessionStatusSummary; target: RuntimeClientTarget }

/** Host targets worth asking: this machine plus every remote host that currently answers. */
function useReachableTargets(): RuntimeClientTarget[] {
  const runtimeEnvironments = useAppStore((state) => state.runtimeEnvironments)
  const statusById = useAppStore((state) => state.runtimeStatusByEnvironmentId)
  const reachable = runtimeEnvironments
    .filter(({ id }) => statusById.get(id)?.status != null)
    .map(({ id }) => id)
  const key = reachable.join('\n')
  return useMemo(
    () => [
      LOCAL,
      ...(key ? key.split('\n') : []).map((environmentId): RuntimeClientTarget => ({
        kind: 'environment',
        environmentId
      }))
    ],
    [key]
  )
}

/** Holds a feed open and listens to it; the returned stop releases both. */
function watchFeed(
  feed: ReturnType<typeof getStructuredAgentSessionStatusFeed>,
  onChange: () => void
): () => void {
  const release = feed.activate()
  const unsubscribe = feed.subscribe(onChange)
  return () => {
    unsubscribe()
    release()
  }
}

function useSessionsNeedingYou(targets: readonly RuntimeClientTarget[]): Waiting[] {
  const [sessions, setSessions] = useState<Waiting[]>([])
  useEffect(() => {
    const feeds = targets.map((target) => ({
      target,
      feed: getStructuredAgentSessionStatusFeed(target)
    }))
    let lastKey = ''
    const read = (): void => {
      const next = feeds
        .flatMap(({ target, feed }) =>
          [...feed.getSnapshot().values()]
            // Only sessions the host confirmed this connection: stale snapshots never resolve.
            .filter(
              (summary) =>
                summary.status === 'attention' &&
                feed.getSessionObservation(summary.sessionId) === 'live'
            )
            .map((summary) => ({ summary, target }))
        )
        .sort(
          (a, b) =>
            (a.summary.statusStartedAt ?? a.summary.updatedAt) -
            (b.summary.statusStartedAt ?? b.summary.updatedAt)
        )
      const key = next.map(({ summary }) => `${summary.sessionId}:${summary.updatedAt}`).join('|')
      if (key !== lastKey) {
        lastKey = key
        setSessions(next)
      }
    }
    const stops = feeds.map(({ feed }) => watchFeed(feed, read))
    read()
    return () => stops.forEach((stop) => stop())
  }, [targets])
  return sessions
}

/**
 * Agents waiting on the person. While `keepAnswered` is on, answered sessions stay listed so
 * their receipts remain visible after the agent moves on.
 */
export function useNeedsYou(keepAnswered: boolean): { count: number; shown: Waiting[] } {
  const sessions = useSessionsNeedingYou(useReachableTargets())
  const [shown, setShown] = useState<Waiting[]>([])
  useEffect(() => {
    setShown((previous) => {
      if (!keepAnswered) {
        return sessions
      }
      const next = new Map(previous.map((waiting) => [waiting.summary.sessionId, waiting]))
      sessions.forEach((waiting) => next.set(waiting.summary.sessionId, waiting))
      return [...next.values()]
    })
  }, [sessions, keepAnswered])
  return { count: sessions.length, shown }
}

/** One decision-card group per waiting session. */
export function NeedsYouCards({
  shown,
  onOpenThread
}: {
  shown: readonly Waiting[]
  onOpenThread?: () => void
}): React.JSX.Element {
  const worktreesByRepo = useAppStore(selectWorktreesByRepo)
  return (
    <>
      {shown.map(({ summary, target }) => {
        const worktree = getIndexedWorktreeById(worktreesByRepo, summary.workspaceId)
        const context = [worktree?.displayName, summary.conversationName]
          .filter(Boolean)
          .join(' · ')
        return (
          <SessionDecisionCards
            key={summary.sessionId}
            sessionId={summary.sessionId}
            target={target}
            agentName={AGENT_NAMES[summary.agent] ?? summary.agent}
            {...(context ? { context } : {})}
            onOpenThread={() => {
              onOpenThread?.()
              void openDesktopStructuredSession(
                {
                  kind: 'history',
                  structuredSession: {
                    sessionId: summary.sessionId,
                    workspaceId: summary.workspaceId
                  },
                  agent: summary.agent
                },
                target
              )
            }}
          />
        )
      })}
    </>
  )
}

/** Floating entry point outside the Dashboard, which shows the same cards in its main pane. */
export function NeedsYouMount(): React.JSX.Element | null {
  const enabled = useAppStore((state) => conductorAppearanceEnabled(state.settings))
  return enabled ? <NeedsYouSheet /> : null
}

function NeedsYouSheet(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const { count, shown } = useNeedsYou(open)
  const onDashboard = useAppStore((state) => state.activeView === 'activity')

  return (
    <>
      {(count > 0 || open) && !onDashboard ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium text-card-foreground shadow-floating transition-transform duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none"
        >
          <span className="size-2 rounded-full bg-agent-question" aria-hidden />
          {count === 0
            ? translate('components.decision-cards.nothingNeedsYou', 'Nothing needs you')
            : translate('components.decision-cards.agentsNeedYou', '{{count}} agents need you', {
                count,
                defaultValue_one: '{{count}} agent needs you'
              })}
        </button>
      ) : null}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[480px] sm:max-w-[480px]">
          <div className="border-b border-border">
            <SheetHeader>
              <SheetTitle>
                {translate('components.decision-cards.sheetTitle', 'Needs you')}
              </SheetTitle>
              <SheetDescription>
                {translate(
                  'components.decision-cards.sheetDescription',
                  'Answer here. The agent keeps going without you opening its chat.'
                )}
              </SheetDescription>
            </SheetHeader>
          </div>
          <div className="scrollbar-sleek flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            {shown.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {translate('components.decision-cards.empty', 'No agent is waiting on you.')}
              </p>
            ) : null}
            <NeedsYouCards shown={shown} onOpenThread={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
