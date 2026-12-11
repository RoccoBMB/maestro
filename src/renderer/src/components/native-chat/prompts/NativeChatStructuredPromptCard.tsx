import type { RefObject } from 'react'
import { agentSessionPromptQuestions } from '../../../../../shared/agent-session/agent-session-question-answer'
import type { StructuredPromptItem } from '../../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { conductorAppearanceEnabled } from '../../../../../shared/maestro-settings'
import { chatApprovalFromJournal } from '../../../../../shared/native-chat/input/native-chat-interactive-prompt'
import { useAppStore } from '@/store'
import { ChatDecisionCard, chatDecisionCard } from '../../decision-cards/ChatDecisionCard'
import { NativeChatApprovalCard } from './NativeChatApprovalCard'
import { NativeChatStructuredQuestionCard } from './NativeChatStructuredQuestionCard'
import type { useStructuredPromptResponseHold } from './use-structured-prompt-response-hold'

/**
 * The card that stands in for the composer while the agent waits on the person.
 * Conductor appearance answers single questions on a decision card.
 */
export function NativeChatStructuredPromptCard({
  prompt,
  agentName,
  response,
  onCancel,
  answerable,
  shouldFocus,
  answerInputRef
}: {
  prompt: StructuredPromptItem
  agentName: string
  response: ReturnType<typeof useStructuredPromptResponseHold>
  onCancel: () => void
  /** False when this build cannot answer the prompt; the chat's own cards say why. */
  answerable: boolean
  shouldFocus: boolean
  answerInputRef: RefObject<HTMLTextAreaElement | null>
}): React.JSX.Element | null {
  const decisionCards = useAppStore((store) => conductorAppearanceEnabled(store.settings))
  const card = decisionCards && answerable ? chatDecisionCard(prompt, agentName) : null
  const key = `${prompt.itemId}:${prompt.revision}`
  const isSubmitting = response.holds(prompt)
  if (card) {
    return (
      <ChatDecisionCard
        key={key}
        prompt={prompt}
        card={card}
        holding={isSubmitting}
        onRespond={(answer) => response.respond(prompt, answer)}
        onCancel={onCancel}
        autoFocus={shouldFocus}
        replyRef={answerInputRef}
      />
    )
  }
  if (prompt.body.kind === 'approval') {
    return (
      <NativeChatApprovalCard
        key={key}
        approval={chatApprovalFromJournal(prompt.body)}
        onChoose={(optionId) => void response.respond(prompt, { kind: 'option', optionId })}
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        shouldFocus={shouldFocus}
      />
    )
  }
  return (
    <NativeChatStructuredQuestionCard
      key={key}
      questions={agentSessionPromptQuestions(prompt.body)}
      onAnswer={(answer) => void response.respond(prompt, answer)}
      isSubmitting={isSubmitting}
      onCancel={onCancel}
      shouldFocus={shouldFocus}
      answerInputRef={answerInputRef}
    />
  )
}
