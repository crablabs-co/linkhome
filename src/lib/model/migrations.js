import { CURRENT_VERSION } from './constants.js'
import { isPlainObject } from './guards.js'

/**
 * One function per version change: the key is the source version and the
 * function returns the document at the next version. It must accept both the
 * full document and a `SyncedEnvelope` (without `deviceLocal`).
 *
 * Example for when v2 exists:
 *   1: (doc) => ({ ...doc, version: 2, synced: { ...doc.synced, notes: [] } }),
 *
 * @type {Record<number, (doc: any) => any>}
 */
export const migrations = {}

/**
 * Brings a document that was read (from localStorage, a file or an adapter) up
 * to the current version. It does not validate the content; `schema.js` does
 * that afterwards.
 *
 * @param {unknown} raw
 * @param {{ steps?: Record<number, (doc: any) => any>, target?: number }} [options]
 * @returns {import('./types.js').Result<any>}
 */
export function migrate(raw, { steps = migrations, target = CURRENT_VERSION } = {}) {
  if (!isPlainObject(raw)) return failure('document: must be a JSON object')

  let version = raw.version
  if (!Number.isInteger(version) || version < 1) {
    return failure('version: must be an integer greater than or equal to 1')
  }
  if (version > target) {
    return failure(
      `version: the document is from a newer version (v${version}) than this app (v${target}); update the app`,
    )
  }

  let doc = raw
  while (version < target) {
    const step = steps[version]
    if (!step)
      return failure(`version: the migration from v${version} to v${version + 1} is missing`)
    doc = step(doc)
    if (!isPlainObject(doc) || doc.version !== version + 1) {
      return failure(
        `version: the migration from v${version} did not return a v${version + 1} document`,
      )
    }
    version = doc.version
  }
  return { ok: true, value: doc }
}

/** @param {string} issue */
function failure(issue) {
  return /** @type {const} */ ({ ok: false, issues: [issue] })
}
