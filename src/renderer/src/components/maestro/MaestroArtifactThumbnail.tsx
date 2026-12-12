import DOMPurify from 'dompurify'
import { useEffect, useRef, useState } from 'react'
import { FileText, PanelsTopLeft } from 'lucide-react'
import { joinPath } from '@/lib/path'
import { MAX_FILE_RANGE_READ_BYTES } from '../../../../shared/file-range-read'
import { statRuntimePath } from '@/runtime/files/metadata/runtime-file-metadata-client'
import { readRuntimeFileRange } from '@/runtime/files/reads/runtime-file-range-client'
import { readRuntimeFilePreview } from '@/runtime/files/reads/runtime-file-read-client'
import {
  captureFileExplorerOperationGuard,
  getFileExplorerOperationOwner
} from '../right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import type { Worktree } from '../../../../shared/worktree/types'

type Thumbnail = { kind: 'image' | 'html' | 'text'; content: string }

const head = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>body{margin:0;font:16px system-ui;background:white;color:black}html{overflow:hidden}</style>`

function htmlThumbnail(markup: string): Thumbnail | null {
  const clean = DOMPurify.sanitize(markup, {
    WHOLE_DOCUMENT: true,
    USE_PROFILES: { html: true, svg: true, svgFilters: true },
    FORBID_TAGS: ['meta', 'link', 'base', 'iframe', 'object', 'embed']
  })
  const body = clean.slice(clean.indexOf('<body'))
  if (!body.replace(/<[^>]+>/g, '').trim() && !/<(img|svg|table)\b/i.test(body)) {
    return null
  }
  return { kind: 'html', content: head + clean }
}

function observeThumbnail(
  element: HTMLSpanElement,
  id: string,
  path: string,
  relativePath: string,
  setPreview: (preview: Thumbnail | null) => void
) {
  const html = /\.html?$/i.test(relativePath)
  const image = /\.(png|jpe?g|webp|svg)$/i.test(relativePath)
  let disposed = false
  let visible = false
  let reading = false
  let stamp = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  const filePath = joinPath(path, relativePath)
  async function refresh() {
    if (reading || !visible || disposed) {
      return
    }
    reading = true
    try {
      const guard = captureFileExplorerOperationGuard(id, getFileExplorerOperationOwner(id))
      const context = { ...guard.route, worktreeId: id, worktreePath: path }
      const stat = await statRuntimePath(context, filePath)
      guard.assertCurrent()
      const next = `${stat.mtime}:${stat.size}`
      if (disposed || !visible || stamp === next) {
        return
      }
      let result: Thumbnail | null = null
      if (image && stat.size <= 4 * 1024 * 1024) {
        const file = await readRuntimeFilePreview(context, filePath)
        if (file.isImage && file.mimeType?.startsWith('image/')) {
          result = { kind: 'image', content: `data:${file.mimeType};base64,${file.content}` }
        }
      } else if (!image && stat.size > 0 && !stat.isDirectory) {
        const bytes = await readRuntimeFileRange(
          { ...context, relativePath, filePath },
          0,
          Math.min(stat.size, html ? MAX_FILE_RANGE_READ_BYTES : 2048)
        )
        const text = new TextDecoder().decode(bytes)
        result = html ? htmlThumbnail(text) : { kind: 'text', content: text }
      }
      guard.assertCurrent()
      if (!disposed && visible) {
        stamp = next
        setPreview(result)
      }
    } catch {
      if (!disposed) {
        stamp = ''
        setPreview(null)
      }
    } finally {
      reading = false
      if (!disposed && visible) {
        timer = setTimeout(refresh, 3000)
      }
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    clearTimeout(timer)
    if (visible) {
      void refresh()
    } else {
      stamp = ''
      setPreview(null)
    }
  })
  observer.observe(element)
  return () => {
    disposed = true
    observer.disconnect()
    clearTimeout(timer)
  }
}

export function MaestroArtifactThumbnail({
  worktree,
  relativePath
}: {
  worktree: Worktree
  relativePath: string
}) {
  const target = useRef<HTMLSpanElement>(null)
  const [preview, setPreview] = useState<Thumbnail | null>(null)
  const { id, path } = worktree
  const html = /\.html?$/i.test(relativePath)
  useEffect(() => {
    const element = target.current
    if (!element || /\.pdf$/i.test(relativePath)) {
      return
    }
    return observeThumbnail(element, id, path, relativePath, setPreview)
  }, [id, path, relativePath])
  const Icon = html ? PanelsTopLeft : FileText
  return (
    <span
      ref={target}
      aria-hidden
      className="pointer-events-none relative grid aspect-[8/5] w-full place-items-center overflow-hidden rounded-md border border-border bg-background"
    >
      {preview?.kind === 'html' ? (
        <iframe
          sandbox=""
          tabIndex={-1}
          title={relativePath}
          referrerPolicy="no-referrer"
          srcDoc={preview.content}
          className="absolute top-0 left-0 h-[500%] w-[500%] origin-top-left scale-[0.2] border-0"
        />
      ) : preview?.kind === 'image' ? (
        <img src={preview.content} alt="" className="absolute inset-0 size-full object-contain" />
      ) : preview?.kind === 'text' ? (
        <span className="absolute inset-0 p-2 text-left text-2xs whitespace-pre-wrap break-words">
          {preview.content}
        </span>
      ) : (
        <Icon className="size-7 text-muted-foreground" />
      )}
    </span>
  )
}
