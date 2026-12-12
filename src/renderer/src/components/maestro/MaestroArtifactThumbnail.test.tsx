// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { referenceWorkspace } from '../sidebar/workspace-card/review/workspace-reference-fixtures.test-support'
import { MaestroArtifactThumbnail } from './MaestroArtifactThumbnail'

const { stat, read } = vi.hoisted(() => ({
  stat: vi.fn(async () => ({ size: 24, mtime: 1 })),
  read: vi.fn<() => Promise<Uint8Array>>()
}))
vi.mock('@/runtime/files/metadata/runtime-file-metadata-client', () => ({ statRuntimePath: stat }))
vi.mock('@/runtime/files/reads/runtime-file-range-client', () => ({ readRuntimeFileRange: read }))
vi.mock('@/runtime/files/reads/runtime-file-read-client', () => ({
  readRuntimeFilePreview: vi.fn()
}))
vi.mock('../right-sidebar/file-explorer/navigation/file-explorer-operation-owner', () => ({
  getFileExplorerOperationOwner: vi.fn(),
  captureFileExplorerOperationGuard: () => ({ route: {}, assertCurrent: vi.fn() })
}))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('discards late offscreen reads and refreshes visible tiles only after the file changes', async () => {
  vi.useFakeTimers()
  let visible: (state: boolean) => void = () => {}
  class Observer {
    constructor(listener: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      visible = (isIntersecting) => listener([{ isIntersecting }])
    }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  const first = Promise.withResolvers<Uint8Array>()
  const bytes = (value: string) => new TextEncoder().encode(value)
  read
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce(bytes('Current'))
    .mockResolvedValueOnce(bytes('Updated'))
  const { container, unmount } = render(
    <MaestroArtifactThumbnail worktree={referenceWorkspace} relativePath="README.md" />
  )
  await act(async () => visible(true))
  expect(read).toHaveBeenCalledTimes(1)
  await act(async () => {
    visible(false)
    first.resolve(bytes('Old'))
    await vi.advanceTimersByTimeAsync(3000)
  })
  expect(container.textContent).toBe('')
  expect(stat).toHaveBeenCalledTimes(1)
  await act(async () => visible(true))
  expect(container.textContent).toBe('Current')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3000)
  })
  expect(read).toHaveBeenCalledTimes(2)
  stat.mockResolvedValueOnce({ size: 24, mtime: 2 })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3000)
  })
  expect(container.textContent).toBe('Updated')
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
