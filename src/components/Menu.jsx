// "⋯" menu built on the native Popover API: it closes on outside click and
// Escape, and lives in the top layer, so dragged or clipped parents never
// hide it.

import { useId, useRef } from 'preact/hooks'
import { cx } from './cx.js'
import { iconButtonClass } from './form.jsx'
import { DotsIcon } from './icons.jsx'

/**
 * @param {{ label: string, items: { label: string, onSelect: () => void, danger?: boolean }[],
 *   size?: string, class?: string }} props
 */
export function Menu({ label, items, size = 'size-8', class: className }) {
  const id = useId()
  const buttonRef = useRef(/** @type {HTMLButtonElement|null} */ (null))
  const popoverRef = useRef(/** @type {HTMLDivElement|null} */ (null))

  function place(event) {
    if (event.newState !== 'open') return
    const button = buttonRef.current.getBoundingClientRect()
    const popover = popoverRef.current
    const left = Math.min(button.right - popover.offsetWidth, innerWidth - popover.offsetWidth - 8)
    const below = button.bottom + 4
    const top =
      below + popover.offsetHeight > innerHeight ? button.top - popover.offsetHeight - 4 : below
    popover.style.left = `${Math.max(8, left)}px`
    popover.style.top = `${Math.max(8, top)}px`
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        popovertarget={id}
        aria-haspopup="menu"
        class={cx(iconButtonClass, size, className)}
      >
        <DotsIcon />
      </button>
      <div
        ref={popoverRef}
        id={id}
        popover="auto"
        role="menu"
        onToggle={place}
        class="fixed inset-auto m-0 min-w-44 rounded-xl border border-zinc-200 bg-white p-1 text-sm shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => {
              popoverRef.current.hidePopover()
              item.onSelect()
            }}
            class={cx(
              'block w-full rounded-lg px-3 py-2 text-left outline-accent hover:bg-zinc-900/5 focus-visible:outline-2 dark:hover:bg-white/10',
              item.danger ? 'text-red-600 dark:text-red-400' : 'text-zinc-800 dark:text-zinc-200',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  )
}
