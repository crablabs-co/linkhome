// Icon of a link: its own emoji/text if it has one, otherwise its own image,
// otherwise the favicon (trying each candidate address in turn), and a colored
// letter when no image loads.

import { useState } from 'preact/hooks'
import { colorOf, faviconCandidates, letterOf } from '../lib/favicon/index.js'
import { createIconMemory } from '../lib/favicon/memory.js'
import { cx } from './cx.js'

// Images that already failed in this session are not requested again, and
// ones that already loaded show at once instead of the letter first. Both are
// forgotten when the page is opened again, so a failure is retried then.
const failed = new Set()
const loaded = new Set()
// Which address worked for each site, across visits.
const memory = createIconMemory()

const sizes = {
  sm: { box: 'size-5 rounded-md text-[0.7rem]', image: 'size-4 dark:size-3.5', emoji: 'text-sm' },
  lg: {
    box: 'size-12 rounded-2xl text-lg compact:size-10 compact:rounded-xl',
    image: 'size-7 compact:size-6',
    emoji: 'text-2xl compact:text-xl',
  },
}

/**
 * @param {{ link: Pick<import('../lib/model/types.js').Link, 'url' | 'title' | 'icon' | 'iconUrl'>,
 *   source: keyof typeof import('../lib/model/settings.js').FAVICON_SOURCES,
 *   size?: 'sm' | 'lg', retry?: boolean }} props  `retry` asks again a site
 *   remembered as having no icon (the link dialog does, to check it).
 */
export function LinkIcon({ link, source, size = 'sm', retry = false }) {
  const own = link.icon ? '' : (link.iconUrl ?? '')
  const site = link.icon ? [] : faviconCandidates(link.url, source)
  const candidates = [...(own ? [own] : []), ...memory.order(site, { retry })]
  const src = candidates.find((candidate) => !failed.has(candidate))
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

  if (src) {
    const ready = loaded.has(src)
    const onFail = () => {
      failed.add(src)
      if (site.length && site.every((candidate) => failed.has(candidate))) memory.missing(site)
      rerender()
    }
    const onLoad = (event) => {
      // Some sites answer with a 1×1 placeholder instead of an error. (A chosen
      // image is trusted: an SVG without a size also reports 0.)
      if (src !== own && event.currentTarget.naturalWidth < 2) return onFail()
      loaded.add(src)
      if (src !== own) memory.found(site, src)
      rerender()
    }
    const image = (
      <img
        key={src}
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
