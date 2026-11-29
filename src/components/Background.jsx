import { BACKGROUNDS } from '../lib/model/index.js'

/**
 * CSS for a background setting, or null when there is none to draw.
 * Also used by the previews in the settings panel.
 * @param {import('../lib/model/settings.js').Settings} settings
 * @param {string} key  A key of BACKGROUNDS.
 * @param {boolean} dark
 */
export function backgroundStyle(settings, key, dark) {
  const preset = BACKGROUNDS[key]
  if (!preset) return null
  switch (preset.kind) {
    case 'gradient':
      return { backgroundImage: dark ? preset.dark : preset.light }
    case 'solid':
      return { backgroundColor: dark ? preset.dark : preset.light }
    case 'color':
      return { backgroundColor: settings.backgroundColor }
    case 'image':
      return settings.backgroundImage
        ? {
            backgroundImage: `url(${JSON.stringify(settings.backgroundImage)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }
        : null
    default:
      return null
  }
}

/** Page background from the settings; drawn behind everything. */
export function Background({ settings, dark }) {
  const style = backgroundStyle(settings, settings.background, dark)
  if (!style) return null
  return (
    <div aria-hidden="true" class="fixed inset-0 -z-10" style={style}>
      {/* Softens photos so the links on top stay readable. */}
      {settings.background === 'image' && (
        <div class="absolute inset-0 bg-white/20 dark:bg-black/40" />
      )}
    </div>
  )
}
