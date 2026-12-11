import { useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SecuritySurface } from '@/components/ui/security-surface'
import { Textarea } from '@/components/ui/textarea'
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

export function DecisionCard({
  card,
  phase,
  onAnswer,
  onOpenThread
}: {
  card: DecisionCardSpec
  phase: DecisionCardPhase
  onAnswer: (answer: DecisionAnswer) => void
  onOpenThread?: () => void
}): React.JSX.Element {
  const [selection, setSelection] = useState(() => initialSelection(card))
  const [reply, setReply] = useState('')
  const busy = phase.kind === 'working'
  const hasSelectable = selectableBlock(card) !== undefined

  if (phase.kind === 'done') {
    return <DecisionReceipt card={card} phase={phase} onOpenThread={onOpenThread} />
  }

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

  const actionButton = (
    action: DecisionAction,
    variant: 'default' | 'secondary' | 'ghost'
  ): React.JSX.Element => {
    const pending = phase.kind === 'working' && phase.actionId === action.id
    return (
      <Button
        key={action.id}
        variant={variant}
        disabled={blocked(action)}
        onClick={() => press(action)}
      >
        {pending ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" /> : null}
        {pending ? action.pendingLabel : fillActionLabel(card, action.label, selection)}
      </Button>
    )
  }

  const article = (
    <article
      data-slot="decision-card"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs animate-in fade-in-0 slide-in-from-bottom-1 duration-300 ease-out motion-reduce:animate-none"
    >
      <header className="flex flex-col gap-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-agent-question" aria-hidden />
          <span className="font-medium text-foreground">{card.agentName}</span>
          {card.context ? <span className="truncate">· {card.context}</span> : null}
        </p>
        <h3 className="text-sm leading-snug font-medium text-pretty">{card.headline}</h3>
      </header>

      {card.body.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-lg bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] p-2">
          {keyedBlocks(card.body).map(({ key, block }) => (
            <DecisionCardBlock
              key={key}
              block={block}
              selection={selection}
              onSelect={select}
              disabled={busy}
            />
          ))}
        </div>
      ) : null}

      {card.reply ? (
        <Textarea
          value={reply}
          onChange={(event) => type(event.target.value)}
          placeholder={card.reply.placeholder}
          disabled={busy}
          rows={1}
          className="min-h-9 resize-none"
        />
      ) : null}

      {phase.kind === 'failed' ? (
        <p role="alert" className="text-xs text-destructive">
          {phase.message}
        </p>
      ) : null}

      <footer className="flex flex-wrap items-center gap-2">
        {onOpenThread ? (
          <Button variant="ghost" size="sm" onClick={onOpenThread}>
            {translate('components.decision-cards.openChat', 'Open chat')}
          </Button>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {card.secondary
            ? actionButton(card.secondary, card.secondary.dismisses ? 'ghost' : 'secondary')
            : null}
          {card.others?.map((action) => actionButton(action, 'secondary'))}
          {actionButton(card.primary, 'default')}
        </div>
      </footer>
    </article>
  )
  return card.security ? <SecuritySurface>{article}</SecuritySurface> : article
}

function DecisionReceipt({
  card,
  phase,
  onOpenThread
}: {
  card: DecisionCardSpec
  phase: Extract<DecisionCardPhase, { kind: 'done' }>
  onOpenThread?: () => void
}): React.JSX.Element {
  const action = [card.primary, card.secondary, ...(card.others ?? [])].find(
    (candidate) => candidate?.id === phase.actionId
  )
  const dismissed = action?.dismisses === true
  return (
    <article
      data-slot="decision-card-receipt"
      className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 animate-in fade-in-0 zoom-in-[0.98] duration-200 ease-out motion-reduce:animate-none"
    >
      <span
        className={cn(
          'grid size-6 shrink-0 place-items-center rounded-full',
          dismissed
            ? 'bg-muted text-muted-foreground'
            : 'bg-status-success-background text-status-success'
        )}
      >
        {dismissed ? <X className="size-3.5" /> : <Check className="size-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {action?.doneLabel ?? translate('components.decision-cards.sent', 'Sent')}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {phase.summary ?? `${card.agentName} · ${card.headline}`}
        </span>
      </span>
      {onOpenThread ? (
        <Button variant="ghost" size="sm" onClick={onOpenThread}>
          {translate('components.decision-cards.openChat', 'Open chat')}
        </Button>
      ) : null}
    </article>
  )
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
