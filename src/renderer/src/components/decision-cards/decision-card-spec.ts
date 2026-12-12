/** A decision an agent needs from the person, drawn from a fixed block vocabulary so the design system owns its look. */
export type DecisionCard = {
  /** Stable: posting the same id again updates the card in place. */
  id: string
  agentName: string
  /** Where the ask comes from, e.g. the workspace or Space name. */
  context?: string
  /** Situation plus what the agent did or recommends. */
  headline: string
  body: DecisionBlock[]
  primary: DecisionAction
  secondary?: DecisionAction
  /** Further explicit choices, e.g. an approval's "Always allow". */
  others?: DecisionAction[]
  /** Shows a reply field whose text goes back with the answer. */
  reply?: {
    placeholder: string
    /** A typed answer stands in for the choice (single-select questions), so typing clears it. */
    replacesSelection?: boolean
  }
  /** Trust decisions (run, approve) render in host-owned chrome plugin themes cannot restyle. */
  security?: boolean
}

export type DecisionAction = {
  id: string
  /** `{count}` and `{choice}` fill from the current selection. */
  label: string
  pendingLabel: string
  doneLabel: string
  /** Needs a selection before it can be pressed. */
  requiresSelection?: boolean
  /** Dismisses locally without answering the agent. */
  dismisses?: boolean
  /** Stays pressable while another action is sending, so a stuck answer can still be cancelled. */
  staysAvailable?: boolean
}

export type DecisionOption = {
  id: string
  label: string
  detail?: string
  /** Right-aligned fact such as a price, size or effort. */
  meta?: string
  recommended?: boolean
}

export type DecisionChecklistItem = DecisionOption & { checked?: boolean; value?: number }

export type DecisionFactIcon = 'clock' | 'people' | 'link' | 'file' | 'check' | 'branch'

export type DecisionCompareVariant = {
  id: string
  label: string
  caption?: string
  /** Live preview of a running build; rendered in a sandboxed frame. */
  previewUrl?: string
  /** Self-contained HTML when there is no server; rendered with scripts off. */
  html?: string
  recommended?: boolean
}

export type DecisionBlock =
  | { kind: 'text'; text: string }
  | { kind: 'options'; options: DecisionOption[] }
  | {
      kind: 'checklist'
      items: DecisionChecklistItem[]
      /** `{total}` fills with the sum of checked item values. */
      totalLabel?: string
    }
  | {
      kind: 'metric'
      value: string
      caption?: string
      bars: { label: string; value: number }[]
      highlightIndex: number
      note: string
    }
  | { kind: 'facts'; rows: { icon: DecisionFactIcon; label: string; status?: string }[] }
  | { kind: 'command'; command: string; detail?: string }
  | { kind: 'compare'; variants: DecisionCompareVariant[]; frameHeight?: number }

export type DecisionCardPhase =
  | { kind: 'proposed' }
  | { kind: 'working'; actionId: string }
  | { kind: 'done'; actionId: string; summary?: string }
  | { kind: 'failed'; message: string }

export type DecisionAnswer = { actionId: string; selection: string[]; reply?: string }

type SelectableBlock = Extract<DecisionBlock, { kind: 'options' | 'checklist' | 'compare' }>

function isSelectable(block: DecisionBlock): block is SelectableBlock {
  return block.kind === 'options' || block.kind === 'checklist' || block.kind === 'compare'
}

/** The one block whose choices the actions act on; a card has at most one. */
export function selectableBlock(card: DecisionCard): SelectableBlock | undefined {
  return card.body.find(isSelectable)
}

export function initialSelection(card: DecisionCard): string[] {
  const block = selectableBlock(card)
  if (!block) {
    return []
  }
  if (block.kind === 'checklist') {
    return block.items.filter((item) => item.checked).map((item) => item.id)
  }
  const choices = block.kind === 'options' ? block.options : block.variants
  const picked = choices.find((choice) => choice.recommended)
  return picked ? [picked.id] : []
}

export function choiceLabel(card: DecisionCard, id: string): string | undefined {
  const block = selectableBlock(card)
  if (!block) {
    return undefined
  }
  switch (block.kind) {
    case 'checklist':
      return block.items.find((item) => item.id === id)?.label
    case 'options':
      return block.options.find((option) => option.id === id)?.label
    case 'compare':
      return block.variants.find((variant) => variant.id === id)?.label
  }
}

export function fillActionLabel(card: DecisionCard, label: string, selection: string[]): string {
  const first = selection[0] ? choiceLabel(card, selection[0]) : undefined
  return label
    .replaceAll('{count}', String(selection.length))
    .replaceAll('{choice}', first ?? '')
    .trim()
}

export function checklistTotal(
  block: Extract<DecisionBlock, { kind: 'checklist' }>,
  selection: string[]
): string | undefined {
  if (!block.totalLabel) {
    return undefined
  }
  const sum = block.items
    .filter((item) => selection.includes(item.id))
    .reduce((total, item) => total + (item.value ?? 0), 0)
  return block.totalLabel.replaceAll('{total}', String(Math.round(sum * 10) / 10))
}
