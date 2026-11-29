// Background part of the Customize panel: presets, a custom color or an image.

import { useState } from 'preact/hooks'
import { BACKGROUNDS, isDarkColor, normalizeHexColor } from '../../lib/model/index.js'
import { backgroundStyle } from '../Background.jsx'
import { cx } from '../cx.js'
import { Field, LazyInput } from '../form.jsx'

/**
 * @param {{ settings: import('../../lib/model/settings.js').Settings, dark: boolean,
 *   onChange: (patch: object) => void }} props
 */
export function BackgroundSettings({ settings, dark, onChange }) {
  return (
    <>
      <Field
        label="Background"
        group
        hint="Presets have a light and a dark version that follow the theme."
      >
        <div role="radiogroup" aria-label="Background" class="grid grid-cols-4 gap-2">
          {Object.entries(BACKGROUNDS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={settings.background === key}
              onClick={() => onChange({ background: key })}
              class={cx(
                'flex h-12 items-end rounded-lg border bg-white bg-cover bg-center p-1 text-left text-[0.7rem] outline-accent focus-visible:outline-2 dark:bg-zinc-950',
                settings.background === key
                  ? 'border-accent ring-2 ring-accent/30'
                  : 'border-zinc-200 dark:border-zinc-700',
              )}
              style={backgroundStyle(settings, key, dark)}
            >
              <span class="max-w-full truncate rounded bg-white/80 px-1 text-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </Field>
      {settings.background === 'color' && (
        <ColorField
          value={settings.backgroundColor}
          dark={dark}
          onChange={(backgroundColor) => onChange({ backgroundColor })}
        />
      )}
      {settings.background === 'image' && (
        <ImageField
          value={settings.backgroundImage}
          onChange={(backgroundImage) => onChange({ backgroundImage })}
        />
      )}
    </>
  )
}

/** Color picker plus a hex field. */
function ColorField({ value, dark, onChange }) {
  const [error, setError] = useState('')
  const hardToRead = isDarkColor(value) !== dark
  const hint = hardToRead
    ? `This is a ${dark ? 'light' : 'dark'} color: text may be hard to read with the ${dark ? 'dark' : 'light'} theme. It is the same color on both themes.`
    : 'The same color on both themes.'

  return (
    <Field label="Color" group hint={error || hint}>
      <div class="flex gap-2">
        <input
          type="color"
          aria-label="Pick a color"
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          class="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <LazyInput
          aria-label="Hex color"
          value={value}
          placeholder="#1e293b"
          spellcheck={false}
          autocomplete="off"
          onCommit={(text) => {
            const hex = normalizeHexColor(text)
            setError(hex ? '' : 'Use a hex color, like #1e293b or #abc.')
            if (hex) onChange(hex)
          }}
        />
      </div>
    </Field>
  )
}

/** Address of a picture; warns when it is not https or does not load. */
function ImageField({ value, onChange }) {
  const [error, setError] = useState('')

  function commit(text) {
    const url = text.trim()
    if (url && !/^https?:\/\//i.test(url)) {
      setError('Use an address that starts with https://')
      return
    }
    setError('')
    onChange(url)
    if (url) checkImage(url, setError)
  }

  return (
    <Field
      label="Image address"
      hint={error || 'An https:// link to the picture itself. It is loaded from that site.'}
    >
      <LazyInput
        value={value}
        placeholder="https://…/photo.jpg"
        inputmode="url"
        onCommit={commit}
      />
    </Field>
  )
}

/** Tries to load the picture, to warn about addresses that are not images. */
function checkImage(url, setError) {
  const image = new Image()
  image.referrerPolicy = 'no-referrer'
  image.onerror = () =>
    setError('This image could not be loaded. Check that the address opens the picture itself.')
  image.src = url
}
