// Applies the settings to <html>: dark class, accent color, density, icon
// shape and the tab title.

import { useEffect, useState } from 'preact/hooks'
import { ACCENTS } from '../lib/model/index.js'
import { APP_NAME } from './config.js'

const darkQuery =
  typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null

function useSystemDark() {
  const [dark, setDark] = useState(() => darkQuery?.matches ?? false)
  useEffect(() => {
    if (!darkQuery) return
    const onChange = (event) => setDark(event.matches)
    darkQuery.addEventListener('change', onChange)
    return () => darkQuery.removeEventListener('change', onChange)
  }, [])
  return dark
}

/**
 * Whether the dark theme is on for a device theme setting.
 * @param {import('../lib/model/types.js').Theme | undefined} theme
 */
export function useIsDark(theme) {
  const systemDark = useSystemDark()
  return theme === 'dark' || ((theme ?? 'system') === 'system' && systemDark)
}

/**
 * @param {import('../lib/model/settings.js').Settings | undefined} settings
 * @param {import('../lib/model/types.js').Theme | undefined} theme
 * @returns {boolean} Whether the dark theme is on.
 */
export function useAppearance(settings, theme) {
  const dark = useIsDark(theme)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    if (!settings) return
    const root = document.documentElement
    root.style.setProperty('--accent', ACCENTS[settings.accent] ?? ACCENTS.blue)
    root.dataset.density = settings.density
    root.dataset.iconShape = settings.iconShape
    document.title = settings.title || APP_NAME
  }, [settings])

  return dark
}
