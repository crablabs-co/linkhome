// Pinned links of the active space, as a grid of large icons (like the
// browser's own new tab page). Drag to reorder.

import { rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { useMemo } from 'preact/hooks'
import { ui } from '../app/ui.js'
import { selectPinnedLinks } from '../lib/model/index.js'
import { appStore } from '../store/index.js'
import { cx } from './cx.js'
import { linkDragAttributes, sortableStyle } from './dnd.js'
import { IconButton } from './form.jsx'
import { PencilIcon, PlusIcon } from './icons.jsx'
import { LinkIcon } from './LinkIcon.jsx'
import { SortableList } from './SortableList.jsx'

export function PinnedGrid({ doc, spaceId, settings }) {
  const links = useMemo(() => selectPinnedLinks(doc, spaceId), [doc, spaceId])

  return (
    <section aria-label="Pinned links" class="mx-auto w-full max-w-4xl">
      <SortableList
        ids={links.map((link) => link.id)}
        strategy={rectSortingStrategy}
        onReorder={(ids) => appStore.reorder('links', ids, 'pinOrder')}
      >
        <ul class="flex flex-wrap justify-center gap-1 compact:gap-0.5">
          {links.map((link) => (
            <PinnedTile key={link.id} link={link} settings={settings} />
          ))}
          <li>
            <button
              type="button"
              onClick={() => ui.openDialog('link', { pinned: true, spaceId })}
              class="flex w-20 flex-col items-center gap-1.5 rounded-2xl p-2 text-zinc-500 outline-accent hover:bg-white/60 focus-visible:outline-2 dark:text-zinc-400 dark:hover:bg-white/10 compact:w-18"
            >
              <span class="flex size-12 items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 compact:size-10 circle:rounded-full">
                <PlusIcon class="size-5" />
              </span>
              <span class="text-xs">{links.length ? 'Add' : 'Pin a link'}</span>
            </button>
          </li>
        </ul>
      </SortableList>
    </section>
  )
}

function PinnedTile({ link, settings }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: link.id,
    data: { name: link.title },
  })
  return (
    <li
      ref={setNodeRef}
      style={sortableStyle(transform, transition)}
      class={cx('group/tile relative', isDragging && 'z-10 opacity-70')}
    >
      <a
        href={link.url}
        target={settings.openInNewTab ? '_blank' : undefined}
        rel="noopener noreferrer"
        draggable={false}
        title={`${link.title}\n${link.url}`}
        class="flex w-20 flex-col items-center gap-1.5 rounded-2xl p-2 outline-accent select-none [-webkit-touch-callout:none] hover:bg-white/60 focus-visible:outline-2 dark:hover:bg-white/10 compact:w-18"
        {...linkDragAttributes(attributes)}
        {...listeners}
      >
        <LinkIcon link={link} source={settings.faviconSource} size="lg" />
        <span class="w-full truncate text-center text-xs text-zinc-700 dark:text-zinc-300">
          {link.title}
        </span>
      </a>
      <IconButton
        label={`Edit ${link.title}`}
        onClick={() => ui.openDialog('link', { linkId: link.id })}
        size="size-6"
        class="absolute top-0.5 right-0.5 bg-white/90 opacity-0 shadow-sm group-hover/tile:opacity-100 focus-visible:opacity-100 dark:bg-zinc-800/90 touch:opacity-100"
      >
        <PencilIcon class="size-3" />
      </IconButton>
    </li>
  )
}
