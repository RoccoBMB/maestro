import { useEffect } from 'react'
import { useAppStore } from '@/store'
import { conductorAppearanceEnabled } from '../../../../shared/maestro-settings'

/** Marks the document while Conductor appearance is on, so its palette applies app-wide. */
export function MaestroAppearanceRoot(): null {
  const enabled = useAppStore((state) => conductorAppearanceEnabled(state.settings))
  useEffect(() => {
    const root = document.documentElement
    root.toggleAttribute('data-maestro-appearance', enabled)
    return () => root.removeAttribute('data-maestro-appearance')
  }, [enabled])
  return null
}
