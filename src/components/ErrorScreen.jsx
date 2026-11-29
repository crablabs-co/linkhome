import { useState } from 'preact/hooks'
import { downloadText } from '../app/dom.js'
import { LOCAL_STORAGE_KEY } from '../lib/storage/index.js'
import { appStore } from '../store/index.js'
import { Button, IssueList } from './form.jsx'

/** The saved data could not be read. It is kept as is until the user decides. */
export function ErrorScreen({ issues }) {
  const [confirming, setConfirming] = useState(false)
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY)

  return (
    <main class="flex min-h-dvh items-center justify-center p-6">
      <div class="w-full max-w-lg space-y-4 rounded-3xl border border-red-200 bg-white p-8 shadow-sm dark:border-red-900/60 dark:bg-zinc-900">
        <h1 class="text-xl font-semibold">Your saved data could not be read</h1>
        <p class="text-sm text-zinc-600 dark:text-zinc-400">
          Nothing has been changed or deleted. Download a copy before trying anything else.
        </p>
        <IssueList issues={issues} />
        <div class="flex flex-wrap gap-2">
          {saved && (
            <Button
              variant="primary"
              onClick={() => downloadText('linkhome-recovered.json', saved)}
            >
              Download saved data
            </Button>
          )}
          <Button onClick={() => location.reload()}>Try again</Button>
          {confirming ? (
            <Button variant="danger" onClick={() => appStore.resetDocument()}>
              Yes, delete everything and start over
            </Button>
          ) : (
            <Button variant="dangerGhost" onClick={() => setConfirming(true)}>
              Start over…
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}
