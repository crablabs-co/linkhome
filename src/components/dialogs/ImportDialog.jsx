// Import a backup (merge or replace) or bookmarks exported from a browser.
// The file was already read and checked by `readImportFile`.

import { useState } from 'preact/hooks'
import { plural } from '../../app/format.js'
import { exportBackup } from '../../app/transfer.js'
import { ui } from '../../app/ui.js'
import { selectSpaces } from '../../lib/model/index.js'
import { countSynced } from '../../lib/transfer/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { cx } from '../cx.js'
import { Dialog, DialogActions } from '../Dialog.jsx'
import {
  Button,
  Field,
  IssueList,
  Segmented,
  Toggle,
  hintClass,
  inputClass,
  linkClass,
} from '../form.jsx'

const NEW_SPACE = ''

const TITLES = {
  backup: 'Import a backup',
  bookmarks: 'Import bookmarks',
  error: 'This file cannot be imported',
}

/** Props come from `readImportFile`: `synced`, `bookmarks` or `issues`, depending on `kind`. */
export function ImportDialog({ id, kind, fileName, synced, bookmarks, issues }) {
  const [summary, setSummary] = useState(/** @type {string|null} */ (null))

  let content = <ImportError id={id} issues={issues} />
  if (summary) {
    content = <Done id={id} summary={summary} />
  } else if (kind === 'backup') {
    content = <BackupImport id={id} synced={synced} onDone={setSummary} />
  } else if (kind === 'bookmarks') {
    content = <BookmarksImport id={id} bookmarks={bookmarks} onDone={setSummary} />
  }

  return (
    <Dialog id={id} title={TITLES[kind]}>
      <p class={cx(hintClass, 'mb-4 truncate')}>{fileName}</p>
      {content}
    </Dialog>
  )
}

function BackupImport({ id, synced, onDone }) {
  const [mode, setMode] = useState(/** @type {'merge'|'replace'} */ ('merge'))
  const counts = countSynced(synced)

  function submit() {
    appStore.importBackup(synced, mode)
    onDone(
      mode === 'merge'
        ? 'The backup was added to your links.'
        : 'Your links were replaced with the backup.',
    )
  }

  return (
    <div class="space-y-4">
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        It has {plural(counts.spaces, 'space')}, {plural(counts.folders, 'folder')} and{' '}
        {plural(counts.links, 'link')}, plus its appearance settings.
      </p>
      <Field label="How to import it" group>
        <Segmented
          label="How to import it"
          value={mode}
          options={[
            { value: 'merge', label: 'Add to what I have' },
            { value: 'replace', label: 'Replace everything' },
          ]}
          onChange={setMode}
        />
      </Field>
      <p class={hintClass}>
        {mode === 'merge'
          ? 'Nothing is deleted. Items in both keep the version changed last.'
          : 'Spaces, folders and links that are not in the backup are deleted, and its appearance settings are applied. Device settings stay as they are.'}
      </p>
      {mode === 'replace' && (
        <p class={hintClass}>
          Want a way back?{' '}
          <button type="button" class={linkClass} onClick={exportBackup}>
            Download a backup of what you have now
          </button>{' '}
          first.
        </p>
      )}
      <DialogActions id={id}>
        <Button variant={mode === 'replace' ? 'danger' : 'primary'} onClick={submit}>
          {mode === 'replace' ? 'Replace everything' : 'Import'}
        </Button>
      </DialogActions>
    </div>
  )
}

function BookmarksImport({ id, bookmarks, onDone }) {
  // Select the stored object and derive from it: a selector that builds a new
  // array on every call would re-render forever.
  const synced = useAppState((state) => state.doc.synced)
  const spaces = selectSpaces(synced)
  const [spaceId, setSpaceId] = useState(NEW_SPACE)
  const [spaceName, setSpaceName] = useState('Bookmarks')
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const links = bookmarks.folders.reduce((sum, folder) => sum + folder.links.length, 0)
  const nested = bookmarks.folders.some((folder) => folder.name.includes(' / '))

  function submit(event) {
    event.preventDefault()
    const result = appStore.importBookmarks(bookmarks, {
      spaceId: spaceId || null,
      spaceName,
      skipDuplicates,
    })
    const parts = [
      result.links
        ? `Added ${plural(result.links, 'link')}${result.folders ? ` in ${plural(result.folders, 'new folder')}` : ''}.`
        : 'No links were added.',
    ]
    if (result.duplicates) {
      parts.push(`${plural(result.duplicates, 'link')} you already had were skipped.`)
    }
    onDone(parts.join(' '))
  }

  return (
    <form class="space-y-4" onSubmit={submit}>
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        Found {plural(links, 'link')} in {plural(bookmarks.folders.length, 'folder')}.
        {nested &&
          ' Folders inside folders become one folder each, named by their path, like “Dev / Tools”.'}
        {bookmarks.skipped > 0 &&
          ` ${plural(bookmarks.skipped, 'bookmark')} will be left out: bookmarklets and history queries only work inside the browser.`}
      </p>
      <Field label="Put them in">
        <select
          class={inputClass}
          value={spaceId}
          onChange={(event) => setSpaceId(event.currentTarget.value)}
        >
          <option value={NEW_SPACE}>A new space</option>
          {spaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.icon ? `${space.icon} ${space.name}` : space.name}
            </option>
          ))}
        </select>
      </Field>
      {spaceId === NEW_SPACE ? (
        <Field label="Name of the new space">
          <input
            class={inputClass}
            value={spaceName}
            required
            onInput={(event) => setSpaceName(event.currentTarget.value)}
          />
        </Field>
      ) : (
        <p class={hintClass}>Links go into folders with the same name when that space has them.</p>
      )}
      <Toggle
        label="Skip links I already have"
        hint="Compared by address, in every space."
        checked={skipDuplicates}
        onChange={setSkipDuplicates}
      />
      <DialogActions id={id}>
        <Button variant="primary" type="submit">
          Import {plural(links, 'link')}
        </Button>
      </DialogActions>
    </form>
  )
}

function ImportError({ id, issues }) {
  return (
    <div class="space-y-4">
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        Use a backup downloaded from this page, or bookmarks exported from your browser as HTML.
        Nothing was changed.
      </p>
      <IssueList issues={issues.slice(0, 20)} />
      <div class="flex justify-end">
        <Button onClick={() => ui.closeDialog(id)} autofocus>
          Close
        </Button>
      </div>
    </div>
  )
}

function Done({ id, summary }) {
  return (
    <div class="space-y-4">
      <p class="text-sm" role="status">
        {summary}
      </p>
      <div class="flex justify-end">
        <Button variant="primary" onClick={() => ui.closeDialog(id)} autofocus>
          Done
        </Button>
      </div>
    </div>
  )
}
