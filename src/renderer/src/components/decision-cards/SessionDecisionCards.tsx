import { useState } from 'react'
import type { RuntimeClientTarget } from '../../../../shared/runtime-client-target'
import {
  pendingStructuredSessionPrompts,
  type StructuredPromptItem
} from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { useStructuredAgentSessionTransport } from '../native-chat/session/structured/use-structured-agent-session-transport'
import { useStructuredAgentSessionTransportState } from '../native-chat/session/structured/use-structured-agent-session-transport-state'
import { respondToStructuredAgentSessionPrompt } from '../native-chat/prompts/structured-agent-session-prompt-response'
import { translate } from '@/i18n/i18n'
import { DecisionCard } from './DecisionCard'
import {
  choiceLabel,
  type DecisionAnswer,
  type DecisionCard as DecisionCardSpec,
  type DecisionCardPhase
} from './decision-card-spec'
import { decisionCardFromPrompt, promptResponseFromAnswer } from './structured-prompt-decision-card'

type Settled = { card: DecisionCardSpec; phase: DecisionCardPhase }

// "Not now" outlives the sheet: the prompt stays pending in the chat, so remember it per app run.
const dismissedPrompts = new Set<string>()
const promptKey = (sessionId: string, item: StructuredPromptItem): string =>
  `${sessionId}:${item.itemId}:${item.revision}`

/** One session's pending prompts as cards, answered through the chat's own prompt-response path. */
export function SessionDecisionCards({
  sessionId,
  target,
  agentName,
  context,
  onOpenThread
}: {
  sessionId: string
  target: RuntimeClientTarget
  agentName: string
  context?: string
  onOpenThread: () => void
}): React.JSX.Element | null {
  const transport = useStructuredAgentSessionTransport({
    sessionId,
    target,
    isVisible: true,
    enabled: true,
    agentName
  })
  const transportState = useStructuredAgentSessionTransportState(transport.state, true)
  const prompts = pendingStructuredSessionPrompts(transportState)
  const [phases, setPhases] = useState<ReadonlyMap<string, DecisionCardPhase>>(new Map())
  // Answered cards stay as receipts after the host resolves the prompt and drops it from `prompts`.
  const [settled, setSettled] = useState<ReadonlyMap<string, Settled>>(new Map())

  const setPhase = (id: string, phase: DecisionCardPhase): void =>
    setPhases((current) => new Map(current).set(id, phase))

  const answer = async (
    item: StructuredPromptItem,
    card: DecisionCardSpec,
    decision: DecisionAnswer
  ): Promise<void> => {
    const action = [card.primary, card.secondary, ...(card.others ?? [])].find(
      (candidate) => candidate?.id === decision.actionId
    )
    if (action?.dismisses) {
      dismissedPrompts.add(promptKey(sessionId, item))
      setSettled((current) =>
        new Map(current).set(item.itemId, { card, phase: { kind: 'done', actionId: action.id } })
      )
      return
    }
    const response = promptResponseFromAnswer(item, decision)
    if (!response) {
      setPhase(item.itemId, {
        kind: 'failed',
        message: translate(
          'components.decision-cards.needsAnswer',
          'Pick an option or write an answer.'
        )
      })
      return
    }
    setPhase(item.itemId, { kind: 'working', actionId: decision.actionId })
    let result: Awaited<ReturnType<typeof respondToStructuredAgentSessionPrompt>> = null
    try {
      result = await respondToStructuredAgentSessionPrompt({
        item,
        response,
        action: transport.admit()
      })
    } catch {
      result = null
    }
    if (result === null) {
      setPhase(item.itemId, {
        kind: 'failed',
        message: translate(
          'components.decision-cards.notTaken',
          'The agent did not take this answer. Open the chat to answer there.'
        )
      })
      return
    }
    const chosen = decision.selection.map((id) => choiceLabel(card, id) ?? id).join(', ')
    setSettled((current) =>
      new Map(current).set(item.itemId, {
        card,
        phase: {
          kind: 'done',
          actionId: decision.actionId,
          summary: [
            chosen || decision.reply,
            translate('components.decision-cards.sentTo', 'sent to {{agent}}', { agent: agentName })
          ]
            .filter(Boolean)
            .join(' · ')
        }
      })
    )
  }

  const live = prompts.filter(
    (item) => !settled.has(item.itemId) && !dismissedPrompts.has(promptKey(sessionId, item))
  )
  const cards = live.flatMap((item) => {
    const card = decisionCardFromPrompt(item, { agentName, ...(context ? { context } : {}) })
    return card ? [{ item, card }] : []
  })
  const unsupported = live.length - cards.length

  if (cards.length === 0 && settled.size === 0 && unsupported === 0) {
    return null
  }
  return (
    <div className="flex flex-col gap-2">
      {cards.map(({ item, card }) => (
        <DecisionCard
          // A new revision of the same prompt starts a fresh card, not stale local selection.
          key={`${item.itemId}:${item.revision}`}
          card={card}
          phase={phases.get(item.itemId) ?? { kind: 'proposed' }}
          onAnswer={(decision) => void answer(item, card, decision)}
          onOpenThread={onOpenThread}
        />
      ))}
      {unsupported > 0 ? (
        <button
          type="button"
          onClick={onOpenThread}
          className="rounded-xl border border-dashed border-border px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-accent"
        >
          {translate(
            'components.decision-cards.multiPart',
            '{{agent}} asked {{count}} multi-part questions. Open the chat to answer.',
            {
              agent: agentName,
              count: unsupported,
              defaultValue_one: '{{agent}} asked a multi-part question. Open the chat to answer.'
            }
          )}
        </button>
      ) : null}
      {[...settled.entries()].map(([id, { card, phase }]) => (
        <DecisionCard
          key={id}
          card={card}
          phase={phase}
          onAnswer={() => {}}
          onOpenThread={onOpenThread}
        />
      ))}
    </div>
  )
}
