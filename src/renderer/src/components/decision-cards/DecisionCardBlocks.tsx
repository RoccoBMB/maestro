import { CheckCircle2, Clock, FileText, GitBranch, Link2, Users } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { translate } from '@/i18n/i18n'
import { cn } from '@/lib/utils'
import { checklistTotal, type DecisionBlock, type DecisionFactIcon } from './decision-card-spec'

type BlockProps<K extends DecisionBlock['kind']> = {
  block: Extract<DecisionBlock, { kind: K }>
  selection: string[]
  onSelect: (selection: string[]) => void
  disabled: boolean
}

const FACT_ICONS: Record<DecisionFactIcon, typeof Clock> = {
  clock: Clock,
  people: Users,
  link: Link2,
  file: FileText,
  check: CheckCircle2,
  branch: GitBranch
}

function RecommendedBadge(): React.JSX.Element {
  return (
    <span className="rounded-full bg-accent px-1.5 py-px text-3xs font-medium text-muted-foreground">
      {translate('components.decision-cards.recommended', 'Recommended')}
    </span>
  )
}

function OptionsBlock({ block, selection, onSelect, disabled }: BlockProps<'options'>) {
  return (
    <RadioGroup
      value={selection[0] ?? ''}
      onValueChange={(value) => onSelect([value])}
      disabled={disabled}
      layout="stack"
    >
      {block.options.map((option) => (
        <RadioGroupItem key={option.id} value={option.id} variant="row">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-pretty">
              {option.label}
              {option.recommended ? (
                <span className="ml-2 inline-block align-middle">
                  <RecommendedBadge />
                </span>
              ) : null}
            </span>
            {option.detail ? (
              <span className="mt-0.5 block text-xs text-muted-foreground">{option.detail}</span>
            ) : null}
          </span>
          {option.meta ? (
            <span className="shrink-0 text-sm tabular-nums text-foreground">{option.meta}</span>
          ) : null}
          <span
            aria-hidden
            className="grid size-4 shrink-0 place-items-center rounded-full border border-input group-data-[state=checked]:border-primary"
          >
            <span
              className={cn(
                'size-2 rounded-full bg-primary transition-transform duration-150 ease-out motion-reduce:transition-none',
                selection[0] === option.id ? 'scale-100' : 'scale-0'
              )}
            />
          </span>
        </RadioGroupItem>
      ))}
    </RadioGroup>
  )
}

function ChecklistBlock({ block, selection, onSelect, disabled }: BlockProps<'checklist'>) {
  const total = checklistTotal(block, selection)
  return (
    <div className="flex flex-col gap-0.5">
      {block.items.map((item) => {
        const checked = selection.includes(item.id)
        return (
          <label
            key={item.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-[background-color,box-shadow] duration-150 ease-out hover:bg-card/60 motion-reduce:transition-none',
              checked && 'bg-card shadow-xs hover:bg-card',
              disabled && 'pointer-events-none'
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-pretty">
                {item.label}
                {item.recommended ? (
                  <span className="ml-2 inline-block align-middle">
                    <RecommendedBadge />
                  </span>
                ) : null}
              </span>
              {item.detail ? (
                <span className="block text-xs text-muted-foreground">{item.detail}</span>
              ) : null}
            </span>
            {item.meta ? <span className="text-sm tabular-nums">{item.meta}</span> : null}
            <Checkbox
              checked={checked}
              disabled={disabled}
              onCheckedChange={(next) =>
                onSelect(
                  next === true ? [...selection, item.id] : selection.filter((id) => id !== item.id)
                )
              }
            />
          </label>
        )
      })}
      {total ? (
        <p className="px-3 pt-1.5 pb-0.5 text-xs font-medium tabular-nums">{total}</p>
      ) : null}
    </div>
  )
}

function MetricBlock({ block }: { block: Extract<DecisionBlock, { kind: 'metric' }> }) {
  const max = Math.max(...block.bars.map((bar) => bar.value), 1)
  return (
    <div className="flex flex-col gap-3 px-3 pt-2 pb-1">
      <div>
        <p className="text-3xl font-semibold tabular-nums tracking-tight">{block.value}</p>
        {block.caption ? <p className="text-xs text-muted-foreground">{block.caption}</p> : null}
      </div>
      <div className="flex items-end gap-4">
        <div className="flex h-16 items-end gap-1.5" role="img" aria-label={block.note}>
          {block.bars.map((bar, index) => (
            <div key={bar.label} className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'w-3.5 rounded-sm',
                  index === block.highlightIndex ? 'bg-status-warning' : 'bg-muted'
                )}
                style={{ height: `${Math.max(8, (bar.value / max) * 56)}px` }}
              />
              <span
                className={cn(
                  'text-3xs uppercase text-muted-foreground',
                  index === block.highlightIndex && 'text-status-warning-text'
                )}
              >
                {bar.label}
              </span>
            </div>
          ))}
        </div>
        <p className="mb-4 max-w-56 text-xs text-status-warning-text">{block.note}</p>
      </div>
    </div>
  )
}

function FactsBlock({ block }: { block: Extract<DecisionBlock, { kind: 'facts' }> }) {
  return (
    <div className="flex flex-col">
      {block.rows.map((row) => {
        const Icon = FACT_ICONS[row.icon]
        return (
          <div key={row.label} className="flex items-center gap-3 px-3 py-2 text-sm">
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{row.label}</span>
            {row.status ? (
              <span className="shrink-0 text-xs text-muted-foreground">{row.status}</span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function CommandBlock({ block }: { block: Extract<DecisionBlock, { kind: 'command' }> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <pre className="scrollbar-sleek overflow-x-auto rounded-xl bg-card px-3 py-2.5 font-mono text-xs leading-relaxed shadow-xs">
        {block.command}
      </pre>
      {block.detail ? <p className="px-3 text-xs text-muted-foreground">{block.detail}</p> : null}
    </div>
  )
}

function CompareBlock({ block, selection, onSelect, disabled }: BlockProps<'compare'>) {
  const height = block.frameHeight ?? 180
  return (
    <RadioGroup
      value={selection[0] ?? ''}
      onValueChange={(value) => onSelect([value])}
      disabled={disabled}
      style={{
        gridTemplateColumns: `repeat(${Math.min(block.variants.length, 3)}, minmax(0, 1fr))`
      }}
    >
      {block.variants.map((variant) => (
        <RadioGroupItem key={variant.id} value={variant.id} variant="media">
          <div className="relative w-full overflow-hidden bg-background" style={{ height }}>
            {/* Live previews: the frame scales a desktop-width page down to the tile. */}
            <iframe
              title={variant.label}
              src={safePreviewUrl(variant.previewUrl)}
              srcDoc={safePreviewUrl(variant.previewUrl) ? undefined : variant.html}
              sandbox={safePreviewUrl(variant.previewUrl) ? 'allow-scripts allow-same-origin' : ''}
              loading="lazy"
              tabIndex={-1}
              className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
              style={{ width: '400%', height: `${height * 4}px`, transform: 'scale(0.25)' }}
            />
          </div>
          <div className="flex items-center gap-2 border-t border-border px-2.5 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">{variant.label}</span>
              {variant.caption ? (
                <span className="block truncate text-3xs text-muted-foreground">
                  {variant.caption}
                </span>
              ) : null}
            </span>
            {variant.recommended ? <RecommendedBadge /> : null}
          </div>
        </RadioGroupItem>
      ))}
    </RadioGroup>
  )
}

export function DecisionCardBlock(props: {
  block: DecisionBlock
  selection: string[]
  onSelect: (selection: string[]) => void
  disabled: boolean
}): React.JSX.Element {
  const { block } = props
  switch (block.kind) {
    case 'text':
      return <p className="px-3 py-1 text-sm text-muted-foreground">{block.text}</p>
    case 'options':
      return <OptionsBlock {...props} block={block} />
    case 'checklist':
      return <ChecklistBlock {...props} block={block} />
    case 'metric':
      return <MetricBlock block={block} />
    case 'facts':
      return <FactsBlock block={block} />
    case 'command':
      return <CommandBlock block={block} />
    case 'compare':
      return <CompareBlock {...props} block={block} />
  }
}

/**
 * Live previews run with scripts and their own origin, so only cross-origin http(s) pages qualify:
 * a same-origin page with both flags could lift its own sandbox and reach the app.
 */
function safePreviewUrl(previewUrl: string | undefined): string | undefined {
  if (!previewUrl) {
    return undefined
  }
  try {
    const url = new URL(previewUrl)
    const web = url.protocol === 'http:' || url.protocol === 'https:'
    return web && url.origin !== window.location.origin ? url.href : undefined
  } catch {
    return undefined
  }
}
