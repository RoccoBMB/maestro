import { useState } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { DecisionCard } from './DecisionCard'
import type { DecisionCard as DecisionCardSpec, DecisionCardPhase } from './decision-card-spec'

const send = { id: 'send', label: 'Use {choice}', pendingLabel: 'Sending', doneLabel: 'Answered' }
const notNow = {
  id: 'dismiss',
  label: 'Not now',
  pendingLabel: 'Dismissing',
  doneLabel: 'Dismissed',
  dismisses: true
}

const approach: DecisionCardSpec = {
  id: 'auth-fix',
  agentName: 'Claude',
  context: 'maestro · fix/session-expiry',
  headline: 'Three ways to fix the expired-session redirect work. I picked the smallest change.',
  body: [
    {
      kind: 'options',
      options: [
        {
          id: 'mw',
          label: 'Refresh the token in middleware',
          detail: '2 files · keeps the current login page',
          meta: '~40 lines',
          recommended: true
        },
        {
          id: 'client',
          label: 'Retry on 401 in the API client',
          detail: '5 files · every caller gets the retry',
          meta: '~120 lines'
        },
        {
          id: 'rewrite',
          label: 'Move sessions to Supabase auth',
          detail: '14 files · removes our cookie code',
          meta: '~600 lines'
        }
      ]
    }
  ],
  primary: { ...send, label: 'Go with middleware', requiresSelection: true },
  secondary: notNow,
  reply: { placeholder: 'Reply to Claude…' }
}

const worktrees: DecisionCardSpec = {
  id: 'stale-worktrees',
  agentName: 'Codex',
  context: 'Maestro',
  headline: "Six worktrees haven't changed in 3 weeks. Four have merged PRs, so I checked those.",
  body: [
    {
      kind: 'checklist',
      items: [
        {
          id: 'a',
          label: 'feat/m1-cli',
          detail: 'PR #12 merged',
          meta: '1.1 GB',
          value: 1.1,
          checked: true
        },
        {
          id: 'b',
          label: 'fix/m1-docker',
          detail: 'PR #19 merged',
          meta: '0.8 GB',
          value: 0.8,
          checked: true
        },
        {
          id: 'c',
          label: 'fix3/m1-c',
          detail: 'PR #23 merged',
          meta: '0.7 GB',
          value: 0.7,
          checked: true
        },
        {
          id: 'd',
          label: 'fix4/m1',
          detail: 'PR #24 merged',
          meta: '0.6 GB',
          value: 0.6,
          checked: true
        },
        { id: 'e', label: 'feat/m2-ssh', detail: 'Open PR #31', meta: '0.9 GB', value: 0.9 },
        { id: 'f', label: 'feat/onboarding', detail: 'Edited today', meta: '1.4 GB', value: 1.4 }
      ],
      totalLabel: '{total} GB freed'
    }
  ],
  primary: {
    id: 'delete',
    label: 'Delete {count}',
    pendingLabel: 'Deleting',
    doneLabel: 'Deleted worktrees',
    requiresSelection: true
  },
  secondary: {
    id: 'keep',
    label: 'Keep all',
    pendingLabel: 'Keeping',
    doneLabel: 'Kept all',
    dismisses: true
  }
}

const bundle: DecisionCardSpec = {
  id: 'bundle-size',
  agentName: 'Claude',
  context: 'Orca · release check',
  headline: 'The renderer bundle is bigger than usual this build.',
  body: [
    {
      kind: 'metric',
      value: '2.84 MB',
      caption: 'renderer/index.js, gzipped',
      bars: [
        { label: 'Jul', value: 2.31 },
        { label: 'Aug', value: 2.33 },
        { label: 'Sep', value: 2.36 },
        { label: 'Oct', value: 2.34 },
        { label: 'Nov', value: 2.38 },
        { label: 'Dec', value: 2.84 }
      ],
      highlightIndex: 5,
      note: '+460 KB vs usual. A full lodash import landed in DiffViewer.tsx.'
    }
  ],
  primary: {
    id: 'fix',
    label: 'Fix the import',
    pendingLabel: 'Fixing',
    doneLabel: 'Fixing the import'
  },
  secondary: {
    id: 'ship',
    label: 'Ship as is',
    pendingLabel: 'Shipping',
    doneLabel: 'Shipped as is'
  }
}

const prReady: DecisionCardSpec = {
  id: 'pr-42',
  agentName: 'Claude',
  context: 'Maestro · PR #42',
  headline: 'Onboarding wizard is ready to merge. Everything is green.',
  body: [
    {
      kind: 'facts',
      rows: [
        { icon: 'check', label: 'Checks', status: '14 of 14 passed' },
        { icon: 'people', label: 'Codex review', status: '2 findings fixed' },
        { icon: 'link', label: 'Preview build', status: 'Link ready' },
        { icon: 'file', label: 'CHANGELOG.md', status: 'Updated' }
      ]
    }
  ],
  primary: { id: 'merge', label: 'Merge #42', pendingLabel: 'Merging', doneLabel: 'Merged #42' },
  secondary: {
    id: 'later',
    label: 'Later',
    pendingLabel: 'Snoozing',
    doneLabel: 'Snoozed',
    dismisses: true
  }
}

const approval: DecisionCardSpec = {
  id: 'publish',
  agentName: 'Claude',
  context: 'Orca · release',
  headline: 'Claude wants to run a command.',
  body: [
    {
      kind: 'command',
      command: 'rm -rf dist && pnpm build && npm publish --tag next',
      detail: 'Publishes to npm under the next tag.'
    }
  ],
  primary: { id: 'allow', label: 'Allow', pendingLabel: 'Allowing', doneLabel: 'Allowed' },
  others: [
    { id: 'always', label: 'Always allow', pendingLabel: 'Allowing', doneLabel: 'Always allowed' }
  ],
  secondary: { id: 'deny', label: 'Decline', pendingLabel: 'Declining', doneLabel: 'Declined' }
}

const heroHtml = (bg: string, fg: string, layout: string): string =>
  `<html><body style="margin:0;font-family:Geist,system-ui;background:${bg};color:${fg};height:720px;display:flex;${layout};padding:96px;box-sizing:border-box;gap:48px"><div style="flex:1"><div style="font-size:88px;font-weight:700;line-height:1">Ship agents,<br/>not chats.</div><div style="margin-top:32px;font-size:28px;opacity:.7">Decisions first. Threads when you need them.</div><div style="margin-top:40px;display:inline-block;padding:20px 36px;border-radius:12px;background:${fg};color:${bg};font-size:26px">Get Maestro</div></div><div style="flex:1;border-radius:24px;background:${fg};opacity:.12"></div></body></html>`

const compare: DecisionCardSpec = {
  id: 'hero-layout',
  agentName: 'Claude',
  context: 'Maestro site · hero',
  headline:
    'Three hero layouts, rendered live. I recommend split, since it keeps the product shot above the fold.',
  body: [
    {
      kind: 'compare',
      frameHeight: 150,
      variants: [
        {
          id: 'split',
          label: 'Split',
          caption: 'Copy left, product right',
          recommended: true,
          html: heroHtml('#fafaf9', '#111', 'flex-direction:row')
        },
        {
          id: 'stack',
          label: 'Stacked',
          caption: 'Product below the copy',
          html: heroHtml('#fafaf9', '#111', 'flex-direction:column')
        },
        {
          id: 'dark',
          label: 'Dark split',
          caption: 'Same layout, dark canvas',
          html: heroHtml('#0c0c0d', '#f5f5f4', 'flex-direction:row')
        }
      ]
    }
  ],
  primary: {
    id: 'use',
    label: 'Use {choice}',
    pendingLabel: 'Applying',
    doneLabel: 'Layout picked',
    requiresSelection: true
  },
  secondary: notNow,
  reply: { placeholder: 'Ask for changes…' }
}

function Live({ card, phase }: { card: DecisionCardSpec; phase?: DecisionCardPhase }) {
  const [current, setCurrent] = useState<DecisionCardPhase>(phase ?? { kind: 'proposed' })
  return (
    <div className="bg-background p-4">
      <DecisionCard
        card={card}
        phase={current}
        onAnswer={({ actionId }) => {
          setCurrent({ kind: 'working', actionId })
          setTimeout(() => setCurrent({ kind: 'done', actionId }), 900)
        }}
        onOpenThread={() => {}}
      />
    </div>
  )
}

export const options = defineFixture({ width: 520, render: () => <Live card={approach} /> })
export const checklist = defineFixture({ width: 520, render: () => <Live card={worktrees} /> })
export const metric = defineFixture({ width: 520, render: () => <Live card={bundle} /> })
export const facts = defineFixture({ width: 520, render: () => <Live card={prReady} /> })
export const command = defineFixture({ width: 520, render: () => <Live card={approval} /> })
export const compareLive = defineFixture({ width: 640, render: () => <Live card={compare} /> })
export const working = defineFixture({
  width: 520,
  render: () => <Live card={prReady} phase={{ kind: 'working', actionId: 'merge' }} />
})
export const receipt = defineFixture({
  width: 520,
  render: () => (
    <Live
      card={prReady}
      phase={{ kind: 'done', actionId: 'merge', summary: 'Deploying to production' }}
    />
  )
})
