// Glue between files on disk and the import/export logic in `lib/transfer`.

import { nowIso } from '../lib/model/index.js'
import {
  backupFileName,
  createBackup,
  isBookmarksHtml,
  parseBookmarksHtml,
  readBackup,
} from '../lib/transfer/index.js'
import { appStore } from '../store/index.js'
import { downloadText } from './dom.js'
import { ui } from './ui.js'

const MAX_FILE_SIZE = 20 * 1024 * 1024

/** Downloads a backup of everything that is synced. */
export function exportBackup() {
  const now = nowIso()
  downloadText(backupFileName(now), createBackup(appStore.getState().doc, now))
}

/** Asks for a file and opens the import dialog with what it contains. */
export function chooseImportFile() {
  const input = Object.assign(document.createElement('input'), {
    type: 'file',
    accept: '.json,.html,.htm,application/json,text/html',
  })
  input.addEventListener('change', async () => {
    const file = input.files?.[0]
    if (file) ui.openDialog('import', await readImportFile(file))
  })
  input.click()
}

/**
 * Works out what a file is: a backup or browser bookmarks.
 * @param {File} file
 */
export async function readImportFile(file) {
  const fileName = file.name
  if (file.size > MAX_FILE_SIZE) {
    return { kind: 'error', fileName, issues: ['The file is too large (over 20 MB).'] }
  }
  const text = await file.text()
  if (isBookmarksHtml(text)) {
    const bookmarks = parseBookmarksHtml(text)
    if (bookmarks.folders.length === 0) {
      return { kind: 'error', fileName, issues: ['No links were found in this file.'] }
    }
    return { kind: 'bookmarks', fileName, bookmarks }
  }
  const result = readBackup(text)
  return result.ok
    ? { kind: 'backup', fileName, synced: result.value }
    : { kind: 'error', fileName, issues: result.issues }
}
