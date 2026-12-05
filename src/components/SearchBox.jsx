// One box for everything: your links first (in every space), then "open
// this address" when you type a URL, then a web search.

import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks'
import { isDialogOpen, isEditable, isMac, openUrl } from '../app/dom.js'
import { ui, useUi } from '../app/ui.js'
import { hostnameOf, selectVisibleEntries } from '../lib/model/index.js'
import { asUrl, searchEntries, webSearchLabel, webSearchUrl } from '../lib/search/index.js'
import { cx } from './cx.js'
import { ArrowRightIcon, GlobeIcon, SearchIcon } from './icons.jsx'
import { LinkIcon } from './LinkIcon.jsx'

export function SearchBox({ doc, settings, activeSpaceId }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(/** @type {HTMLInputElement|null} */ (null))
  const listId = useId()
  const searchRequests = useUi((state) => state.searchRequests)

  useEffect(() => {
    if (searchRequests) inputRef.current?.focus()
  }, [searchRequests])

  // A new tab is for typing: start in the search box, as in the browser's own
  // new tab page. A page cannot take the focus from the address bar, so when
  // the browser keeps it there, typing still goes to the address bar. On touch
  // screens this would pop up the keyboard, so it is skipped there.
  useEffect(() => {
    if (!settings.focusSearch || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    function focus() {
      if (isDialogOpen() || isEditable(document.activeElement)) return
      inputRef.current?.focus({ preventScroll: true })
    }
    focus()
    // Coming back with the back button restores the page from the cache.
    const onPageShow = (event) => event.persisted && focus()
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [settings.focusSearch])

  const entries = useMemo(() => selectVisibleEntries(doc), [doc])
  const options = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return []
    const url = asUrl(trimmed)
    return [
      ...(url ? [{ kind: 'url', href: url, key: 'url' }] : []),
      ...searchEntries(entries, trimmed).map((entry) => ({
        kind: 'link',
        href: entry.link.url,
        key: entry.link.id,
        entry,
      })),
      { kind: 'web', href: webSearchUrl(settings, trimmed), key: 'web' },
    ]
  }, [query, entries, settings])

  const open = focused && options.length > 0
  const selected = Math.min(index, options.length - 1)

  function onKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!options.length) return
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setIndex((selected + step + options.length) % options.length)
    } else if (event.key === 'Enter') {
      const option = options[selected]
      if (!option) return
      event.preventDefault()
      openUrl(option.href, event.metaKey || event.ctrlKey || settings.openInNewTab)
    } else if (event.key === 'Escape') {
      if (query) setQuery('')
      else event.currentTarget.blur()
    }
  }

  return (
    <div class="relative mx-auto w-full max-w-xl">
      <div class="flex items-center gap-3 rounded-2xl bg-white/90 px-4 shadow-sm ring-1 ring-zinc-900/10 backdrop-blur-md focus-within:ring-2 focus-within:ring-accent dark:bg-zinc-900/90 dark:ring-white/10">
        <SearchIcon class="size-5 shrink-0 text-zinc-400" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search links or the web"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open ? `${listId}-${selected}` : undefined}
          aria-autocomplete="list"
          autocomplete="off"
          spellcheck={false}
          placeholder="Search links or the web…"
          value={query}
          onInput={(event) => {
            setQuery(event.currentTarget.value)
            setIndex(0)
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            if (!query) ui.releaseSearch()
          }}
          class="h-12 min-w-0 flex-1 bg-transparent text-base text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100 compact:h-10 [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd class="hidden rounded-md border border-zinc-200 px-1.5 py-0.5 font-sans text-xs text-zinc-400 sm:block dark:border-zinc-700">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Results"
          class="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        >
          {options.map((option, i) => (
            <a
              key={option.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selected}
              href={option.href}
              target={settings.openInNewTab ? '_blank' : undefined}
              rel="noopener noreferrer"
              // Keep the focus in the input so the list does not close first.
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setIndex(i)}
              class={cx(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm',
                i === selected && 'bg-zinc-100 dark:bg-zinc-800',
              )}
            >
              <OptionContent option={option} settings={settings} activeSpaceId={activeSpaceId} />
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

function OptionContent({ option, settings, activeSpaceId }) {
  if (option.kind === 'url') {
    return (
      <>
        <ArrowRightIcon class="size-5 text-zinc-400" />
        <span class="min-w-0 flex-1 truncate">
          Go to <span class="font-medium">{option.href}</span>
        </span>
      </>
    )
  }
  if (option.kind === 'web') {
    return (
      <>
        <GlobeIcon class="size-5 text-zinc-400" />
        <span class="min-w-0 flex-1 truncate text-zinc-600 dark:text-zinc-400">
          Search the web with {webSearchLabel(settings)}
        </span>
      </>
    )
  }
  const { link, folder, space } = option.entry
  return (
    <>
      <LinkIcon link={link} source={settings.faviconSource} />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-medium text-zinc-900 dark:text-zinc-100">
          {link.title}
        </span>
        <span class="block truncate text-xs text-zinc-500 dark:text-zinc-400">
          {space.id !== activeSpaceId && `${space.name} › `}
          {folder.name} · {hostnameOf(link.url) || link.url}
        </span>
      </span>
    </>
  )
}
