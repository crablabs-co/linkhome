import { isMac } from '../../app/dom.js'
import { Dialog } from '../Dialog.jsx'

const mod = isMac ? '⌘' : 'Ctrl'

const SHORTCUTS = [
  [[`${mod} K`, '/'], 'Search links or the web'],
  [['↑', '↓', 'Enter'], 'Move through results and open one'],
  [[`${mod} Enter`], 'Open the result in a new tab'],
  [['1–9'], 'Switch to space 1 to 9'],
  [['N'], 'Add a link'],
  [[`${mod} V`], 'Paste an address anywhere to add it'],
  [['Space'], 'Pick up a focused link or folder; arrows move it, Space drops it'],
  [['?'], 'Show this list'],
  [['Esc'], 'Close dialogs and menus, clear the search'],
]

export function ShortcutsDialog({ id }) {
  return (
    <Dialog id={id} title="Keyboard shortcuts">
      <dl class="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
        {SHORTCUTS.map(([keys, description]) => (
          <div key={description} class="flex items-center justify-between gap-4 py-2">
            <dt class="text-zinc-600 dark:text-zinc-400">{description}</dt>
            <dd class="flex shrink-0 gap-1">
              {keys.map((key) => (
                <kbd
                  key={key}
                  class="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-sans text-xs dark:border-zinc-700 dark:bg-zinc-800"
                >
                  {key}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  )
}
