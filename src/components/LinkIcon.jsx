// Icon of a link: its own emoji/text if it has one, otherwise the favicon,
// and a colored letter when there is no favicon.

import { useState } from 'preact/hooks'
import { colorOf, faviconUrl, letterOf } from '../lib/favicon/index.js'
import { cx } from './cx.js'

// Favicons that already failed in this session are not requested again, and
// ones that already loaded show at once instead of the letter first.
const failed = new Set()
const loaded = new Set()

const sizes = {
  sm: { box: 'size-5 rounded-md text-[0.7rem]', image: 'size-4 dark:size-3.5', emoji: 'text-sm' },
  lg: {
    box: 'size-12 rounded-2xl text-lg compact:size-10 compact:rounded-xl',
    image: 'size-7 compact:size-6',
    emoji: 'text-2xl compact:text-xl',
  },
}

/**
 * @param {{ link: import('../lib/model/types.js').Link,
 *   source: keyof typeof import('../lib/model/settings.js').FAVICON_SOURCES,
 *   size?: 'sm' | 'lg' }} props
 */
export function LinkIcon({ link, source, size = 'sm' }) {
  const src = link.icon ? null : faviconUrl(link.url, source)
  const [, setVersion] = useState(0)
  const rerender = () => setVersion((count) => count + 1)
  const style = sizes[size]
  const base = cx(
    'flex shrink-0 items-center justify-center overflow-hidden circle:rounded-full',
    style.box,
  )

  if (link.icon) {
    return (
      <span class={cx(base, 'bg-zinc-100 dark:bg-zinc-800', style.emoji)} aria-hidden="true">
        {link.icon}
      </span>
    )
  }

  const letter = (
    <span
      class={cx(base, 'font-semibold text-white')}
      style={{ background: colorOf(link.url) }}
      aria-hidden="true"
    >
      {letterOf(link.title, link.url)}
    </span>
  )

  if (src && !failed.has(src)) {
    const ready = loaded.has(src)
    const onFail = () => {
      failed.add(src)
      rerender()
    }
    const onLoad = (event) => {
      // Some sites answer with a 1×1 placeholder instead of an error.
      if (event.currentTarget.naturalWidth < 2) return onFail()
      loaded.add(src)
      rerender()
    }
    const image = (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
        draggable={false}
        class={cx(style.image, !ready && 'absolute size-px opacity-0')}
        onError={onFail}
        onLoad={onLoad}
      />
    )
    // Until it arrives, the letter holds the place; the hidden image loads beside it.
    if (!ready) {
      return (
        <span class="relative shrink-0" aria-hidden="true">
          {letter}
          {image}
        </span>
      )
    }
    return (
      // A light plate keeps dark favicons (GitHub, X…) visible on the dark theme.
      <span
        class={cx(base, size === 'lg' ? 'bg-white shadow-sm dark:bg-zinc-100' : 'dark:bg-zinc-100')}
        aria-hidden="true"
      >
        {image}
      </span>
    )
  }

  return letter
}
