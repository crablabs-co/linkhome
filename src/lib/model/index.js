import { migrate } from './migrations.js'
import { validateDocument, validateSyncedEnvelope } from './schema.js'

export * from './constants.js'
export * from './defaults.js'
export * from './ids.js'
export * from './selectors.js'
export * from './settings.js'
export { cleanTitle } from './title.js'
export * from './url.js'
export { migrate, migrations } from './migrations.js'
export { validateDocument, validateSyncedEnvelope } from './schema.js'

/**
 * Migrates and validates a full document (the one the local adapter saves).
 * @param {unknown} raw
 * @returns {import('./types.js').Result<import('./types.js').AppDocument>}
 */
export function parseDocument(raw) {
  const migrated = migrate(raw)
  return migrated.ok ? validateDocument(migrated.value) : migrated
}

/**
 * Migrates and validates what comes from a remote adapter or an imported file.
 * @param {unknown} raw
 * @returns {import('./types.js').Result<import('./types.js').SyncedEnvelope>}
 */
export function parseSyncedEnvelope(raw) {
  const migrated = migrate(raw)
  return migrated.ok ? validateSyncedEnvelope(migrated.value) : migrated
}

/**
 * What is sent to a remote adapter: `deviceLocal` never leaves the browser.
 * @param {import('./types.js').AppDocument} doc
 * @returns {import('./types.js').SyncedEnvelope}
 */
export function toSyncedEnvelope(doc) {
  return { version: doc.version, updatedAt: doc.updatedAt, synced: doc.synced }
}
