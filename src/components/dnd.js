// Shared drag and drop setup (dnd-kit).
//
// - Mouse: drag after moving 6px, so a normal click still opens the link.
// - Touch: press and hold for 250ms, so scrolling keeps working. Draggable
//   links turn off the iOS long-press menu (-webkit-touch-callout: none).
// - Keyboard: Space picks up and drops, arrows move, Escape cancels. Enter
//   is left alone so it still opens links.

import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export function useDndSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )
}

// Releasing the mouse after dragging a link fires a click on it, which would
// open the link. Clicks right after a drag are swallowed.
let swallowClicksUntil = 0

export function swallowNextClick() {
  swallowClicksUntil = performance.now() + 300
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'click',
    (event) => {
      if (performance.now() > swallowClicksUntil) return
      swallowClicksUntil = 0
      event.preventDefault()
      event.stopPropagation()
    },
    true,
  )
}

/**
 * Keeps a dragged item on its row. Same as `restrictToHorizontalAxis` from
 * @dnd-kit/modifiers, without the extra package.
 * @type {import('@dnd-kit/core').Modifier}
 */
export const restrictToHorizontalAxis = ({ transform }) => ({ ...transform, y: 0 })

/** Inline style for a sortable item. */
export function sortableStyle(transform, transition) {
  return { transform: CSS.Translate.toString(transform), transition }
}

/**
 * dnd-kit marks draggables as role="button"; links must stay links, so that
 * role (and its description) is dropped and the rest is kept.
 */
export function linkDragAttributes(attributes) {
  // eslint-disable-next-line no-unused-vars
  const { role, 'aria-roledescription': roleDescription, ...rest } = attributes
  return rest
}

export const isLinkId = (id) => String(id).startsWith('li_')
export const isFolderId = (id) => String(id).startsWith('fo_')

// Screen reader messages. Each sortable passes its visible name in `data.name`.
const nameOf = (item) => item?.data.current?.name ?? 'item'

/** `accessibility` prop for every DndContext. */
export const dndAccessibility = {
  screenReaderInstructions: {
    draggable:
      'To move this item, press Space. Use the arrow keys to move it, Space again to drop it, or Escape to cancel.',
  },
  announcements: {
    onDragStart: ({ active }) => `Picked up ${nameOf(active)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${nameOf(active)} is over ${nameOf(over)}.`
        : `${nameOf(active)} is no longer over a drop area.`,
    onDragEnd: ({ active, over }) =>
      over ? `${nameOf(active)} was dropped on ${nameOf(over)}.` : `${nameOf(active)} was dropped.`,
    onDragCancel: ({ active }) => `Moving ${nameOf(active)} was cancelled.`,
  },
}
