import { Files, GitCompare, Library } from 'lucide-react'
import { useActiveWorktree } from '@/store/workspaces/selection/use-selected-worktree'
import { getWorktreeHostIdentity } from '../../../../shared/worktree/host-qualified-identity'
import { MaestroArtifactHistory } from './MaestroArtifactHistory'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import type { RightSidebarTabRouting } from '../right-sidebar/use-right-sidebar-tab-routing'

export function MaestroWorkspaceArtifacts({
  selectActivityTab,
  hasChangesPanel
}: Pick<RightSidebarTabRouting, 'selectActivityTab'> & { hasChangesPanel: boolean }) {
  useUiLanguageRevision()
  const worktree = useActiveWorktree()
  const library = useAppStore((s) => s.settings?.showArtifactsButton === true)
  const openLibrary = useAppStore((s) => s.openArtifactsPage)
  const tile =
    'flex min-w-0 flex-col items-center justify-center gap-3 border-b border-r border-border p-4 text-xs text-foreground/80 hover:bg-accent focus-visible:outline-ring'
  return (
    <div className="scrollbar-sleek grid auto-rows-min grid-cols-2 overflow-y-auto border-t border-border">
      {hasChangesPanel && (
        <button className={tile} onClick={() => selectActivityTab('source-control')}>
          <GitCompare className="size-7" />
          {translate('components.maestro.codeChanges', 'Code changes')}
        </button>
      )}
      <button className={tile} onClick={() => selectActivityTab('explorer')}>
        <Files className="size-7" />
        {translate('auto.components.right.sidebar.index.822f19d33b', 'All files')}
      </button>
      {library && (
        <button className={tile} onClick={openLibrary}>
          <Library className="size-7" />
          {translate('components.maestro.publishedArtifacts', 'Published artifacts')}
        </button>
      )}
      {worktree && (
        <MaestroArtifactHistory
          key={getWorktreeHostIdentity(worktree)}
          worktree={worktree}
          tile={tile}
        />
      )}
    </div>
  )
}
