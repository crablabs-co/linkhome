// Pure queries over the document. They never create or modify data.

import { deviceTag } from './ids.js'

/**
 * @template {{ deletedAt: string|null }} T
 * @param {T[]} items
 * @returns {T[]}
 */
export function live(items) {
  return items.filter((item) => !item.deletedAt)
}

/**
 * @template {{ order: number }} T
 * @param {T[]} items
 * @returns {T[]}
 */
export function byOrder(items) {
  return [...items].sort((a, b) => a.order - b.order)
}

/**
 * Tags of this device, including the implicit `device:<deviceId>`.
 * @param {import('./types.js').DeviceLocal} deviceLocal
 * @returns {string[]}
 */
export function deviceTagsOf(deviceLocal) {
  return [...deviceLocal.deviceTags, deviceTag(deviceLocal.deviceId)]
}

/**
 * @param {import('./types.js').Link} link
 * @param {import('./types.js').DeviceLocal} deviceLocal
 * @returns {boolean}
 */
export function isVisibleOnDevice(link, deviceLocal) {
  if (link.visibleOn === 'all') return true
  const tags = deviceTagsOf(deviceLocal)
  return link.visibleOn.some((tag) => tags.includes(tag))
}

/**
 * @param {import('./types.js').Synced} synced
 * @returns {import('./types.js').Space[]}
 */
export function selectSpaces(synced) {
  return byOrder(live(synced.spaces))
}

/**
 * @param {import('./types.js').Synced} synced
 * @param {string} spaceId
 * @returns {import('./types.js').Folder[]}
 */
export function selectFolders(synced, spaceId) {
  return byOrder(live(synced.folders).filter((folder) => folder.spaceId === spaceId))
}

/**
 * Links in a folder that this device can see.
 * @param {import('./types.js').AppDocument} doc
 * @param {string} folderId
 * @returns {import('./types.js').Link[]}
 */
export function selectLinks(doc, folderId) {
  return byOrder(
    live(doc.synced.links).filter(
      (link) => link.folderId === folderId && isVisibleOnDevice(link, doc.deviceLocal),
    ),
  )
}

/**
 * Active space on this device; if the saved one no longer exists, the first one.
 * @param {import('./types.js').AppDocument} doc
 * @returns {string|null}
 */
export function selectActiveSpaceId(doc) {
  const spaces = selectSpaces(doc.synced)
  const active = spaces.find((space) => space.id === doc.deviceLocal.activeSpaceId)
  return (active ?? spaces[0])?.id ?? null
}

/**
 * Pinned links of a space that this device can see, in grid order.
 * @param {import('./types.js').AppDocument} doc
 * @param {string} spaceId
 * @returns {import('./types.js').Link[]}
 */
export function selectPinnedLinks(doc, spaceId) {
  const folderIds = new Set(selectFolders(doc.synced, spaceId).map((folder) => folder.id))
  return live(doc.synced.links)
    .filter(
      (link) =>
        link.pinned && folderIds.has(link.folderId) && isVisibleOnDevice(link, doc.deviceLocal),
    )
    .sort((a, b) => a.pinOrder - b.pinOrder || a.order - b.order)
}

/**
 * Every link this device can see, in any space, with its folder and space.
 * Links whose folder or space no longer exists are left out.
 * @param {import('./types.js').AppDocument} doc
 * @returns {{ link: import('./types.js').Link, folder: import('./types.js').Folder,
 *   space: import('./types.js').Space }[]}
 */
export function selectVisibleEntries(doc) {
  const spaces = new Map(live(doc.synced.spaces).map((space) => [space.id, space]))
  const folders = new Map(live(doc.synced.folders).map((folder) => [folder.id, folder]))
  const entries = []
  for (const link of live(doc.synced.links)) {
    const folder = folders.get(link.folderId)
    const space = folder && spaces.get(folder.spaceId)
    if (space && isVisibleOnDevice(link, doc.deviceLocal)) entries.push({ link, folder, space })
  }
  return entries
}

/**
 * Tags used by live links, sorted alphabetically.
 * @param {import('./types.js').Synced} synced
 * @returns {string[]}
 */
export function selectAllTags(synced) {
  const tags = new Set(live(synced.links).flatMap((link) => link.tags))
  return [...tags].sort((a, b) => a.localeCompare(b))
}

/**
 * Device tags used in link visibility (without the implicit `device:` ones)
 * plus this device's own tags.
 * @param {import('./types.js').AppDocument} doc
 * @returns {string[]}
 */
export function selectKnownDeviceTags(doc) {
  const tags = new Set(doc.deviceLocal.deviceTags)
  for (const link of live(doc.synced.links)) {
    if (link.visibleOn === 'all') continue
    for (const tag of link.visibleOn) if (!tag.startsWith('device:')) tags.add(tag)
  }
  return [...tags].sort((a, b) => a.localeCompare(b))
}
