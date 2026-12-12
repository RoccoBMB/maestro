import type { AgentJournalQuestion } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import {
  agentSessionPromptQuestions,
  type AgentSessionPromptResponse
} from '../../../../shared/agent-session/agent-session-question-answer'
import type { StructuredPromptItem } from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { structuredQuestionAnswers } from '../../../../shared/structured-agent-question-card'
import { translate } from '@/i18n/i18n'
import type { DecisionAction, DecisionAnswer, DecisionCard } from './decision-card-spec'

// Claude marks its own pick this way in AskUserQuestion option labels.
const RECOMMENDED_SUFFIX = /\s*\(recommended\)\s*$/i

/** In the chat, the second action cancels the prompt as the chat card's Skip does. */
export const SKIP_ACTION_ID = 'skip'

function skip(): DecisionAction {
  return {
    id: SKIP_ACTION_ID,
    label: translate('components.decision-cards.skip', 'Skip'),
    pendingLabel: translate('components.decision-cards.skipping', 'Skipping'),
    doneLabel: translate('components.decision-cards.skipped', 'Skipped'),
    staysAvailable: true
  }
}

function notNow(): DecisionAction {
  return {
    id: 'not-now',
    label: translate('components.decision-cards.notNow', 'Not now'),
    pendingLabel: translate('components.decision-cards.hiding', 'Hiding'),
    doneLabel: translate('components.decision-cards.hidden', 'Hidden here'),
    dismisses: true
  }
}

/** A live agent prompt as a decision card, or null when it needs the full chat card (several questions). */
export function decisionCardFromPrompt(
  item: StructuredPromptItem,
  source: { agentName: string; context?: string; surface?: 'board' | 'chat' }
): DecisionCard | null {
  const { body } = item
  const base = { id: item.itemId, agentName: source.agentName, context: source.context }
  if (body.kind === 'approval') {
    // The chat's approval card owns newer subjects, plans and blocked paths; it keeps them.
    if (body.options.length === 0 || source.surface === 'chat') {
      return null
    }
    // Provider order, first option primary, as the chat's approval card does: ids and labels vary by provider.
    const [first, ...rest] = body.options.map((option): DecisionAction => ({
      id: option.id,
      label: option.label,
      pendingLabel: translate('components.decision-cards.sending', 'Sending'),
      doneLabel: option.label
    }))
    return {
      ...base,
      security: true,
      headline: body.displayName ?? body.title,
      body: [
        {
          kind: 'command',
          command: body.detail ?? body.title,
          ...(body.description || body.decisionReason
            ? { detail: body.description ?? body.decisionReason }
            : {})
        }
      ],
      primary: first!,
      ...(rest.length > 0 ? { others: rest } : {})
    }
  }
  const questions = agentSessionPromptQuestions(body)
  if (questions.length !== 1) {
    return null
  }
  return questionDecisionCard(questions[0]!, base, source.surface === 'chat')
}

export function questionDecisionCard(
  question: AgentJournalQuestion,
  base: Pick<DecisionCard, 'id' | 'agentName' | 'context'>,
  inChat: boolean
): DecisionCard {
  const choices = question.options.map((option) => ({
    id: option.id,
    label: option.label.replace(RECOMMENDED_SUFFIX, ''),
    ...(option.description ? { detail: option.description } : {}),
    ...(RECOMMENDED_SUFFIX.test(option.label) ? { recommended: true } : {})
  }))
  return {
    ...base,
    ...(question.header
      ? { context: [base.context, question.header].filter(Boolean).join(' · ') }
      : {}),
    headline: question.question,
    body: question.multiSelect
      ? [
          {
            kind: 'checklist',
            items: choices.map((choice) => ({ ...choice, checked: choice.recommended }))
          }
        ]
      : [{ kind: 'options', options: choices }],
    primary: {
      id: 'answer',
      label: question.multiSelect
        ? translate('components.decision-cards.sendCount', 'Send {count}')
        : translate('components.decision-cards.useChoice', 'Use {choice}'),
      pendingLabel: translate('components.decision-cards.sending', 'Sending'),
      doneLabel: translate('components.decision-cards.answered', 'Answered'),
      requiresSelection: true
    },
    secondary: inChat ? skip() : notNow(),
    ...(question.freeTextQuestionId
      ? {
          reply: {
            placeholder:
              question.freeTextInput?.placeholder ??
              translate('components.decision-cards.replyPlaceholder', 'Or write your own answer…'),
            // A single-select answer is one option or typed text, never both.
            replacesSelection: !question.multiSelect
          }
        }
      : {})
  }
}

export function promptResponseFromAnswer(
  item: StructuredPromptItem,
  answer: DecisionAnswer
): AgentSessionPromptResponse | null {
  if (item.body.kind === 'approval') {
    return { kind: 'option', optionId: answer.actionId }
  }
  const question = agentSessionPromptQuestions(item.body)[0]
  if (!question) {
    return null
  }
  const indices = answer.selection
    .map((id) => question.options.findIndex((option) => option.id === id))
    .filter((index) => index >= 0)
  // Same answer builder as the chat card, so typed text follows the provider's free-text rules.
  const answers = structuredQuestionAnswers(
    [question],
    [
      {
        indices,
        ...(answer.reply !== undefined && question.freeTextQuestionId
          ? { other: answer.reply }
          : {})
      }
    ]
  )
  return answers ? { kind: 'answers', answers } : null
}
