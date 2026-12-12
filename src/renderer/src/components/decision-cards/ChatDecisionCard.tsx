import { useRef, useState, type RefObject } from 'react'
import type { AgentSessionPromptResponse } from '../../../../shared/agent-session/agent-session-question-answer'
import type { StructuredPromptItem } from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { isEditableTarget } from '@/lib/editable-target'
import { translate } from '@/i18n/i18n'
import { useNativeChatPromptCardFocus } from '../native-chat/prompts/use-native-chat-prompt-card-focus'
import { useNativeChatQuestionKeys } from '../native-chat/prompts/use-native-chat-question-keys'
import { DecisionCard } from './DecisionCard'
import {
  selectableBlock,
  type DecisionAnswer,
  type DecisionCard as DecisionCardSpec,
  type DecisionCardPhase
} from './decision-card-spec'
import {
  SKIP_ACTION_ID,
  decisionCardFromPrompt,
  promptResponseFromAnswer
} from './structured-prompt-decision-card'

/** A chat's single question as a decision card; null keeps the chat's own card (approvals, several questions). */
export function chatDecisionCard(
  prompt: StructuredPromptItem,
  agentName: string
): DecisionCardSpec | null {
  return decisionCardFromPrompt(prompt, { agentName, surface: 'chat' })
}

/**
 * Stands in for the composer while the agent waits on one question.
 * The answer takes the chat's own response path; Skip and Escape cancel the prompt as the chat card does.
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
  const [pressed, setPressed] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const cancel = (): void => {
    if (cancelling) {
      return
    }
    setCancelling(true)
    onCancel()
  }
  const notTaken = translate(
    'components.decision-cards.notTakenHere',
    'The agent did not take this answer. Try again.'
  )
  const answer = async (decision: DecisionAnswer): Promise<void> => {
    if (decision.actionId === SKIP_ACTION_ID) {
      cancel()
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

  const phase: DecisionCardPhase = cancelling
    ? { kind: 'working', actionId: SKIP_ACTION_ID }
    : failure
      ? { kind: 'failed', message: failure }
      : holding && pressed
        ? { kind: 'working', actionId: pressed }
        : { kind: 'proposed' }

  return (
    <ChatDecisionSurface
      card={card}
      phase={phase}
      autoFocus={autoFocus}
      replyRef={replyRef}
      onAnswer={answer}
      onCancel={cancel}
    />
  )
}

export function ChatDecisionSurface({
  card,
  phase,
  autoFocus,
  replyRef,
  onAnswer,
  onCancel,
  onCollapse
}: {
  card: DecisionCardSpec
  phase: DecisionCardPhase
  autoFocus: boolean
  replyRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
  onAnswer: (answer: DecisionAnswer) => void
  onCancel: () => void
  onCollapse?: () => void
}): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null)
  // Focus the card, not a control: an Enter that lands as the card arrives must not answer.
  useNativeChatPromptCardFocus(rootRef, autoFocus)
  const choices = selectableBlock(card)
  const choiceCount =
    choices?.kind === 'checklist'
      ? choices.items.length
      : choices?.kind === 'options'
        ? choices.options.length
        : 0
  // 1–9 pick a row, as on the chat card; the row's own control keeps selection state.
  useNativeChatQuestionKeys(
    rootRef,
    autoFocus && phase.kind !== 'working',
    choiceCount,
    (index) =>
      rootRef.current
        ?.querySelectorAll<HTMLElement>('[role="radio"], [role="checkbox"]')
        [index]?.click(),
    () => false
  )

  return (
    <div
      ref={rootRef}
      data-slot="chat-decision-card"
      data-native-chat-prompt-card-focus={autoFocus || undefined}
      tabIndex={-1}
      onKeyDown={(event) => {
        // Escape in the reply field is editing, as on the chat card.
        if (
          event.key === 'Escape' &&
          !event.nativeEvent.isComposing &&
          !isEditableTarget(event.target)
        ) {
          event.preventDefault()
          event.stopPropagation()
          onCancel()
        }
      }}
      className="mx-auto max-h-full min-h-0 w-full scrollbar-sleek overflow-y-auto max-w-(--chat-content-max-width) px-3 pt-2 pb-4 outline-none sm:px-4"
    >
      <DecisionCard
        card={card}
        phase={phase}
        onAnswer={onAnswer}
        onCollapse={onCollapse}
        replyRef={(node) => {
          if (replyRef) {
            replyRef.current = node
          }
        }}
      />
    </div>
  )
}
