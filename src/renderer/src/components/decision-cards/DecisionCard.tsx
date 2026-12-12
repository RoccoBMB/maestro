import { useState } from 'react'
import { ArrowUpRight, ChevronDown, Check, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SecuritySurface } from '@/components/ui/security-surface'
import { translate } from '@/i18n/i18n'
import { cn } from '@/lib/utils'
import { DecisionCardBlock } from './DecisionCardBlocks'
import {
  fillActionLabel,
  initialSelection,
  selectableBlock,
  type DecisionAction,
  type DecisionAnswer,
  type DecisionBlock,
  type DecisionCard as DecisionCardSpec,
  type DecisionCardPhase
} from './decision-card-spec'

/**
 * One decision: the agent's line, the choice on a tinted panel, and full-width pill actions.
 * The primary pill carries the consequence and morphs in place (working → done).
 */
export function DecisionCard({
  card,
  phase,
  onAnswer,
  onOpenThread,
  onCollapse,
  replyRef
}: {
  card: DecisionCardSpec
  phase: DecisionCardPhase
  onAnswer: (answer: DecisionAnswer) => void
  onOpenThread?: () => void
  onCollapse?: () => void
  /** Lets a host route typing and paste into the reply field. */
  replyRef?: React.Ref<HTMLInputElement>
}): React.JSX.Element {
  const [selection, setSelection] = useState(() => initialSelection(card))
  const [reply, setReply] = useState('')
  const busy = phase.kind === 'working'
  const done = phase.kind === 'done'
  const hasSelectable = selectableBlock(card) !== undefined

  const replaces = card.reply?.replacesSelection === true
  const select = (next: string[]): void => {
    setSelection(next)
    if (replaces && next.length > 0) {
      setReply('')
    }
  }
  const type = (value: string): void => {
    setReply(value)
    if (replaces && value.trim()) {
      setSelection([])
    }
  }
  const press = (action: DecisionAction): void => {
    // Raw text: the receiver applies the provider's own trimming rules.
    onAnswer({ actionId: action.id, selection, ...(reply.trim() ? { reply } : {}) })
  }
  const blocked = (action: DecisionAction): boolean =>
    busy ||
    (action.requiresSelection === true && hasSelectable && selection.length === 0 && !reply.trim())

  const chosen = done
    ? [card.primary, card.secondary, ...(card.others ?? [])].find(
        (candidate) => candidate?.id === phase.actionId
      )
    : undefined

  // Dismissed cards shrink to one quiet line; the prompt stays answerable in the chat.
  if (done && chosen?.dismisses === true) {
    return (
      <div
        data-slot="decision-card-receipt"
        className="flex items-center gap-2 px-1 text-xs text-muted-foreground animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none"
      >
        <X className="size-3.5" />
        <span className="min-w-0 flex-1 truncate">
          {chosen.doneLabel} · {card.headline}
        </span>
        {onOpenThread ? (
          <Button variant="ghost" size="xs" onClick={onOpenThread}>
            {translate('components.decision-cards.openChat', 'Open chat')}
          </Button>
        ) : null}
      </div>
    )
  }

  const actions = [
    ...(card.secondary ? [card.secondary] : []),
    ...(card.others ?? []),
    card.primary
  ]
  const pending = busy ? actions.find((action) => action.id === phase.actionId) : undefined
  const escape = pending
    ? actions.find((action) => action.staysAvailable === true && action !== pending)
    : undefined

  const article = (
    <article
      data-slot="decision-card"
      className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 text-card-foreground shadow-xs animate-in fade-in-0 slide-in-from-bottom-1 duration-300 ease-out motion-reduce:animate-none"
    >
      <header className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            aria-hidden
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              done ? 'bg-status-success' : 'bg-agent-question'
            )}
          />
          <span className="font-medium text-foreground">{card.agentName}</span>
          {card.context ? <span className="min-w-0 truncate">{card.context}</span> : null}
          {onCollapse && (
            <span className="ml-auto">
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={busy}
                aria-expanded
                aria-label={translate('components.native-chat.prompt.collapse', 'Collapse')}
                onClick={onCollapse}
              >
                <ChevronDown />
              </Button>
            </span>
          )}
          {onOpenThread ? (
            <span className="ml-auto">
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={translate('components.decision-cards.openChat', 'Open chat')}
                onClick={onOpenThread}
              >
                <ArrowUpRight />
              </Button>
            </span>
          ) : null}
        </div>
        <h3 className="text-[15px] leading-snug text-pretty">{card.headline}</h3>
      </header>

      <div
        className={cn(
          'flex flex-col gap-1.5 rounded-2xl bg-muted p-1.5',
          done && 'pointer-events-none'
        )}
      >
        {keyedBlocks(card.body).map(({ key, block }) => (
          <DecisionCardBlock
            key={key}
            block={block}
            selection={selection}
            onSelect={select}
            disabled={busy || done}
          />
        ))}

        {done ? (
          <Button variant="default" size="decision" tabIndex={-1} aria-live="polite">
            <Check className="animate-in zoom-in-50 duration-200 ease-out motion-reduce:animate-none" />
            {chosen?.doneLabel ?? translate('components.decision-cards.sent', 'Sent')}
          </Button>
        ) : pending ? (
          <div className={cn('grid gap-1.5', escape && 'grid-cols-2')}>
            {escape ? (
              <Button variant="surface" size="decision" onClick={() => press(escape)}>
                <span className="truncate">{escape.label}</span>
              </Button>
            ) : null}
            <Button variant="default" size="decision" disabled aria-live="polite">
              <Loader2 className="animate-spin motion-reduce:animate-none" />
              {pending.pendingLabel}
            </Button>
          </div>
        ) : (
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}
          >
            {actions.map((action) => (
              <Button
                key={action.id}
                variant={action === card.primary ? 'default' : 'surface'}
                size="decision"
                disabled={blocked(action)}
                onClick={() => press(action)}
              >
                <span className="truncate">
                  {action === card.primary && reply.trim() && !selection.length
                    ? translate('components.native-chat.question.send', 'Submit')
                    : fillActionLabel(card, action.label, selection)}
                </span>
              </Button>
            ))}
          </div>
        )}
      </div>

      {done && phase.summary ? (
        <p className="px-1 text-xs text-muted-foreground">{phase.summary}</p>
      ) : null}

      {!done && card.reply ? (
        <Input
          ref={replyRef}
          data-native-chat-answer-field={replyRef ? true : undefined}
          density="pill"
          onPaste={(event) => {
            const text = event.clipboardData.getData('text/plain')
            if (/[\r\n]/.test(text)) {
              // Single-line inputs otherwise strip breaks and join adjacent words.
              event.preventDefault()
              const field = event.currentTarget
              const start = field.selectionStart ?? 0
              const line = text.replace(/\r\n?|\n/g, ' ')
              field.setRangeText(line, start, field.selectionEnd ?? start)
              field.setSelectionRange(start + line.length, start + line.length)
              type(field.value)
            }
          }}
          value={reply}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              reply.trim() &&
              !blocked(card.primary)
            ) {
              press(card.primary)
            }
          }}
          placeholder={card.reply.placeholder}
          disabled={busy}
        />
      ) : null}

      {phase.kind === 'failed' ? (
        <p role="alert" className="px-1 text-xs text-destructive">
          {phase.message}
        </p>
      ) : null}
    </article>
  )
  return card.security ? <SecuritySurface>{article}</SecuritySurface> : article
}

/** Card bodies never reorder, so kind plus occurrence is a stable key. */
function keyedBlocks(body: readonly DecisionBlock[]): { key: string; block: DecisionBlock }[] {
  const seen = new Map<string, number>()
  return body.map((block) => {
    const occurrence = seen.get(block.kind) ?? 0
    seen.set(block.kind, occurrence + 1)
    return { key: `${block.kind}:${occurrence}`, block }
  })
}
