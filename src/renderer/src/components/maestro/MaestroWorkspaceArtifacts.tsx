import { Files, FileText, GitCompare, Library } from 'lucide-react'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import type { RightSidebarTabRouting } from '../right-sidebar/use-right-sidebar-tab-routing'

export function MaestroWorkspaceArtifacts({
  selectActivityTab,
  hasChangesPanel
}: Pick<RightSidebarTabRouting, 'selectActivityTab'> & { hasChangesPanel: boolean }) {
  useUiLanguageRevision()
  const id = useAppStore((s) => s.activeWorktreeId)
  const files = useAppStore((s) => s.openFiles)
  const setActiveFile = useAppStore((s) => s.setActiveFile)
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
      {id &&
        files
          .filter(
            (file) =>
              file.worktreeId === id &&
              file.mode === 'edit' &&
              /\.(mdx?|html?|pdf|png|jpe?g|webp|svg)$/i.test(file.relativePath)
          )
          .map((file) => (
            <button
              className={tile}
              key={file.id}
              title={file.relativePath}
              onClick={() => setActiveFile(file.id, id)}
            >
              <FileText className="size-7" />
              <span className="w-full truncate">{file.relativePath}</span>
            </button>
          ))}
    </div>
  )
}
