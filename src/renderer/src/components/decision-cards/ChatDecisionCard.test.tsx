// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StructuredPromptItem } from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { ChatDecisionCard, chatDecisionCard } from './ChatDecisionCard'

const prompt: StructuredPromptItem = {
  itemId: 'ask',
  revision: 1,
  sequence: 1,
  observedAt: 1,
  body: {
    kind: 'question',
    question: 'Which database?',
    options: [],
    questions: [
      {
        id: 'q1',
        header: 'Storage',
        question: 'Which database?',
        multiSelect: false,
        options: [
          { id: 'sqlite', label: 'SQLite (Recommended)' },
          { id: 'postgres', label: 'Postgres' }
        ],
        freeTextQuestionId: 'q1'
      }
    ],
    resolution: { state: 'pending', selectedOptionId: null, resolvedBy: null, resolvedAt: null }
  }
} as StructuredPromptItem

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

function render(props: {
  onRespond: (response: unknown) => Promise<unknown>
  onCancel?: () => void
  holding?: boolean
}): void {
  const card = chatDecisionCard(prompt, 'Claude')
  if (!card) {
    throw new Error('expected a decision card')
  }
  act(() =>
    root.render(
      <ChatDecisionCard
        prompt={prompt}
        card={card}
        holding={props.holding ?? false}
        onRespond={props.onRespond}
        onCancel={props.onCancel ?? (() => {})}
        autoFocus={false}
      />
    )
  )
}

const button = (label: string): HTMLButtonElement => {
  const found = [...container.querySelectorAll('button')].find(
    (candidate) => candidate.textContent?.trim() === label
  )
  if (!found) {
    throw new Error(`no button ${label}`)
  }
  return found
}

describe('ChatDecisionCard', () => {
  it('sends the recommended pick through the chat response path', async () => {
    const onRespond = vi.fn(async () => ({}))
    render({ onRespond })
    await act(async () => button('Use SQLite').click())
    expect(onRespond).toHaveBeenCalledWith({
      kind: 'answers',
      answers: [{ questionId: 'q1', optionIds: ['sqlite'] }]
    })
  })

  it('cancels the prompt on Skip without answering', async () => {
    const onRespond = vi.fn(async () => ({}))
    const onCancel = vi.fn()
    render({ onRespond, onCancel })
    await act(async () => button('Skip').click())
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onRespond).not.toHaveBeenCalled()
  })

  it('says so when the agent does not take the answer', async () => {
    render({ onRespond: async () => null })
    await act(async () => button('Use SQLite').click())
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'did not take this answer'
    )
  })

  it('keeps multi-question prompts on the step-by-step chat card', () => {
    const grouped = {
      ...prompt,
      body: {
        ...prompt.body,
        questions: [
          ...(prompt.body.kind === 'question' ? (prompt.body.questions ?? []) : []),
          { id: 'q2', question: 'Where?', multiSelect: false, options: [] }
        ]
      }
    } as StructuredPromptItem
    expect(chatDecisionCard(grouped, 'Claude')).toBeNull()
  })
})
