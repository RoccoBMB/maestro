// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NativeChatInteractiveCard } from '../native-chat/prompts/NativeChatInteractiveCard'
import type { NativeChatInteractiveSend } from '../native-chat/use-native-chat-interactive-send'
import type { AskPrompt } from '../../../../shared/native-chat/input/native-chat-ask-types'

afterEach(cleanup)

const question = {
  question: 'Which color?',
  multiSelect: false,
  options: [{ label: 'Blue (Recommended)' }, { label: 'Blue' }]
}

function show(prompt: AskPrompt = { questions: [question] }, enabled = true) {
  const sendAnswer = vi
    .fn<NativeChatInteractiveSend['sendAnswer']>()
    .mockReturnValue({ settleAfterMs: 10 })
  const cancelAsk = vi.fn<NativeChatInteractiveSend['cancelAsk']>().mockResolvedValue(true)
  const onDismiss = vi.fn()
  const { container } = render(
    <TooltipProvider>
      <div data-native-chat-root="true">
        <NativeChatInteractiveCard
          decisionAgent={enabled ? 'Claude' : undefined}
          card={{ kind: 'question', prompt }}
          shouldFocus
          onDismiss={onDismiss}
          send={{
            sendAnswer,
            cancelAsk,
            sendRaw: vi.fn(),
            sendRawVerified: vi.fn(),
            cancelPending: vi.fn(),
            cancel: vi.fn()
          }}
        />
      </div>
    </TooltipProvider>
  )
  const card = container.querySelector('[data-slot="chat-decision-card"]')
  return { sendAnswer, cancelAsk, onDismiss, card }
}

function key(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key })
}

describe('terminal question decision card', () => {
  it('navigates from the card to the first row and keeps duplicate labels distinct across retries', () => {
    const { sendAnswer, onDismiss, card } = show()
    const rows = screen.getAllByRole('radio')
    expect(card).toHaveFocus()
    expect(rows[0]).toHaveAttribute('aria-checked', 'true')
    key('ArrowDown')
    expect(rows[0]).toHaveFocus()
    key('2')
    expect(rows[1]).toHaveAttribute('aria-checked', 'true')
    const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Use Blue' }))
    submit()
    expect(sendAnswer.mock.calls[0]?.[1]).toEqual([{ indices: [1], other: '' }])
    act(() => sendAnswer.mock.calls[0]?.[2]?.(false))
    expect(screen.getByRole('alert')).toBeVisible()
    expect(onDismiss).not.toHaveBeenCalled()
    submit()
    act(() => sendAnswer.mock.calls[1]?.[2]?.(true))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('pastes lines into the current selection and sends only the typed answer', () => {
    const { sendAnswer } = show()
    const field = screen.getByRole('textbox')
    if (!(field instanceof HTMLInputElement)) {
      throw new Error('Expected answer input')
    }
    fireEvent.change(field, { target: { value: 'A X D' } })
    field.setSelectionRange(2, 3)
    fireEvent.paste(field, { clipboardData: { getData: () => 'B\r\nC' } })
    expect(field).toHaveValue('A B C D')
    expect(field.selectionStart).toBe(5)
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(sendAnswer.mock.calls[0]?.[1]).toEqual([{ indices: [], other: 'A B C D' }])
  })

  it('keeps multiple choices in terminal order and includes typed text', () => {
    const { sendAnswer } = show({ questions: [{ ...question, multiSelect: true }] })
    key('2')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Also red' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send 2' }))
    expect(sendAnswer.mock.calls[0]?.[1]).toEqual([{ indices: [0, 1], other: 'Also red' }])
  })

  it.each(['Escape', 'Skip'])('cancels via %s without sending an answer', async (action) => {
    const { sendAnswer, cancelAsk, onDismiss } = show()
    if (action === 'Escape') {
      key(action)
    } else {
      fireEvent.click(screen.getByRole('button', { name: action }))
    }
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1))
    expect(cancelAsk).toHaveBeenCalledTimes(1)
    expect(sendAnswer).not.toHaveBeenCalled()
  })

  it('preserves the original UI when disabled or a prompt needs the stepper or preview selector', () => {
    expect(show(undefined, false).card).toBeNull()
    cleanup()
    expect(show({ questions: [question, question] }).card).toBeNull()
    cleanup()
    expect(show({ questions: [{ ...question, hasPreviews: true }] }).card).toBeNull()
  })
})
