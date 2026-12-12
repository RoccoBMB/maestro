import type { ExecutionHostId } from '../../../../shared/execution-host'
import { create } from 'zustand'
import type { ActivityTerminalPortalTarget } from '../activity/activity-terminal-portal'

export const useMaestroTerminalDock = create<{
  selected: Record<string, string>
  select: (workspaceKey: string, tabId: string) => void
  target: (ActivityTerminalPortalTarget & { hostId: ExecutionHostId }) | null
  setTarget: (target: (ActivityTerminalPortalTarget & { hostId: ExecutionHostId }) | null) => void
}>((set) => ({
  selected: {},
  select: (workspaceKey, tabId) =>
    set((s) => ({ selected: { ...s.selected, [workspaceKey]: tabId } })),
  target: null,
  setTarget: (target) => set({ target })
}))
