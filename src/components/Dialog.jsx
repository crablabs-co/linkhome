// Wrapper around the native <dialog>: focus trap, Escape and the backdrop come
// from the browser. Closing (Escape, backdrop, the X) tells the UI store.

import { useEffect, useId, useRef } from 'preact/hooks'
import { ui } from '../app/ui.js'
import { cx } from './cx.js'
import { Button, IconButton } from './form.jsx'
import { XIcon } from './icons.jsx'

/**
 * @param {{ id: number, title: string, side?: boolean, children: any, class?: string }} props
 *   `side` opens it as a panel on the right.
 */
export function Dialog({ id, title, side = false, children, class: className }) {
  const ref = useRef(/** @type {HTMLDialogElement|null} */ (null))
  const pressedOnBackdropRef = useRef(false)
  const titleId = useId()

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => ui.closeDialog(id)}
      onMouseDown={(event) => {
        pressedOnBackdropRef.current = event.target === ref.current
      }}
      onClick={(event) => {
        // Only a click that starts and ends on the backdrop closes it.
        if (pressedOnBackdropRef.current && event.target === ref.current) ref.current.close()
      }}
      class={cx(
        'border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100',
        // The side panel keeps the page visible, so changes can be seen live.
        side
          ? 'my-0 mr-0 ml-auto h-dvh max-h-none w-[min(26rem,100%)] border-l backdrop:bg-black/10'
          : 'm-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border backdrop:bg-black/40 backdrop:backdrop-blur-[2px]',
        className,
      )}
    >
      <div class={cx('flex flex-col', side && 'h-full')}>
        <header class="flex items-center gap-2 px-5 pt-4 pb-2">
          <h2 id={titleId} class="flex-1 text-base font-semibold">
            {title}
          </h2>
          <IconButton label="Close" onClick={() => ref.current?.close()}>
            <XIcon />
          </IconButton>
        </header>
        <div class={cx('px-5 pb-5', side && 'flex-1 overflow-y-auto')}>{children}</div>
      </div>
    </dialog>
  )
}

/** Footer of a dialog: Cancel, then the given buttons. */
export function DialogActions({ id, children }) {
  return (
    <div class="flex justify-end gap-2 pt-1">
      <Button variant="ghost" onClick={() => ui.closeDialog(id)}>
        Cancel
      </Button>
      {children}
    </div>
  )
}
