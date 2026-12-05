// Dependency-free document validation (instead of zod, to keep the bundle
// minimal). Each reader validates one field, fills in optional ones with their
// default value and drops unknown fields, so whatever enters the app always
// has the same shape.

import { CURRENT_VERSION, DEFAULT_ADAPTER, MAX_RECENTS, PREFIX, THEMES } from './constants.js'
import { isIsoDate, isPlainObject } from './guards.js'
import { normalizeSettings } from './settings.js'
import { cleanIconUrl, isSafeUrl } from './url.js'

/**
 * Validates a full document (localStorage) that is already at the current version.
 * @param {unknown} input
 * @returns {import('./types.js').Result<import('./types.js').AppDocument>}
 */
export function validateDocument(input) {
  const ctx = createContext()
  if (!isPlainObject(input)) return { ok: false, issues: ['document: must be a JSON object'] }
  const header = readHeader(ctx, input)
  const synced = readSynced(ctx, 'synced', input.synced)
  const deviceLocal = readDeviceLocal(ctx, 'deviceLocal', input.deviceLocal)
  return ctx.result({ ...header, synced, deviceLocal })
}

/**
 * Validates what comes from a remote adapter or an imported file.
 * If it carries `deviceLocal` (a full export), it is ignored: another
 * device's data never replaces this one's.
 * @param {unknown} input
 * @returns {import('./types.js').Result<import('./types.js').SyncedEnvelope>}
 */
export function validateSyncedEnvelope(input) {
  const ctx = createContext()
  if (!isPlainObject(input)) return { ok: false, issues: ['document: must be a JSON object'] }
  const header = readHeader(ctx, input)
  const synced = readSynced(ctx, 'synced', input.synced)
  return ctx.result({ ...header, synced })
}

// --- Document parts ---------------------------------------------------

function readHeader(ctx, input) {
  if (input.version !== CURRENT_VERSION) {
    ctx.fail('version', `must be ${CURRENT_VERSION} (migrate the document before validating it)`)
  }
  return { version: CURRENT_VERSION, updatedAt: readDate(ctx, 'updatedAt', input.updatedAt) }
}

function readSynced(ctx, path, value) {
  if (!isPlainObject(value)) {
    ctx.fail(path, 'must be an object with spaces, folders and links')
    return { spaces: [], folders: [], links: [], settings: normalizeSettings(null) }
  }
  return {
    spaces: readCollection(ctx, `${path}.spaces`, value.spaces, readSpace),
    folders: readCollection(ctx, `${path}.folders`, value.folders, readFolder),
    links: readCollection(ctx, `${path}.links`, value.links, readLink),
    // Lenient on purpose: see settings.js.
    settings: normalizeSettings(value.settings),
  }
}

function readCollection(ctx, path, value, readItem) {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    ctx.fail(path, 'must be a list')
    return []
  }
  const seen = new Set()
  const items = []
  value.forEach((raw, index) => {
    const itemPath = `${path}[${index}]`
    if (!isPlainObject(raw)) return ctx.fail(itemPath, 'must be an object')
    const item = readItem(ctx, itemPath, raw, index)
    if (seen.has(item.id)) return ctx.fail(`${itemPath}.id`, `is duplicated (${item.id})`)
    seen.add(item.id)
    items.push(item)
  })
  return items
}

function readSpace(ctx, path, raw, index) {
  return {
    id: readId(ctx, `${path}.id`, raw.id, PREFIX.space),
    name: readText(ctx, `${path}.name`, raw.name, { required: true }),
    icon: readText(ctx, `${path}.icon`, raw.icon, { fallback: '' }),
    color: readNullableText(ctx, `${path}.color`, raw.color),
    adapter: readText(ctx, `${path}.adapter`, raw.adapter, { fallback: DEFAULT_ADAPTER }),
    order: readOrder(ctx, `${path}.order`, raw.order, index),
    updatedAt: readDate(ctx, `${path}.updatedAt`, raw.updatedAt),
    deletedAt: readNullableDate(ctx, `${path}.deletedAt`, raw.deletedAt),
  }
}

function readFolder(ctx, path, raw, index) {
  return {
    id: readId(ctx, `${path}.id`, raw.id, PREFIX.folder),
    spaceId: readId(ctx, `${path}.spaceId`, raw.spaceId, PREFIX.space),
    name: readText(ctx, `${path}.name`, raw.name, { required: true }),
    order: readOrder(ctx, `${path}.order`, raw.order, index),
    updatedAt: readDate(ctx, `${path}.updatedAt`, raw.updatedAt),
    deletedAt: readNullableDate(ctx, `${path}.deletedAt`, raw.deletedAt),
  }
}

function readLink(ctx, path, raw, index) {
  return {
    id: readId(ctx, `${path}.id`, raw.id, PREFIX.link),
    folderId: readId(ctx, `${path}.folderId`, raw.folderId, PREFIX.folder),
    title: readText(ctx, `${path}.title`, raw.title, { fallback: '' }),
    url: readUrl(ctx, `${path}.url`, raw.url),
    icon: readText(ctx, `${path}.icon`, raw.icon, { fallback: '' }),
    // Lenient: an image that cannot be used is dropped instead of rejecting the document.
    iconUrl: cleanIconUrl(raw.iconUrl),
    tags: readStringList(ctx, `${path}.tags`, raw.tags),
    pinned: readBoolean(ctx, `${path}.pinned`, raw.pinned),
    pinOrder: readOrder(ctx, `${path}.pinOrder`, raw.pinOrder, 0),
    visibleOn: readVisibility(ctx, `${path}.visibleOn`, raw.visibleOn),
    order: readOrder(ctx, `${path}.order`, raw.order, index),
    updatedAt: readDate(ctx, `${path}.updatedAt`, raw.updatedAt),
    deletedAt: readNullableDate(ctx, `${path}.deletedAt`, raw.deletedAt),
  }
}

function readDeviceLocal(ctx, path, value) {
  if (!isPlainObject(value)) {
    ctx.fail(path, 'must be an object')
    value = {}
  }
  const theme = value.theme ?? 'system'
  if (!THEMES.includes(theme)) ctx.fail(`${path}.theme`, `must be one of: ${THEMES.join(', ')}`)
  const adapterConfigs = value.adapterConfigs ?? {}
  if (!isPlainObject(adapterConfigs)) ctx.fail(`${path}.adapterConfigs`, 'must be an object')
  return {
    deviceId: readId(ctx, `${path}.deviceId`, value.deviceId, PREFIX.device),
    deviceName: readText(ctx, `${path}.deviceName`, value.deviceName, { fallback: '' }),
    deviceTags: readStringList(ctx, `${path}.deviceTags`, value.deviceTags),
    activeSpaceId: readNullableText(ctx, `${path}.activeSpaceId`, value.activeSpaceId),
    theme: THEMES.includes(theme) ? theme : 'system',
    recents: readStringList(ctx, `${path}.recents`, value.recents).slice(0, MAX_RECENTS),
    adapterConfigs: isPlainObject(adapterConfigs) ? adapterConfigs : {},
  }
}

// --- Field readers -----------------------------------------------------

function createContext() {
  const issues = []
  return {
    fail(path, message) {
      issues.push(`${path}: ${message}`)
    },
    result(value) {
      return issues.length ? { ok: false, issues } : { ok: true, value }
    },
  }
}

function readId(ctx, path, value, prefix) {
  const valid =
    typeof value === 'string' && value.startsWith(`${prefix}_`) && value.length > prefix.length + 1
  if (!valid) ctx.fail(path, `must be an id with prefix "${prefix}_"`)
  return valid ? value : ''
}

function readText(ctx, path, value, { required = false, fallback = '' } = {}) {
  if (value === undefined || value === null) {
    if (required) ctx.fail(path, 'is required')
    return fallback
  }
  if (typeof value !== 'string') {
    ctx.fail(path, 'must be text')
    return fallback
  }
  const text = value.trim()
  if (required && !text) ctx.fail(path, 'cannot be empty')
  return text
}

function readNullableText(ctx, path, value) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') {
    ctx.fail(path, 'must be text or null')
    return null
  }
  return value
}

function readDate(ctx, path, value) {
  if (!isIsoDate(value)) {
    ctx.fail(path, 'must be an ISO 8601 date')
    return new Date(0).toISOString()
  }
  return value
}

function readNullableDate(ctx, path, value) {
  if (value === undefined || value === null) return null
  return readDate(ctx, path, value)
}

function readOrder(ctx, path, value, fallback) {
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    ctx.fail(path, 'must be a number')
    return fallback
  }
  return value
}

function readBoolean(ctx, path, value) {
  if (value === undefined || value === null) return false
  if (typeof value !== 'boolean') ctx.fail(path, 'must be true or false')
  return value === true
}

function readUrl(ctx, path, value) {
  if (!isSafeUrl(value)) {
    ctx.fail(path, 'must be a valid URL (javascript:, data:, vbscript: and blob: are not allowed)')
    return ''
  }
  return value.trim()
}

/** List of strings: trims whitespace and removes empty and duplicate entries. */
function readStringList(ctx, path, value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    ctx.fail(path, 'must be a list of strings')
    return []
  }
  return [...new Set(value.map((item) => item.trim()).filter(Boolean))]
}

function readVisibility(ctx, path, value) {
  if (value === undefined || value === null || value === 'all') return 'all'
  if (!Array.isArray(value)) {
    ctx.fail(path, 'must be "all" or a list of device tags')
    return 'all'
  }
  const tags = readStringList(ctx, path, value)
  // An empty list would hide the link on every device.
  return tags.length ? tags : 'all'
}
