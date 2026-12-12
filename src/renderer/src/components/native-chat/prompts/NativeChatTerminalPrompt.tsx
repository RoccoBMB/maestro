import type { ComponentProps } from 'react'
import { useAppStore } from '@/store'
import { conductorAppearanceEnabled } from '../../../../../shared/maestro-settings'
import { formatAgentTypeLabel } from '../../../../../shared/agent-status/presentation/agent-type-label'
import { nativeChatAskRequiresTerminal } from '../../../../../shared/native-chat/native-chat-agent-support'
import { NativeChatInteractiveCard } from './NativeChatInteractiveCard'
import { NativeChatPromptStrip } from './NativeChatPromptCollapse'
import type { useNativeChatTerminalPromptCard } from './use-native-chat-interactive-prompt-card'

export function NativeChatTerminalPrompt({
  prompt,
  agent,
  shouldFocus,
  ...props
}: Pick<
  ComponentProps<typeof NativeChatInteractiveCard>,
  'send' | 'onAnswerInTerminal' | 'shouldFocus' | 'answerInputRef'
> & { prompt: ReturnType<typeof useNativeChatTerminalPromptCard>; agent: string }) {
  const enabled = useAppStore((s) => conductorAppearanceEnabled(s.settings))
  const { card, collapsedCard, dismiss, collapse, expand } = prompt.presentation
  const mounted = card ?? collapsedCard
  if (!mounted) {
    return null
  }
  // Retain a partially answered card when the user folds it away.
  return (
    <>
      <div hidden={collapsedCard !== null} inert={collapsedCard !== null} className="contents">
        <NativeChatInteractiveCard
          {...props}
          key={prompt.actionKey}
          card={mounted}
          decisionAgent={enabled ? formatAgentTypeLabel(agent) : undefined}
          requiresTerminal={nativeChatAskRequiresTerminal(agent)}
          onDismiss={dismiss}
          onCollapse={collapse}
          shouldFocus={Boolean(card && shouldFocus)}
        />
      </div>
      {collapsedCard && <NativeChatPromptStrip card={collapsedCard} onExpand={expand} />}
    </>
  )
}
