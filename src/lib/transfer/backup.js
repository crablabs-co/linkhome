// Backups: the JSON file people download and import again, here or in another
// browser. It holds `synced` only; what belongs to this browser (device name,
// theme, adapter credentials) never goes into the file.

import { mergeSynced } from '../merge/index.js'
import { APP_ID, CURRENT_VERSION, live, parseSyncedEnvelope } from '../model/index.js'

/**
 * JSON text of a backup. It keeps the marks of deleted items, like sync does:
 * without them, importing it with "add" into a browser that still has a link
 * you deleted would bring that link back.
 * @param {import('../model/types.js').AppDocument} doc
 * @param {string} now
 * @returns {string}
 */
export function createBackup(doc, now) {
  const backup = {
    app: APP_ID,
    exportedAt: now,
    version: CURRENT_VERSION,
    updatedAt: doc.updatedAt,
    synced: doc.synced,
  }
  return `${JSON.stringify(backup, null, 2)}\n`
}

/** File name of a backup, for example `linkhome-2026-11-28.json`. */
export function backupFileName(now) {
  return `${APP_ID}-${now.slice(0, 10)}.json`
}

/**
 * Reads the text of a backup file.
 * @param {string} text
 * @returns {import('../model/types.js').Result<import('../model/types.js').Synced>}
 */
export function readBackup(text) {
  let raw
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, issues: ['The file is not valid JSON.'] }
  }
  const result = parseSyncedEnvelope(raw)
  return result.ok ? { ok: true, value: result.value.synced } : result
}

/**
 * Counts what is in a `synced`, ignoring deleted items.
 * @param {import('../model/types.js').Synced} synced
 */
export function countSynced(synced) {
  return {
    spaces: live(synced.spaces).length,
    folders: live(synced.folders).length,
    links: live(synced.links).length,
  }
}

/**
 * Adds a backup to what is already here. For items in both, the most
 * recently changed version wins, the same rule as sync.
 * @param {import('../model/types.js').Synced} local
 * @param {import('../model/types.js').Synced} imported
 */
export function mergeBackup(local, imported) {
  return mergeSynced(local, imported)
}

/**
 * Makes the backup the whole content. Current items that are not in the
 * backup are marked as deleted (not dropped), and everything in the backup is
 * stamped with `now`, so the result also wins when it later syncs with copies
 * that still have the old content.
 * @param {import('../model/types.js').Synced} local
 * @param {import('../model/types.js').Synced} imported
 * @param {string} now
 * @returns {import('../model/types.js').Synced}
 */
export function replaceWithBackup(local, imported, now) {
  const replace = (current, incoming) => {
    const incomingIds = new Set(incoming.map((item) => item.id))
    const removed = current
      .filter((item) => !incomingIds.has(item.id))
      .map((item) => (item.deletedAt ? item : { ...item, deletedAt: now, updatedAt: now }))
    return [...incoming.map((item) => ({ ...item, updatedAt: now })), ...removed]
  }
  return {
    spaces: replace(local.spaces, imported.spaces),
    folders: replace(local.folders, imported.folders),
    links: replace(local.links, imported.links),
    settings: { ...imported.settings, updatedAt: now },
  }
}
