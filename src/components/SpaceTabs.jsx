// Space switcher. Drag tabs to reorder; keys 1–9 switch spaces.

import { horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { ui } from '../app/ui.js'
import { ACCENTS } from '../lib/model/index.js'
import { appStore } from '../store/index.js'
import { cx } from './cx.js'
import { restrictToHorizontalAxis, sortableStyle } from './dnd.js'
import { IconButton } from './form.jsx'
import { PlusIcon } from './icons.jsx'
import { Menu } from './Menu.jsx'
import { SortableList } from './SortableList.jsx'

const horizontalOnly = [restrictToHorizontalAxis]

export function SpaceTabs({ spaces, activeSpaceId }) {
  return (
    <nav aria-label="Spaces" class="flex items-center justify-center">
      {/* Only the tabs scroll on narrow screens; "New space" stays visible. */}
      <div class="flex max-w-full items-center rounded-full bg-white/70 pr-1 shadow-sm ring-1 ring-zinc-900/5 backdrop-blur-md dark:bg-zinc-900/70 dark:ring-white/10">
        <SortableList
          ids={spaces.map((space) => space.id)}
          strategy={horizontalListSortingStrategy}
          modifiers={horizontalOnly}
          onReorder={(ids) => appStore.reorder('spaces', ids)}
        >
          <ul class="flex min-w-0 items-center gap-1 overflow-x-auto p-1">
            {spaces.map((space, index) => (
              <SpaceTab
                key={space.id}
                space={space}
                index={index}
                active={space.id === activeSpaceId}
              />
            ))}
          </ul>
        </SortableList>
        <IconButton label="New space" class="rounded-full" onClick={() => ui.openDialog('space')}>
          <PlusIcon />
        </IconButton>
      </div>
    </nav>
  )
}

function SpaceTab({ space, index, active }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: space.id,
    data: { name: `space ${space.name}` },
  })
  const color = space.color ? ACCENTS[space.color] : null
  return (
    <li
      ref={setNodeRef}
      style={sortableStyle(transform, transition)}
      class={cx('flex shrink-0 items-center', isDragging && 'z-10 opacity-70')}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-current={active ? 'true' : undefined}
        title={index < 9 ? `${space.name} (${index + 1})` : space.name}
        onClick={() => appStore.setActiveSpace(space.id)}
        class={cx(
          'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap outline-accent transition select-none focus-visible:outline-2 focus-visible:outline-offset-2 compact:py-1',
          active
            ? 'text-white shadow-sm'
            : 'text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white',
        )}
        style={active ? { background: color ?? 'var(--accent)' } : undefined}
      >
        {space.icon && <span aria-hidden="true">{space.icon}</span>}
        {space.name}
        {!active && color && (
          <span class="size-1.5 rounded-full" style={{ background: color }} aria-hidden="true" />
        )}
      </button>
      {active && (
        <Menu
          label={`${space.name} options`}
          size="size-7"
          class="ml-0.5 rounded-full"
          items={[
            { label: 'Edit space', onSelect: () => ui.openDialog('space', { spaceId: space.id }) },
            { label: 'New folder', onSelect: () => ui.openDialog('folder', { spaceId: space.id }) },
            {
              label: 'Delete space…',
              danger: true,
              onSelect: () => ui.openDialog('deleteSpace', { spaceId: space.id }),
            },
          ]}
        />
      )}
    </li>
  )
}
