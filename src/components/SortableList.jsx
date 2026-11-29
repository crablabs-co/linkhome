import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, arrayMove } from '@dnd-kit/sortable'
import { dndAccessibility, swallowNextClick, useDndSensors } from './dnd.js'

/**
 * Drag and drop context for one list of sortable items (each one calls
 * `useSortable`). `onReorder` gets the ids in their new order.
 * @param {{ ids: string[], strategy: import('@dnd-kit/sortable').SortingStrategy,
 *   modifiers?: import('@dnd-kit/core').Modifier[], onReorder: (ids: string[]) => void,
 *   children: any }} props
 */
export function SortableList({ ids, strategy, modifiers, onReorder, children }) {
  const sensors = useDndSensors()

  function onDragEnd({ active, over }) {
    swallowNextClick()
    if (!over || active.id === over.id) return
    onReorder(arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id)))
  }

  return (
    <DndContext
      sensors={sensors}
      accessibility={dndAccessibility}
      collisionDetection={closestCenter}
      modifiers={modifiers}
      onDragEnd={onDragEnd}
      onDragCancel={swallowNextClick}
    >
      <SortableContext items={ids} strategy={strategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}
