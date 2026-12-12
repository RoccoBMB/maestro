import { nativeChatAskDismissKey } from '../../../../shared/native-chat/input/native-chat-ask-dismiss-key'
import { askTypedText } from '../../../../shared/native-chat/input/native-chat-ask-card-rules'
import { translate } from '@/i18n/i18n'
import {
  NativeChatQuestionCard,
  type NativeChatQuestionCardProps
} from '../native-chat/prompts/NativeChatQuestionCard'
import { ChatDecisionSurface } from './ChatDecisionCard'
import { questionDecisionCard, SKIP_ACTION_ID } from './structured-prompt-decision-card'
import type { DecisionCardPhase } from './decision-card-spec'

export function TerminalQuestionCard({
  decisionAgent,
  failed,
  ...props
}: NativeChatQuestionCardProps & {
  decisionAgent?: string
  failed: boolean
}) {
  const {
    prompt,
    onAnswer,
    onCancel,
    onCollapse,
    shouldFocus,
    isSubmitting,
    isCancelling,
    answerInputRef
  } = props
  const [question] = prompt.questions
  if (!decisionAgent || !question || prompt.questions.length !== 1 || question.hasPreviews) {
    return <NativeChatQuestionCard {...props} />
  }
  const id = nativeChatAskDismissKey(prompt) ?? 'question'
  // The terminal accepts numbered positions, even when two labels are identical.
  const options = question.options.map((option, position) => ({ ...option, id: String(position) }))
  const card = questionDecisionCard(
    { ...question, id, options, freeTextQuestionId: id },
    { id, agentName: decisionAgent },
    true
  )
  const phase: DecisionCardPhase = isSubmitting
    ? { kind: 'working', actionId: isCancelling ? SKIP_ACTION_ID : card.primary.id }
    : failed
      ? {
          kind: 'failed',
          message: translate(
            'components.decision-cards.notTakenHere',
            'The agent did not take this answer. Try again.'
          )
        }
      : { kind: 'proposed' }
  return (
    <ChatDecisionSurface
      card={card}
      phase={phase}
      autoFocus={Boolean(shouldFocus)}
      replyRef={answerInputRef}
      onCollapse={onCollapse}
      onCancel={onCancel}
      onAnswer={(answer) => {
        if (answer.actionId === SKIP_ACTION_ID) {
          onCancel()
          return
        }
        const indices = options.flatMap((option, position) =>
          answer.selection.includes(option.id) ? [position] : []
        )
        const other = askTypedText(answer.reply ?? '', undefined)
        if (indices.length || other) {
          onAnswer([{ indices, other }])
        }
      }}
    />
  )
}
