// Small form building blocks shared by the dialogs.

import { useState } from 'preact/hooks'
import { cx } from './cx.js'

export const labelClass = 'block text-sm font-medium text-zinc-700 dark:text-zinc-300'
export const hintClass = 'block text-xs text-zinc-500 dark:text-zinc-400'
export const linkClass =
  'font-medium text-accent underline-offset-2 outline-accent hover:underline focus-visible:outline-2'

export const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-accent focus:ring-2 focus:ring-accent/25 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100'

/**
 * Label, control and hint. `group` renders a <div> instead of a <label>, for
 * controls that label themselves (radio groups).
 * @param {{ label: string, hint?: any, children: any, class?: string, group?: boolean }} props
 */
export function Field({ label, hint, children, class: className, group = false }) {
  const Tag = group ? 'div' : 'label'
  return (
    <Tag class={cx('block space-y-1.5', className)}>
      <span class={labelClass}>{label}</span>
      {children}
      {hint && <span class={hintClass}>{hint}</span>}
    </Tag>
  )
}

const buttonVariants = {
  primary: 'bg-accent text-white hover:brightness-110',
  secondary:
    'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800',
  ghost: 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/10',
  danger: 'bg-red-600 text-white hover:bg-red-500',
  dangerGhost: 'text-red-600 hover:bg-red-600/10 dark:text-red-400',
}

/** @param {{ variant?: keyof typeof buttonVariants, class?: string } & Record<string, any>} props */
export function Button({ variant = 'secondary', class: className, type = 'button', ...props }) {
  return (
    <button
      type={type}
      class={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium outline-accent transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50',
        buttonVariants[variant],
        className,
      )}
      {...props}
    />
  )
}

export const iconButtonClass =
  'inline-flex shrink-0 items-center justify-center rounded-lg text-zinc-500 transition outline-accent hover:bg-zinc-900/5 hover:text-zinc-900 focus-visible:outline-2 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100'

/**
 * Icon-only button; `label` is read by screen readers and shown as a tooltip.
 * `size` is a separate prop because two size classes in `class` would clash.
 */
export function IconButton({ label, size = 'size-8', class: className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      class={cx(iconButtonClass, size, className)}
      {...props}
    >
      {children}
    </button>
  )
}

/**
 * Row of mutually exclusive options.
 * @param {{ label: string, value: string, options: { value: string, label: string }[],
 *   onChange: (value: string) => void }} props
 */
export function Segmented({ label, value, options, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      class="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          class={cx(
            'flex-1 rounded-md px-2 py-1.5 text-sm outline-accent transition focus-visible:outline-2',
            value === option.value
              ? 'bg-white font-medium text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/**
 * Color swatches.
 * @param {{ label: string, value: string|null, colors: Record<string, string>,
 *   onChange: (key: string|null) => void, allowNone?: boolean }} props
 */
export function Swatches({ label, value, colors, onChange, allowNone = false }) {
  const swatch =
    'size-7 rounded-full ring-offset-2 ring-offset-white outline-accent transition focus-visible:outline-2 dark:ring-offset-zinc-900'
  return (
    <div role="radiogroup" aria-label={label} class="flex flex-wrap gap-2">
      {allowNone && (
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          aria-label="None"
          title="None"
          onClick={() => onChange(null)}
          class={cx(
            swatch,
            'border border-dashed border-zinc-400',
            value === null && 'ring-2 ring-zinc-500',
          )}
        />
      )}
      {Object.entries(colors).map(([key, color]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={capitalize(key)}
          title={capitalize(key)}
          onClick={() => onChange(key)}
          class={cx(swatch, value === key && 'ring-2 ring-zinc-500')}
          style={{ background: color }}
        />
      ))}
    </div>
  )
}

/** Checkbox with its label to the right. */
export function Toggle({ label, hint, checked, onChange }) {
  return (
    <label class="flex items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        class="mt-0.5 size-4 accent-accent"
      />
      <span>
        <span class="block text-sm text-zinc-800 dark:text-zinc-200">{label}</span>
        {hint && <span class={hintClass}>{hint}</span>}
      </span>
    </label>
  )
}

/** Text input saved when it loses focus or Enter is pressed, not on every key. */
export function LazyInput({ value, onCommit, ...props }) {
  const [draft, setDraft] = useState(value)
  const [lastValue, setLastValue] = useState(value)
  // Show the new value when it changes from outside (another tab, an import).
  if (value !== lastValue) {
    setLastValue(value)
    setDraft(value)
  }
  const commit = () => {
    if (draft !== value) onCommit(draft)
  }
  return (
    <input
      class={inputClass}
      value={draft}
      onInput={(event) => setDraft(event.currentTarget.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        commit()
      }}
      {...props}
    />
  )
}

export function ErrorText({ children }) {
  if (!children) return null
  return (
    <p role="alert" class="text-sm text-red-600 dark:text-red-400">
      {children}
    </p>
  )
}

/** Scrollable list of problems found in a file. */
export function IssueList({ issues }) {
  return (
    <ul class="max-h-40 list-disc space-y-1 overflow-y-auto rounded-lg bg-zinc-50 py-2 pr-2 pl-7 font-mono text-xs dark:bg-zinc-950">
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  )
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)
