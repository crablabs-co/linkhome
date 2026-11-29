// Merging two copies of `synced` (for example, this browser and a remote one).
//
// Rules:
// - Each item is compared by id; the most recent `updatedAt` wins.
// - A deletion is just another change: deleting sets `deletedAt` and bumps
//   `updatedAt`, so a deleted item does not come back to life because the
//   other copy still has it. If the other copy edited it *after* the
//   deletion, the edit wins.
// - Tie on `updatedAt`: the deletion wins; otherwise a fixed comparison of
//   the content decides. This way merging A with B gives the same result as
//   B with A.
// - Since the collections are flat, moving a link to another folder just
//   changes its `folderId`: it never shows up duplicated.
// - `settings` is a single record: the most recent one wins as a whole.

/**
 * @template {{ updatedAt: string, deletedAt?: string|null }} T
 * @param {T} a
 * @param {T} b
 * @returns {T} The winning version.
 */
export function pickWinner(a, b) {
  const timeA = Date.parse(a.updatedAt)
  const timeB = Date.parse(b.updatedAt)
  if (timeA !== timeB) return timeA > timeB ? a : b
  if (Boolean(a.deletedAt) !== Boolean(b.deletedAt)) return a.deletedAt ? a : b
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b
}

/**
 * Merges two lists by id. If the result equals `local`, it returns the same
 * reference so the caller can tell nothing changed.
 * @template {{ id: string, updatedAt: string, deletedAt: string|null }} T
 * @param {T[]} local
 * @param {T[]} remote
 * @returns {T[]}
 */
export function mergeCollection(local, remote) {
  const remoteById = new Map(remote.map((item) => [item.id, item]))
  let changed = false

  const merged = local.map((item) => {
    const other = remoteById.get(item.id)
    if (!other) return item
    remoteById.delete(item.id)
    const winner = pickWinner(item, other)
    if (winner !== item) changed = true
    return winner
  })

  // Items that only exist remotely are appended (the visible order comes from `order`).
  for (const item of remoteById.values()) {
    merged.push(item)
    changed = true
  }
  return changed ? merged : local
}

/**
 * @param {import('../model/types.js').Synced} local
 * @param {import('../model/types.js').Synced} remote
 * @returns {import('../model/types.js').Synced} `local` if nothing changed.
 */
export function mergeSynced(local, remote) {
  const spaces = mergeCollection(local.spaces, remote.spaces)
  const folders = mergeCollection(local.folders, remote.folders)
  const links = mergeCollection(local.links, remote.links)
  const settings = pickWinner(local.settings, remote.settings)
  const unchanged =
    spaces === local.spaces &&
    folders === local.folders &&
    links === local.links &&
    (settings === local.settings || sameJson(settings, local.settings))
  if (unchanged) return local
  return { spaces, folders, links, settings }
}

/**
 * Tells whether two copies of `synced` have the same content, regardless of
 * list order. Used to avoid rewriting what is already saved.
 * @param {import('../model/types.js').Synced} a
 * @param {import('../model/types.js').Synced} b
 * @returns {boolean}
 */
export function isSameSynced(a, b) {
  return (
    sameCollection(a.spaces, b.spaces) &&
    sameCollection(a.folders, b.folders) &&
    sameCollection(a.links, b.links) &&
    sameJson(a.settings, b.settings)
  )
}

function sameJson(a, b) {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

function sameCollection(a, b) {
  if (a.length !== b.length) return false
  const byId = new Map(b.map((item) => [item.id, item]))
  return a.every((item) => {
    const other = byId.get(item.id)
    return other !== undefined && (other === item || JSON.stringify(other) === JSON.stringify(item))
  })
}
