import { useEffect, useRef, useState, type RefObject } from 'react'
import type { AgentSessionPromptResponse } from '../../../../shared/agent-session/agent-session-question-answer'
import type { StructuredPromptItem } from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { translate } from '@/i18n/i18n'
import { DecisionCard } from './DecisionCard'
import type { DecisionAnswer, DecisionCard as DecisionCardSpec } from './decision-card-spec'
import {
  SKIP_ACTION_ID,
  decisionCardFromPrompt,
  promptResponseFromAnswer
} from './structured-prompt-decision-card'

/** The chat's pending prompt as a decision card, or null when it needs the step-by-step chat card. */
export function chatDecisionCard(
  prompt: StructuredPromptItem,
  agentName: string
): DecisionCardSpec | null {
  return decisionCardFromPrompt(prompt, { agentName, surface: 'chat' })
}

/**
 * Stands in for the composer while the agent waits on one question or approval.
 * The answer takes the chat's own response path; Skip cancels the prompt as the chat card does.
 */
export function ChatDecisionCard({
  prompt,
  card,
  holding,
  onRespond,
  onCancel,
  autoFocus,
  replyRef
}: {
  prompt: StructuredPromptItem
  card: DecisionCardSpec
  /** True from the press until the host retires the prompt or refuses the answer. */
  holding: boolean
  onRespond: (response: AgentSessionPromptResponse) => Promise<unknown>
  onCancel: () => void
  autoFocus: boolean
  replyRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
}): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null)
  const [pressed, setPressed] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    if (!autoFocus) {
      return
    }
    // Keyboard starts on the agent's pick, as the chat card's focus does.
    const target = rootRef.current?.querySelector<HTMLElement>(
      '[role="radio"][data-state="checked"], [role="radio"], [role="checkbox"], button:not(:disabled)'
    )
    target?.focus({ preventScroll: true })
  }, [autoFocus])

  const notTaken = translate(
    'components.decision-cards.notTakenHere',
    'The agent did not take this answer. Try again.'
  )
  const answer = async (decision: DecisionAnswer): Promise<void> => {
    if (decision.actionId === SKIP_ACTION_ID) {
      onCancel()
      return
    }
    const response = promptResponseFromAnswer(prompt, decision)
    if (!response) {
      setFailure(notTaken)
      return
    }
    setFailure(null)
    setPressed(decision.actionId)
    try {
      if ((await onRespond(response)) === null) {
        setFailure(notTaken)
      }
    } catch {
      setFailure(notTaken)
    }
  }

  const phase = failure
    ? { kind: 'failed' as const, message: failure }
    : holding && pressed
      ? { kind: 'working' as const, actionId: pressed }
      : { kind: 'proposed' as const }

  return (
    <div
      ref={rootRef}
      data-slot="chat-decision-card"
      className="mx-auto w-full max-w-(--chat-content-max-width) px-3 pt-2 pb-4 sm:px-4"
    >
      <DecisionCard
        card={card}
        phase={phase}
        onAnswer={(decision) => void answer(decision)}
        replyRef={(node) => {
          if (replyRef) {
            replyRef.current = node
          }
        }}
      />
    </div>
  )
}
