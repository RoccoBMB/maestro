// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StructuredPromptItem } from '../../../../shared/agent-session/view/structured-agent-session-message-projection'
import { ChatDecisionCard, chatDecisionCard } from './ChatDecisionCard'

const pending: StructuredPromptItem['body']['resolution'] = {
  state: 'pending',
  selectedOptionId: null,
  resolvedBy: null,
  resolvedAt: null
}
const sqliteQuestion = {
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

function promptWith(body: StructuredPromptItem['body']): StructuredPromptItem {
  return { itemId: 'ask', revision: 1, sequence: 1, observedAt: 1, body }
}

const prompt = promptWith({
  kind: 'question',
  question: 'Which database?',
  options: [],
  questions: [sqliteQuestion],
  resolution: pending
})

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
  container = document.createElement('div')
  // Chat shortcuts only act inside a chat pane.
  container.dataset.nativeChatRoot = 'true'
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
  autoFocus?: boolean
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
        autoFocus={props.autoFocus ?? false}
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

  it('keeps Skip pressable while an answer is sending, and cancels once', async () => {
    const onCancel = vi.fn()
    render({ onRespond: () => new Promise(() => {}), onCancel })
    await act(async () => button('Use SQLite').click())
    render({ onRespond: () => new Promise(() => {}), onCancel, holding: true })
    await act(async () => button('Skip').click())
    expect(onCancel).toHaveBeenCalledOnce()
    expect(container.textContent).toContain('Skipping')
  })

  it('cancels on Escape outside the reply field', async () => {
    const onCancel = vi.fn()
    render({ onRespond: async () => ({}), onCancel })
    const card = container.querySelector<HTMLElement>('[data-slot="chat-decision-card"]')!
    await act(async () =>
      card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    )
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('focuses the card, not an action, so an early Enter answers nothing', () => {
    const onRespond = vi.fn(async () => ({}))
    render({ onRespond, autoFocus: true })
    expect(document.activeElement?.getAttribute('data-slot')).toBe('chat-decision-card')
  })

  it('picks a row with its number key', async () => {
    const onRespond = vi.fn(async () => ({}))
    render({ onRespond, autoFocus: true })
    await act(async () =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: '2', bubbles: true })
      )
    )
    await act(async () => button('Use Postgres').click())
    expect(onRespond).toHaveBeenCalledWith({
      kind: 'answers',
      answers: [{ questionId: 'q1', optionIds: ['postgres'] }]
    })
  })

  it('leaves approvals to the chat approval card', () => {
    const approval = promptWith({
      kind: 'approval',
      title: 'Run rm -rf build',
      detail: null,
      options: [{ id: 'allow', label: 'Allow' }],
      resolution: pending
    })
    expect(chatDecisionCard(approval, 'Claude')).toBeNull()
  })

  it('keeps multi-question prompts on the step-by-step chat card', () => {
    const grouped = promptWith({
      kind: 'question',
      question: '2 questions',
      options: [],
      questions: [
        sqliteQuestion,
        { id: 'q2', question: 'Where?', multiSelect: false, options: [] }
      ],
      resolution: pending
    })
    expect(chatDecisionCard(grouped, 'Claude')).toBeNull()
  })
})
