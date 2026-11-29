import { useEffect, useMemo } from 'preact/hooks'
import { Background } from '../components/Background.jsx'
import { DialogHost } from '../components/DialogHost.jsx'
import { ErrorScreen } from '../components/ErrorScreen.jsx'
import { FolderBoard } from '../components/FolderBoard.jsx'
import { IconButton } from '../components/form.jsx'
import { KeyboardIcon, PlusIcon, SlidersIcon } from '../components/icons.jsx'
import { PinnedGrid } from '../components/PinnedGrid.jsx'
import { SearchBox } from '../components/SearchBox.jsx'
import { SpaceTabs } from '../components/SpaceTabs.jsx'
import { Welcome } from '../components/Welcome.jsx'
import { live, selectActiveSpaceId, selectSpaces } from '../lib/model/index.js'
import { requestPersistentStorage } from '../lib/storage/index.js'
import { useAppState } from '../store/index.js'
import { ui, useUi } from './ui.js'
import { useAppearance } from './useAppearance.js'
import { useGlobalKeys } from './useGlobalKeys.js'

export default function App() {
  const status = useAppState((state) => state.status)
  const doc = useAppState((state) => state.doc)
  const issues = useAppState((state) => state.issues)
  const saveError = useAppState((state) => state.saveError)
  const dark = useAppearance(doc?.synced.settings, doc?.deviceLocal.theme)
  useGlobalKeys()

  // Ask the browser not to evict the data once there is something worth keeping.
  const hasLinks = doc ? live(doc.synced.links).length > 0 : false
  useEffect(() => {
    if (hasLinks) requestPersistentStorage()
  }, [hasLinks])

  if (status === 'error') return <ErrorScreen issues={issues} />
  if (status !== 'ready' || !doc) return null

  return (
    <>
      <Background settings={doc.synced.settings} dark={dark} />
      {saveError && (
        <div
          role="alert"
          class="sticky top-0 z-40 bg-red-600 px-4 py-2 text-center text-sm text-white"
        >
          Your last change could not be saved: {saveError}
        </div>
      )}
      <Home doc={doc} />
      <DialogHost />
    </>
  )
}

function Home({ doc }) {
  const spaces = useMemo(() => selectSpaces(doc.synced), [doc.synced])
  const activeSpaceId = selectActiveSpaceId(doc)
  const settings = doc.synced.settings
  const searchOpen = useUi((state) => state.searchOpen)

  if (spaces.length === 0) return <Welcome />

  return (
    <div class="mx-auto flex min-h-dvh w-full max-w-7xl flex-col gap-6 px-4 pt-4 pb-12 sm:px-6 compact:gap-4">
      <header class="flex justify-end gap-1">
        <IconButton label="Add link (N)" onClick={() => ui.openDialog('link')}>
          <PlusIcon />
        </IconButton>
        <IconButton label="Keyboard shortcuts (?)" onClick={() => ui.openDialog('shortcuts')}>
          <KeyboardIcon />
        </IconButton>
        <IconButton label="Customize" onClick={() => ui.openDialog('customize')}>
          <SlidersIcon />
        </IconButton>
      </header>
      <main class="flex flex-col gap-6 compact:gap-4">
        {(settings.showSearch || searchOpen) && (
          <div class="pt-[6vh] compact:pt-[3vh]">
            <SearchBox doc={doc} settings={settings} activeSpaceId={activeSpaceId} />
          </div>
        )}
        {settings.showPinned && activeSpaceId && (
          <PinnedGrid doc={doc} spaceId={activeSpaceId} settings={settings} />
        )}
        <SpaceTabs spaces={spaces} activeSpaceId={activeSpaceId} />
        {activeSpaceId && <FolderBoard doc={doc} spaceId={activeSpaceId} settings={settings} />}
      </main>
    </div>
  )
}
