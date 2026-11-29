import { useState } from 'preact/hooks'
import { APP_NAME, docsUrl } from '../app/config.js'
import { chooseImportFile } from '../app/transfer.js'
import { appStore } from '../store/index.js'
import { cx } from './cx.js'
import { Button, Field, hintClass, inputClass, linkClass } from './form.jsx'

/** First run: there are no spaces yet. */
export function Welcome() {
  const [name, setName] = useState('Personal')

  function submit(event) {
    event.preventDefault()
    const space = appStore.addSpace({ name: name.trim() || 'Personal' })
    appStore.addFolder({ spaceId: space.id, name: 'Links' })
    appStore.setActiveSpace(space.id)
  }

  return (
    <main class="flex min-h-dvh items-center justify-center p-6">
      <form
        onSubmit={submit}
        class="w-full max-w-md space-y-5 rounded-3xl border border-zinc-200 bg-white/90 p-8 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90"
      >
        <div class="space-y-2">
          <h1 class="text-2xl font-semibold">Welcome to {APP_NAME}</h1>
          <p class="text-sm text-zinc-600 dark:text-zinc-400">
            Your links, grouped in spaces and folders. Everything is saved in this browser; nothing
            is sent anywhere.
          </p>
        </div>
        <Field
          label="Name your first space"
          hint="For example Personal, Work or Study. You can add more later."
        >
          <input
            class={inputClass}
            value={name}
            onInput={(event) => setName(event.currentTarget.value)}
            autofocus
          />
        </Field>
        <Button variant="primary" type="submit" class="w-full">
          Get started
        </Button>
        <p class="text-center text-sm text-zinc-500 dark:text-zinc-400">
          Or{' '}
          <button type="button" class={linkClass} onClick={chooseImportFile}>
            import a backup or your browser bookmarks
          </button>
        </p>
        <p class={cx(hintClass, 'text-center')}>
          <a
            href={docsUrl('02-new-tab.md')}
            target="_blank"
            rel="noopener noreferrer"
            class="underline-offset-2 hover:underline"
          >
            How to open it as your home page or new tab
          </a>
        </p>
      </form>
    </main>
  )
}
