import { CURRENT_VERSION, DEFAULT_ADAPTER, PREFIX } from './constants.js'
import { createId, nowIso } from './ids.js'
import { createSettings } from './settings.js'

/**
 * New, empty document for a browser opening the app for the first time.
 * @param {{ now?: string, deviceName?: string }} [options]
 * @returns {import('./types.js').AppDocument}
 */
export function createDocument({ now = nowIso(), deviceName = '' } = {}) {
  return {
    version: CURRENT_VERSION,
    updatedAt: now,
    synced: createEmptySynced(),
    deviceLocal: createDeviceLocal({ deviceName }),
  }
}

/** @returns {import('./types.js').Synced} */
export function createEmptySynced() {
  return { spaces: [], folders: [], links: [], settings: createSettings() }
}

/**
 * @param {{ deviceName?: string }} [options]
 * @returns {import('./types.js').DeviceLocal}
 */
export function createDeviceLocal({ deviceName = '' } = {}) {
  return {
    deviceId: createId(PREFIX.device),
    deviceName,
    deviceTags: [],
    activeSpaceId: null,
    theme: 'system',
    recents: [],
    adapterConfigs: {},
  }
}

/**
 * @param {{ name: string, icon?: string, color?: string|null, adapter?: string, order?: number }} input
 * @param {string} [now]
 * @returns {import('./types.js').Space}
 */
export function createSpace(
  { name, icon = '', color = null, adapter = DEFAULT_ADAPTER, order = 0 },
  now = nowIso(),
) {
  return {
    id: createId(PREFIX.space),
    name,
    icon,
    color,
    adapter,
    order,
    updatedAt: now,
    deletedAt: null,
  }
}

/**
 * @param {{ spaceId: string, name: string, order?: number }} input
 * @param {string} [now]
 * @returns {import('./types.js').Folder}
 */
export function createFolder({ spaceId, name, order = 0 }, now = nowIso()) {
  return { id: createId(PREFIX.folder), spaceId, name, order, updatedAt: now, deletedAt: null }
}

/**
 * @param {{ folderId: string, url: string, title?: string, icon?: string, iconUrl?: string,
 *   tags?: string[], pinned?: boolean, pinOrder?: number, visibleOn?: import('./types.js').Visibility,
 *   order?: number }} input
 * @param {string} [now]
 * @returns {import('./types.js').Link}
 */
export function createLink(
  {
    folderId,
    url,
    title = '',
    icon = '',
    iconUrl = '',
    tags = [],
    pinned = false,
    pinOrder = 0,
    visibleOn = 'all',
    order = 0,
  },
  now = nowIso(),
) {
  return {
    id: createId(PREFIX.link),
    folderId,
    title,
    url,
    icon,
    iconUrl,
    tags,
    pinned,
    pinOrder,
    visibleOn,
    order,
    updatedAt: now,
    deletedAt: null,
  }
}
