// Dependency-free global state: an in-memory document, saved to the local
// adapter after every change. Components read it with `useAppState` (see
// `index.js`); there is no Preact here, so it can be tested in Node.

import { mergeSynced } from '../lib/merge/index.js'
import {
  cleanIconUrl,
  createDocument,
  createFolder,
  createLink,
  createSpace,
  deviceTag,
  hostnameOf,
  normalizeSettings,
  normalizeUrl,
  nowIso,
  parseDocument,
  THEMES,
} from '../lib/model/index.js'
import { mergeBackup, planBookmarksImport, replaceWithBackup } from '../lib/transfer/index.js'

/**
 * @typedef {import('../lib/model/types.js').AppDocument} AppDocument
 * @typedef {import('../lib/model/types.js').Synced} Synced
 * @typedef {import('../lib/model/types.js').DeviceLocal} DeviceLocal
 */

/**
 * @typedef {Object} AppState
 * @property {'idle' | 'loading' | 'ready' | 'error'} status
 * @property {AppDocument | null} doc
 * @property {string[]} issues      Problems reading the saved data ("error" status).
 * @property {string | null} saveError  Last save error (for example, out of space).
 */

/**
 * Visibility accepted by the UI: besides "all" and a list of tags,
 * "this-device", which is stored as this device's implicit tag.
 * @typedef {'all' | 'this-device' | string[]} VisibilityInput
 */

/**
 * @param {{ adapter: import('../lib/storage/types.js').StorageAdapter, clock?: () => string }} options
 */
export function createAppStore({ adapter, clock = nowIso }) {
  /** @type {AppState} */
  let state = { status: 'idle', doc: null, issues: [], saveError: null }
  const listeners = new Set()
  let unsubscribeAdapter = null
  let lastSave = Promise.resolve()

  const getState = () => state

  /** @param {() => void} listener */
  function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  function setState(patch) {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  }

  /** Writes without blocking the UI; errors end up in `saveError`. */
  function persist(doc) {
    lastSave = adapter.save(doc).then(
      () => state.saveError && setState({ saveError: null }),
      (error) => setState({ saveError: messageOf(error) }),
    )
    return lastSave
  }

  // --- Lifecycle --------------------------------------------------------

  async function init() {
    if (state.status !== 'idle') return
    setState({ status: 'loading' })

    let raw
    try {
      raw = await adapter.load()
    } catch (error) {
      return setState({ status: 'error', issues: [messageOf(error)] })
    }

    let doc
    if (raw === null) {
      doc = createDocument({ now: clock() })
      persist(doc)
    } else {
      const result = parseDocument(raw)
      // Unreadable data is not overwritten, so the user can recover it.
      if (!result.ok) return setState({ status: 'error', issues: result.issues })
      doc = result.value
      if (raw.version !== doc.version) persist(doc)
    }

    setState({ status: 'ready', doc, issues: [] })
    unsubscribeAdapter = adapter.subscribe?.(receive) ?? null
  }

  /** Changes saved by another tab in this browser. */
  function receive(raw) {
    if (state.status !== 'ready') return
    const result = parseDocument(raw)
    if (!result.ok) return
    const incoming = result.value
    const synced = mergeSynced(incoming.synced, state.doc.synced)
    const updatedAt = latest(incoming.updatedAt, state.doc.updatedAt)
    // `deviceLocal` belongs to the same browser: the latest write wins.
    const doc = { ...incoming, updatedAt, synced }
    setState({ doc })
    // If this tab had changes the other one did not see, they are saved again.
    if (synced !== incoming.synced) persist(doc)
  }

  /** Discards the saved data and starts from scratch. The UI must ask for confirmation. */
  function resetDocument() {
    const doc = createDocument({ now: clock() })
    setState({ status: 'ready', doc, issues: [] })
    if (!unsubscribeAdapter) unsubscribeAdapter = adapter.subscribe?.(receive) ?? null
    return persist(doc)
  }

  function destroy() {
    unsubscribeAdapter?.()
    unsubscribeAdapter = null
    listeners.clear()
  }

  // --- Writing ------------------------------------------------------------

  /**
   * Applies a change to the document, publishes it and saves it.
   * @param {(doc: AppDocument, now: string) => { synced?: Synced, deviceLocal?: DeviceLocal }} recipe
   */
  function update(recipe) {
    if (state.status !== 'ready') throw new Error('The data is not ready yet')
    const now = clock()
    const { synced = state.doc.synced, deviceLocal = state.doc.deviceLocal } = recipe(
      state.doc,
      now,
    )
    const doc = { ...state.doc, updatedAt: now, synced, deviceLocal }
    setState({ doc })
    persist(doc)
    return doc
  }

  /** Changes the `key` collection of `synced`. */
  function updateCollection(key, change) {
    return update((doc, now) => ({
      synced: { ...doc.synced, [key]: change(doc.synced[key], now, doc) },
    }))
  }

  // --- Spaces -------------------------------------------------------------

  /** @param {{ name: string, icon?: string, color?: string|null }} input */
  function addSpace({ name, icon = '', color = null }) {
    let space
    updateCollection('spaces', (spaces, now) => {
      space = createSpace({ name: cleanName(name), icon, color, order: nextOrder(spaces) }, now)
      return [...spaces, space]
    })
    return space
  }

  /** @param {string} id @param {{ name?: string, icon?: string, color?: string|null, adapter?: string }} patch */
  function updateSpace(id, patch) {
    const changes = pick(patch, ['name', 'icon', 'color', 'adapter'])
    if ('name' in changes) changes.name = cleanName(changes.name)
    updateCollection('spaces', (spaces, now) => patchById(spaces, id, changes, now))
  }

  /** Deletes the space along with its folders and links. */
  function removeSpace(id) {
    update(({ synced }, now) => {
      requireLive(synced.spaces, id)
      const folderIds = new Set(synced.folders.filter((f) => f.spaceId === id).map((f) => f.id))
      return {
        synced: {
          ...synced,
          spaces: tombstone(synced.spaces, (s) => s.id === id, now),
          folders: tombstone(synced.folders, (f) => folderIds.has(f.id), now),
          links: tombstone(synced.links, (l) => folderIds.has(l.folderId), now),
        },
      }
    })
  }

  // --- Folders -------------------------------------------------------------

  /** @param {{ spaceId: string, name: string }} input */
  function addFolder({ spaceId, name }) {
    let folder
    updateCollection('folders', (folders, now, doc) => {
      requireLive(doc.synced.spaces, spaceId)
      const siblings = folders.filter((f) => f.spaceId === spaceId)
      folder = createFolder({ spaceId, name: cleanName(name), order: nextOrder(siblings) }, now)
      return [...folders, folder]
    })
    return folder
  }

  /** @param {string} id @param {{ name?: string, spaceId?: string }} patch */
  function updateFolder(id, patch) {
    const changes = pick(patch, ['name', 'spaceId'])
    if ('name' in changes) changes.name = cleanName(changes.name)
    updateCollection('folders', (folders, now, doc) => {
      if ('spaceId' in changes) requireLive(doc.synced.spaces, changes.spaceId)
      return patchById(folders, id, changes, now)
    })
  }

  /** Deletes the folder along with its links. */
  function removeFolder(id) {
    update(({ synced }, now) => {
      requireLive(synced.folders, id)
      return {
        synced: {
          ...synced,
          folders: tombstone(synced.folders, (f) => f.id === id, now),
          links: tombstone(synced.links, (l) => l.folderId === id, now),
        },
      }
    })
  }

  // --- Links --------------------------------------------------------------

  /**
   * @param {{ folderId: string, url: string, title?: string, icon?: string, iconUrl?: string,
   *   tags?: string[], pinned?: boolean, visibleOn?: VisibilityInput }} input
   */
  function addLink({
    folderId,
    url,
    title,
    icon = '',
    iconUrl = '',
    tags = [],
    pinned = false,
    visibleOn = 'all',
  }) {
    const cleanUrl = requireUrl(url)
    let link
    updateCollection('links', (links, now, doc) => {
      requireLive(doc.synced.folders, folderId)
      const siblings = links.filter((l) => l.folderId === folderId)
      link = createLink(
        {
          folderId,
          url: cleanUrl,
          title: String(title ?? '').trim() || hostnameOf(cleanUrl) || cleanUrl,
          icon: cleanIcon(icon),
          iconUrl: cleanIconUrl(iconUrl),
          tags: cleanTags(tags),
          pinned: Boolean(pinned),
          pinOrder: pinned ? nextPinOrder(links) : 0,
          visibleOn: resolveVisibility(visibleOn, doc.deviceLocal),
          order: nextOrder(siblings),
        },
        now,
      )
      return [...links, link]
    })
    return link
  }

  /**
   * @param {string} id
   * @param {{ folderId?: string, url?: string, title?: string, icon?: string, iconUrl?: string,
   *   tags?: string[], pinned?: boolean, visibleOn?: VisibilityInput }} patch
   */
  function updateLink(id, patch) {
    const changes = pick(patch, [
      'folderId',
      'url',
      'title',
      'icon',
      'iconUrl',
      'tags',
      'pinned',
      'visibleOn',
    ])
    if ('url' in changes) changes.url = requireUrl(changes.url)
    if ('title' in changes) changes.title = String(changes.title ?? '').trim()
    if ('icon' in changes) changes.icon = cleanIcon(changes.icon)
    if ('iconUrl' in changes) changes.iconUrl = cleanIconUrl(changes.iconUrl)
    if ('tags' in changes) changes.tags = cleanTags(changes.tags)
    if ('pinned' in changes) changes.pinned = Boolean(changes.pinned)
    updateCollection('links', (links, now, doc) => {
      const current = requireLive(links, id)
      if ('folderId' in changes) requireLive(doc.synced.folders, changes.folderId)
      if ('visibleOn' in changes) {
        changes.visibleOn = resolveVisibility(changes.visibleOn, doc.deviceLocal)
      }
      // A newly pinned link goes to the end of the pinned grid.
      if (changes.pinned && !current.pinned) changes.pinOrder = nextPinOrder(links)
      return patchById(links, id, changes, now)
    })
  }

  /**
   * Moves a link to a folder (possibly the same one) and saves the new order
   * of that folder, in a single change.
   * @param {string} id
   * @param {string} folderId
   * @param {string[]} orderedIds  Ids of the target folder, including `id`.
   */
  function moveLink(id, folderId, orderedIds) {
    const position = new Map(orderedIds.map((linkId, index) => [linkId, index]))
    updateCollection('links', (links, now, doc) => {
      requireLive(links, id)
      requireLive(doc.synced.folders, folderId)
      return links.map((link) => {
        const changes = {}
        if (link.id === id && link.folderId !== folderId) changes.folderId = folderId
        if (position.has(link.id) && position.get(link.id) !== link.order) {
          changes.order = position.get(link.id)
        }
        return Object.keys(changes).length ? { ...link, ...changes, updatedAt: now } : link
      })
    })
  }

  function removeLink(id) {
    updateCollection('links', (links, now) => {
      requireLive(links, id)
      return tombstone(links, (l) => l.id === id, now)
    })
  }

  /**
   * Saves a new order (for example, after drag and drop). Only touches
   * `updatedAt` of the items that actually moved.
   * @param {'spaces' | 'folders' | 'links'} key
   * @param {string[]} orderedIds
   * @param {'order' | 'pinOrder'} [field]  `pinOrder` orders the pinned grid.
   */
  function reorder(key, orderedIds, field = 'order') {
    const position = new Map(orderedIds.map((id, index) => [id, index]))
    updateCollection(key, (items, now) =>
      items.map((item) =>
        position.has(item.id) && position.get(item.id) !== item[field]
          ? { ...item, [field]: position.get(item.id), updatedAt: now }
          : item,
      ),
    )
  }

  // --- Settings (synced) ----------------------------------------------------

  /** @param {Partial<import('../lib/model/settings.js').Settings>} patch */
  function updateSettings(patch) {
    update((doc, now) => ({
      synced: {
        ...doc.synced,
        settings: { ...normalizeSettings({ ...doc.synced.settings, ...patch }), updatedAt: now },
      },
    }))
  }

  // --- Import -------------------------------------------------------------

  /**
   * Adds a backup to the current content (`merge`) or makes it the whole
   * content (`replace`).
   * @param {Synced} imported  From `readBackup`.
   * @param {'merge' | 'replace'} mode
   */
  function importBackup(imported, mode) {
    update((doc, now) => ({
      synced:
        mode === 'replace'
          ? replaceWithBackup(doc.synced, imported, now)
          : mergeBackup(doc.synced, imported),
    }))
  }

  /**
   * Adds parsed browser bookmarks and shows the space they went into.
   * @param {import('../lib/transfer/bookmarks.js').ParsedBookmarks} parsed
   * @param {{ spaceId?: string | null, spaceName?: string, skipDuplicates?: boolean }} options
   * @returns {{ spaceId: string | null, folders: number, links: number, duplicates: number }}
   */
  function importBookmarks(parsed, options = {}) {
    let plan
    update((doc, now) => {
      plan = planBookmarksImport(parsed, doc.synced, { ...options, now })
      return {
        synced: {
          ...doc.synced,
          spaces: [...doc.synced.spaces, ...plan.spaces],
          folders: [...doc.synced.folders, ...plan.folders],
          links: [...doc.synced.links, ...plan.links],
        },
        deviceLocal: plan.spaceId
          ? { ...doc.deviceLocal, activeSpaceId: plan.spaceId }
          : doc.deviceLocal,
      }
    })
    return {
      spaceId: plan.spaceId,
      folders: plan.folders.length,
      links: plan.links.length,
      duplicates: plan.duplicates,
    }
  }

  // --- Device (never synced) ------------------------------------

  /** @param {string|null} spaceId */
  function setActiveSpace(spaceId) {
    update((doc) => {
      if (spaceId !== null) requireLive(doc.synced.spaces, spaceId)
      return { deviceLocal: { ...doc.deviceLocal, activeSpaceId: spaceId } }
    })
  }

  /** @param {{ deviceName?: string, deviceTags?: string[] }} patch */
  function updateDevice(patch) {
    const changes = pick(patch, ['deviceName', 'deviceTags'])
    if ('deviceName' in changes) changes.deviceName = String(changes.deviceName ?? '').trim()
    if ('deviceTags' in changes) changes.deviceTags = cleanTags(changes.deviceTags)
    update((doc) => ({ deviceLocal: { ...doc.deviceLocal, ...changes } }))
  }

  /** @param {import('../lib/model/types.js').Theme} theme */
  function setTheme(theme) {
    if (!THEMES.includes(theme)) throw new Error(`Unknown theme: ${theme}`)
    update((doc) => ({ deviceLocal: { ...doc.deviceLocal, theme } }))
  }

  return {
    getState,
    subscribe,
    init,
    destroy,
    resetDocument,
    /** Promise of the last save; useful in tests. */
    whenSaved: () => lastSave,
    addSpace,
    updateSpace,
    removeSpace,
    addFolder,
    updateFolder,
    removeFolder,
    addLink,
    updateLink,
    removeLink,
    moveLink,
    reorder,
    updateSettings,
    importBackup,
    importBookmarks,
    setActiveSpace,
    updateDevice,
    setTheme,
  }
}

// --- Utilities ---------------------------------------------------------------

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function latest(a, b) {
  return Date.parse(a) >= Date.parse(b) ? a : b
}

function pick(source, keys) {
  return Object.fromEntries(
    keys.filter((key) => key in (source ?? {})).map((key) => [key, source[key]]),
  )
}

function requireLive(items, id) {
  const item = items.find((candidate) => candidate.id === id && !candidate.deletedAt)
  if (!item) throw new Error(`Item ${id} does not exist`)
  return item
}

function patchById(items, id, changes, now) {
  requireLive(items, id)
  return items.map((item) => (item.id === id ? { ...item, ...changes, updatedAt: now } : item))
}

function tombstone(items, matches, now) {
  return items.map((item) =>
    matches(item) && !item.deletedAt ? { ...item, deletedAt: now, updatedAt: now } : item,
  )
}

function nextPinOrder(links) {
  return links.reduce(
    (max, link) => (link.pinned && !link.deletedAt ? Math.max(max, link.pinOrder + 1) : max),
    0,
  )
}

/** Emoji or a couple of characters; longer text is cut. */
function cleanIcon(value) {
  return [...String(value ?? '').trim()].slice(0, 4).join('')
}

function nextOrder(items) {
  return items.reduce((max, item) => (item.deletedAt ? max : Math.max(max, item.order + 1)), 0)
}

function cleanName(value) {
  const name = String(value ?? '').trim()
  if (!name) throw new Error('The name cannot be empty')
  return name
}

function cleanTags(tags) {
  if (!Array.isArray(tags)) return []
  return [...new Set(tags.map((tag) => String(tag).trim()).filter(Boolean))]
}

function requireUrl(url) {
  const clean = normalizeUrl(url)
  if (!clean) throw new Error('The URL is not valid')
  return clean
}

function resolveVisibility(visibleOn, deviceLocal) {
  if (visibleOn === undefined || visibleOn === 'all') return 'all'
  if (visibleOn === 'this-device') return [deviceTag(deviceLocal.deviceId)]
  const tags = cleanTags(visibleOn)
  return tags.length ? tags : 'all'
}
