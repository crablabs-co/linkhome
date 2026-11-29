import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ui } from '../app/ui.js'
import { cx } from './cx.js'
import { sortableStyle } from './dnd.js'
import { IconButton, linkClass } from './form.jsx'
import { PlusIcon } from './icons.jsx'
import { LinkRow } from './LinkRow.jsx'
import { Menu } from './Menu.jsx'

/**
 * A folder and its links. Drag it by the header; links can be dropped in.
 * @param {{ folder: import('../lib/model/types.js').Folder,
 *   links: import('../lib/model/types.js').Link[],
 *   settings: import('../lib/model/settings.js').Settings }} props
 */
export function FolderCard({ folder, links, settings }) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: folder.id,
    data: { type: 'folder', name: `folder ${folder.name}` },
  })

  const addLink = () => ui.openDialog('link', { folderId: folder.id })

  return (
    <section
      ref={setNodeRef}
      style={sortableStyle(transform, transition)}
      aria-label={folder.name}
      class={cx(
        'flex flex-col self-start rounded-2xl border border-zinc-200/80 bg-white/85 shadow-sm backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/80',
        isDragging && 'z-10 opacity-60 shadow-xl',
      )}
    >
      <header class="flex items-center gap-0.5 py-1.5 pr-1.5 pl-3.5 compact:py-1">
        <div
          ref={setActivatorNodeRef}
          {...attributes}
          aria-roledescription="draggable folder"
          aria-label={`${folder.name} (press Space to move)`}
          {...listeners}
          class="min-w-0 flex-1 cursor-grab rounded-md outline-accent focus-visible:outline-2 active:cursor-grabbing"
        >
          <h2 class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {folder.name}
          </h2>
        </div>
        <IconButton label={`Add link to ${folder.name}`} onClick={addLink}>
          <PlusIcon />
        </IconButton>
        <Menu
          label={`${folder.name} options`}
          items={[
            { label: 'Add link', onSelect: addLink },
            {
              label: 'Edit folder',
              onSelect: () => ui.openDialog('folder', { folderId: folder.id }),
            },
            {
              label: 'Delete folder…',
              danger: true,
              onSelect: () => ui.openDialog('deleteFolder', { folderId: folder.id }),
            },
          ]}
        />
      </header>
      <SortableContext items={links.map((link) => link.id)} strategy={verticalListSortingStrategy}>
        <ul class="min-h-10 px-1.5 pb-2 compact:pb-1.5">
          {links.map((link) => (
            <LinkRow key={link.id} link={link} settings={settings} />
          ))}
          {links.length === 0 && (
            <li class="px-2 py-2 text-sm text-zinc-500 dark:text-zinc-400">
              Empty.{' '}
              <button type="button" onClick={addLink} class={linkClass}>
                Add a link
              </button>{' '}
              or drop one here.
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  )
}
