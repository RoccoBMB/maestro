import { useEffect, useRef, useState } from 'react'
import { Code, History } from 'lucide-react'
import { MaestroArtifactThumbnail } from './MaestroArtifactThumbnail'
import { openFileInBrowserTab } from '@/lib/file-preview'
import { toast } from 'sonner'
import { getIntlLocale, translate } from '@/i18n/i18n'
import { basename, joinPath } from '@/lib/path'
import { isOpenFileOwnedByWorktree } from '@/lib/unified-tab-host-ownership'
import { useQuickOpenHistory } from '@/lib/quick-open-file-history'
import { isMissingRuntimePathError } from '@/runtime/files/metadata/runtime-file-metadata-client'
import { readRuntimeDirectory } from '@/runtime/files/reads/runtime-directory-read'
import { useAppStore } from '@/store'
import { openQuickOpenFile } from '../quick-open-file-navigation'
import {
  captureFileExplorerOperationGuard,
  getFileExplorerOperationOwner
} from '../right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import { isQuickOpenAbsolutePath } from '../../../../shared/quick-open-query-target'
import type { Worktree } from '../../../../shared/worktree/types'

const root = '.context/artifacts'
const supported = /\.(mdx?|html?|pdf|png|jpe?g|webp|svg)$/i

function workspaceDocument(path: string) {
  return (
    supported.test(path) &&
    !isQuickOpenAbsolutePath(path) &&
    !path.split(/[\\/]/).some((part) => !part || part === '..' || part === '.')
  )
}

function SourceButton({ name, openSource }: { name: string; openSource: () => void }) {
  return (
    <button
      type="button"
      className="rounded p-2 text-muted-foreground hover:bg-accent"
      aria-label={translate('components.maestro.openSource', 'Open source for {{name}}', {
        name
      })}
      onClick={openSource}
    >
      <Code className="size-3.5" />
    </button>
  )
}

export function MaestroArtifactHistory({ worktree, tile }: { worktree: Worktree; tile: string }) {
  const { id, path } = worktree
  const locale = getIntlLocale()
  const files = useAppStore((s) => s.openFiles)
  const history = useQuickOpenHistory(id, path)
  const [folder, setFolder] = useState('')
  const [items, setItems] = useState<string[]>([])
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const request = useRef({ value: 0 })

  useEffect(() => {
    const generation = request.current
    let current = true
    async function load() {
      const guard = captureFileExplorerOperationGuard(id, getFileExplorerOperationOwner(id))
      const directory = folder ? `${root}/${folder}/versions` : root
      const entries = await readRuntimeDirectory(
        { ...guard.route, worktreeId: id, worktreePath: path },
        joinPath(path, directory),
        { followSymlinks: false, wakeWslDistro: false }
      )
      guard.assertCurrent()
      const order = new Intl.Collator(locale, { numeric: true })
      return entries
        .filter(
          (entry) =>
            !entry.isSymlink &&
            !/[/\\]/.test(entry.name) &&
            entry.name !== '.' &&
            entry.name !== '..' &&
            (folder ? !entry.isDirectory && /^\d+\.html$/.test(entry.name) : entry.isDirectory)
        )
        .map((entry) => entry.name)
        .sort((a, b) => (folder ? order.compare(b, a) : order.compare(a, b)))
    }
    void load()
      .then((names) => {
        if (current) {
          setItems(names)
        }
      })
      .catch((reason: unknown) => {
        if (current && !isMissingRuntimePathError(reason)) {
          setError(true)
        }
      })
      .finally(() => {
        if (current) {
          setLoading(false)
        }
      })
    return () => {
      current = false
      generation.value++
    }
  }, [id, path, folder, locale])

  function showFolder(name: string) {
    setItems([])
    setError(false)
    setLoading(true)
    setFolder(name)
  }

  const open = async (relativePath: string) => {
    const token = ++request.current.value
    const assertCurrent = () => {
      if (request.current.value !== token || useAppStore.getState().activeWorktreeId !== id) {
        throw new Error('Workspace changed')
      }
    }
    try {
      await openQuickOpenFile(
        relativePath,
        id,
        path,
        { pathQuery: relativePath },
        undefined,
        assertCurrent
      )
    } catch (reason) {
      if (request.current.value === token) {
        toast.error(
          translate('components.maestro.openArtifactFailed', 'Could not open {{file}}', {
            file: basename(relativePath)
          }),
          { description: reason instanceof Error ? reason.message : String(reason) }
        )
      }
    }
  }

  const preview = (relativePath: string) => {
    const plan = openFileInBrowserTab({
      worktreeId: id,
      filePath: joinPath(path, relativePath),
      fileExecutionHostId: worktree.hostId
    })
    if (plan.status === 'unsupported') {
      toast.error(plan.message)
      void open(relativePath)
    }
  }

  const opened = new Map(
    files
      .filter(
        (file) =>
          isOpenFileOwnedByWorktree(file, worktree) && file.mode === 'edit' && !file.isUntitled
      )
      .map((file) => [file.relativePath, file.id])
  )
  const documents = [...new Set([...opened.keys(), ...history])].filter(
    (file) => workspaceDocument(file) && !file.replaceAll('\\', '/').startsWith(`${root}/`)
  )
  return (
    <>
      {folder && (
        <button
          className="col-span-2 truncate border-b border-border p-2 text-left text-xs hover:bg-accent"
          onClick={() => showFolder('')}
        >
          {translate('components.maestro.backToArtifacts', '← Artifacts / {{name}}', {
            name: folder
          })}
        </button>
      )}
      {error && (
        <div role="alert" className="col-span-2 p-3 text-xs">
          {translate(
            'components.maestro.artifactReadFailed',
            'Could not load workspace artifacts.'
          )}
        </div>
      )}
      {!loading && folder && !error && items.length === 0 && (
        <div className="col-span-2 p-3 text-xs">
          {translate('components.maestro.noVersions', 'No saved versions.')}
        </div>
      )}
      {items.map((name) => {
        const relativePath = folder
          ? `${root}/${folder}/versions/${name}`
          : `${root}/${name}/index.html`
        return (
          <div key={name} className="flex min-w-0 flex-col border-b border-r border-border">
            <button
              className="flex min-w-0 flex-1 flex-col items-center gap-3 p-4 text-xs hover:bg-accent"
              title={name}
              onClick={() => preview(relativePath)}
            >
              <MaestroArtifactThumbnail worktree={worktree} relativePath={relativePath} />
              <span className="w-full truncate">
                {folder
                  ? translate('components.maestro.versionNumber', 'Version {{number}}', {
                      number: name.split('.')[0]
                    })
                  : name}
              </span>
            </button>
            <div className="flex items-center justify-center">
              <SourceButton name={name} openSource={() => void open(relativePath)} />
              {!folder && (
                <button
                  className="flex items-center justify-center gap-1 p-2 text-xs text-muted-foreground hover:bg-accent"
                  onClick={() => showFolder(name)}
                >
                  <History className="size-3.5" />
                  {translate('components.maestro.versions', 'Versions')}
                </button>
              )}
            </div>
          </div>
        )
      })}
      {!folder &&
        documents.map((file) => {
          const fileId = opened.get(file)
          const openSource = () =>
            fileId ? useAppStore.getState().setActiveFile(fileId, id) : void open(file)
          const html = /\.html?$/i.test(file)
          const button = (
            <button
              className={
                html
                  ? 'flex min-w-0 flex-1 flex-col items-center gap-3 p-4 text-xs hover:bg-accent'
                  : tile
              }
              key={file}
              title={file}
              onClick={html ? () => preview(file) : openSource}
            >
              <MaestroArtifactThumbnail worktree={worktree} relativePath={file} />
              <span className="w-full truncate">{file}</span>
            </button>
          )
          return html ? (
            <div key={file} className="flex min-w-0 flex-col border-b border-r border-border">
              {button}
              <div className="flex justify-center">
                <SourceButton name={file} openSource={openSource} />
              </div>
            </div>
          ) : (
            button
          )
        })}
    </>
  )
}
