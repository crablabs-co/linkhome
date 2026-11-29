import { useSortable } from '@dnd-kit/sortable'
import { ui } from '../app/ui.js'
import { cx } from './cx.js'
import { linkDragAttributes, sortableStyle } from './dnd.js'
import { IconButton } from './form.jsx'
import { PencilIcon } from './icons.jsx'
import { LinkIcon } from './LinkIcon.jsx'

/**
 * Link inside a folder card. The whole row can be dragged.
 * @param {{ link: import('../lib/model/types.js').Link,
 *   settings: import('../lib/model/settings.js').Settings }} props
 */
export function LinkRow({ link, settings }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: link.id,
    data: { type: 'link', name: link.title },
  })
  return (
    <li
      ref={setNodeRef}
      style={sortableStyle(transform, transition)}
      class={cx('group/row relative', isDragging && 'opacity-40')}
    >
      <LinkRowView
        link={link}
        settings={settings}
        anchorProps={{ ...linkDragAttributes(attributes), ...listeners }}
      />
      <IconButton
        label={`Edit ${link.title}`}
        onClick={() => ui.openDialog('link', { linkId: link.id })}
        size="size-7 compact:size-6"
        class="absolute top-1/2 right-1 -translate-y-1/2 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 touch:opacity-100"
      >
        <PencilIcon class="size-3.5" />
      </IconButton>
    </li>
  )
}

/** Visual part of the row, also used as the drag preview. */
export function LinkRowView({ link, settings, anchorProps, overlay = false }) {
  return (
    <a
      href={link.url}
      target={settings.openInNewTab ? '_blank' : undefined}
      rel="noopener noreferrer"
      draggable={false}
      title={`${link.title}\n${link.url}`}
      class={cx(
        'flex items-center gap-2.5 rounded-lg py-1.5 pr-9 pl-2 text-sm text-zinc-800 outline-accent select-none [-webkit-touch-callout:none] hover:bg-zinc-900/5 focus-visible:outline-2 dark:text-zinc-200 dark:hover:bg-white/10 compact:py-1',
        overlay &&
          'cursor-grabbing bg-white shadow-lg ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700',
      )}
      {...anchorProps}
    >
      <LinkIcon link={link} source={settings.faviconSource} />
      <span class="min-w-0 flex-1 truncate">{link.title}</span>
      {link.tags.length > 0 && (
        <span class="hidden max-w-[45%] truncate text-xs text-zinc-400 sm:inline dark:text-zinc-500">
          {link.tags.map((tag) => `#${tag}`).join(' ')}
        </span>
      )}
    </a>
  )
}
