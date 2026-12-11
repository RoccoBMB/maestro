import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { Home, LayoutDashboard, Plus, CircleUserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HostCombobox } from '@/components/host-picker/HostCombobox'
import { conductorAppearanceEnabled } from '../../../../shared/maestro-settings'
import { useMemo } from 'react'
import { expandEquivalentExecutionHostIds } from '../../../../shared/managed-orcad-execution-host'
import { getHostDisplayLabelOverrides } from '../../../../shared/host-setting-overrides'
import { buildKnownExecutionHostRegistry } from '../../../../shared/execution-host-registry'
import { buildSidebarHostScopeOptions } from '../sidebar/worktree-list/controls/sidebar-host-options'
import { useAppStore } from '@/store'
import { openWorkspaceCreationComposerWithTourHandoff } from '../contextual-tours/workspace-creation-tour-handoff'
import { translate } from '@/i18n/i18n'

export function MaestroNavigation() {
  useUiLanguageRevision()
  const appearance = useAppStore((s) => conductorAppearanceEnabled(s.settings))
  const repos = useAppStore((s) => s.repos)
  const sshTargetLabels = useAppStore((s) => s.sshTargetLabels)
  const sshConnectionStates = useAppStore((s) => s.sshConnectionStates)
  const runtimeEnvironments = useAppStore((s) => s.runtimeEnvironments)
  const runtimeStatusByEnvironmentId = useAppStore((s) => s.runtimeStatusByEnvironmentId)
  const settings = useAppStore((s) => s.settings)
  const hostLabelOverrides = useMemo(() => getHostDisplayLabelOverrides(settings), [settings])
  const registry = useMemo(
    () =>
      buildKnownExecutionHostRegistry({
        repos,
        sshTargetLabels,
        sshConnectionStates,
        runtimeEnvironments,
        runtimeStatusByEnvironmentId,
        hostLabelOverrides
      }),
    [
      repos,
      sshTargetLabels,
      sshConnectionStates,
      runtimeEnvironments,
      runtimeStatusByEnvironmentId,
      hostLabelOverrides
    ]
  )
  const hostScopeOptions = useMemo(() => buildSidebarHostScopeOptions(registry), [registry])
  const scope = useAppStore((s) => s.workspaceHostScope)
  const setScope = useAppStore((s) => s.setWorkspaceHostScope)
  const setVisibleHosts = useAppStore((s) => s.setVisibleWorkspaceHostIds)
  const setView = useAppStore((s) => s.setActiveView)
  const setSidebarBody = useAppStore((s) => s.setSidebarBody)
  return (
    <>
      <HostCombobox
        leading={appearance ? <CircleUserRound className="size-4 shrink-0" /> : undefined}
        value={scope}
        options={
          appearance && hostScopeOptions.length === 2
            ? hostScopeOptions.map((host) =>
                host.id === 'all'
                  ? { ...host, label: hostScopeOptions.find((entry) => entry.id !== 'all')!.label }
                  : host
              )
            : hostScopeOptions
        }
        size="sidebar"
        variant="sidebar"
        placeholder={translate('auto.components.maestro.MaestroNavigation.0fd2c6b21f', 'All hosts')}
        onChange={(id) => {
          const option = hostScopeOptions.find((host) => host.id === id)
          if (option) {
            setScope(option.id)
            if (option.id !== 'all') {
              setVisibleHosts(expandEquivalentExecutionHostIds(registry, [option.id]))
            }
          }
        }}
      />
      <Button
        variant="sidebar"
        size="sidebar"
        onClick={() => {
          setView('activity')
          // The Dashboard lists agents in its own column; the sidebar keeps workspaces.
          setSidebarBody('workspaces')
        }}
      >
        <LayoutDashboard className="size-4" />
        {translate('auto.components.maestro.MaestroNavigation.5dcc8763a4', 'Dashboard')}
      </Button>
      <Button
        variant="sidebar"
        size="sidebar"
        onClick={() => {
          setView('terminal')
          setSidebarBody('workspaces')
        }}
      >
        <Home className="size-4" />
        {translate('auto.components.maestro.MaestroNavigation.c04ad93ca2', 'Home')}
      </Button>
      <Button
        variant="sidebar"
        size="sidebar"
        onClick={() => openWorkspaceCreationComposerWithTourHandoff()}
      >
        <Plus className="size-4" />
        {translate('auto.components.maestro.MaestroNavigation.c6513675f2', 'Create')}
      </Button>
    </>
  )
}
