import { describe, expect, it, vi } from 'vitest'
import { createSpace, deviceTag, selectLinks, selectPinnedLinks } from '../lib/model/index.js'
import { createLocalAdapter, LOCAL_STORAGE_KEY } from '../lib/storage/index.js'
import { createMemoryStorage } from '../test/memoryStorage.js'
import { createAppStore } from './createAppStore.js'

function createClock() {
  let time = Date.parse('2026-11-28T12:00:00.000Z')
  return () => new Date((time += 1000)).toISOString()
}

async function setup({ storage = createMemoryStorage(), target } = {}) {
  const adapter = createLocalAdapter({ storage, target })
  const store = createAppStore({ adapter, clock: createClock() })
  await store.init()
  return { store, storage, adapter }
}

/** Creates a space with a folder and returns them. */
function seed(store) {
  const space = store.addSpace({ name: 'Work', icon: '🦀' })
  const folder = store.addFolder({ spaceId: space.id, name: 'Clients' })
  return { space, folder }
}

describe('init', () => {
  it('creates and saves a new document when there is no data', async () => {
    const { store, storage } = await setup()
    await store.whenSaved()
    expect(store.getState().status).toBe('ready')
    expect(JSON.parse(storage.getItem(LOCAL_STORAGE_KEY))).toEqual(store.getState().doc)
  })

  it('reloading keeps the data', async () => {
    const { store, storage } = await setup()
    const { folder } = seed(store)
    store.addLink({ folderId: folder.id, url: 'example.com' })
    await store.whenSaved()

    const { store: reloaded } = await setup({ storage })
    expect(reloaded.getState().doc).toEqual(store.getState().doc)
  })

  it('with unreadable data it ends in error and does not overwrite them', async () => {
    const storage = createMemoryStorage()
    storage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ version: 1, synced: 'bad' }))
    const { store } = await setup({ storage })
    expect(store.getState().status).toBe('error')
    expect(store.getState().issues.length).toBeGreaterThan(0)
    expect(storage.getItem(LOCAL_STORAGE_KEY)).toContain('"bad"')
    expect(() => store.addSpace({ name: 'X' })).toThrow(/not ready/)
  })

  it('resetDocument starts from scratch after an error', async () => {
    const storage = createMemoryStorage()
    storage.setItem(LOCAL_STORAGE_KEY, '{broken')
    const { store } = await setup({ storage })
    expect(store.getState().issues[0]).toMatch(/not valid JSON/)
    await store.resetDocument()
    expect(store.getState().status).toBe('ready')
    expect(JSON.parse(storage.getItem(LOCAL_STORAGE_KEY)).version).toBe(1)
  })
})

describe('spaces, folders and links', () => {
  it('adds items with consecutive order and notifies subscribers', async () => {
    const { store } = await setup()
    const listener = vi.fn()
    store.subscribe(listener)
    const { space } = seed(store)
    const second = store.addFolder({ spaceId: space.id, name: 'Internal' })
    expect(second.order).toBe(1)
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('normalizes the URL and uses the domain as the default title', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    const link = store.addLink({ folderId: folder.id, url: 'www.example.com', tags: ['a', 'a '] })
    expect(link).toMatchObject({
      url: 'https://www.example.com/',
      title: 'example.com',
      tags: ['a'],
    })
  })

  it('rejects dangerous URLs, empty names and missing parents', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    expect(() => store.addLink({ folderId: folder.id, url: 'javascript:alert(1)' })).toThrow()
    expect(() => store.addSpace({ name: '  ' })).toThrow(/empty/)
    expect(() => store.addFolder({ spaceId: 'sp_x', name: 'X' })).toThrow(/does not exist/)
  })

  it('updateLink changes only the allowed fields and bumps updatedAt', async () => {
    const { store } = await setup()
    const { space, folder } = seed(store)
    const other = store.addFolder({ spaceId: space.id, name: 'Other' })
    const link = store.addLink({ folderId: folder.id, url: 'https://a.com' })
    store.updateLink(link.id, { folderId: other.id, pinned: true, id: 'li_hack' })
    const updated = store.getState().doc.synced.links[0]
    expect(updated).toMatchObject({ id: link.id, folderId: other.id, pinned: true })
    expect(updated.updatedAt > link.updatedAt).toBe(true)
  })

  it('saves a link image only when it is a usable image', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    const link = store.addLink({
      folderId: folder.id,
      url: 'https://a.com',
      iconUrl: 'https://a.com/logo.png',
    })
    expect(link.iconUrl).toBe('https://a.com/logo.png')
    store.updateLink(link.id, { iconUrl: 'javascript:alert(1)' })
    expect(store.getState().doc.synced.links[0].iconUrl).toBe('')
  })

  it('deleting a space cascades to its folders and links', async () => {
    const { store } = await setup()
    const { space, folder } = seed(store)
    store.addLink({ folderId: folder.id, url: 'https://a.com' })
    store.removeSpace(space.id)
    const { synced } = store.getState().doc
    for (const item of [...synced.spaces, ...synced.folders, ...synced.links]) {
      expect(item.deletedAt).not.toBeNull()
      expect(item.updatedAt).toBe(item.deletedAt)
    }
    expect(() => store.removeSpace(space.id)).toThrow(/does not exist/)
  })

  it('reorder only touches the items that change position', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    const a = store.addLink({ folderId: folder.id, url: 'https://a.com' })
    const b = store.addLink({ folderId: folder.id, url: 'https://b.com' })
    const c = store.addLink({ folderId: folder.id, url: 'https://c.com' })
    store.reorder('links', [b.id, a.id, c.id])
    const links = store.getState().doc.synced.links
    const byId = Object.fromEntries(links.map((link) => [link.id, link]))
    expect([byId[b.id].order, byId[a.id].order, byId[c.id].order]).toEqual([0, 1, 2])
    expect(byId[c.id].updatedAt).toBe(c.updatedAt)
  })
})

describe('pinned, moves and settings', () => {
  it('a pinned link goes to the end of the grid and pinOrder reorders it', async () => {
    const { store } = await setup()
    const { space, folder } = seed(store)
    const a = store.addLink({ folderId: folder.id, url: 'a.com', pinned: true })
    const b = store.addLink({ folderId: folder.id, url: 'b.com' })
    store.updateLink(b.id, { pinned: true })
    const ids = () => selectPinnedLinks(store.getState().doc, space.id).map((link) => link.id)
    expect(ids()).toEqual([a.id, b.id])
    store.reorder('links', [b.id, a.id], 'pinOrder')
    expect(ids()).toEqual([b.id, a.id])
  })

  it('moveLink changes the folder and the order in one step', async () => {
    const { store } = await setup()
    const { space, folder } = seed(store)
    const other = store.addFolder({ spaceId: space.id, name: 'Other' })
    const a = store.addLink({ folderId: folder.id, url: 'a.com' })
    const b = store.addLink({ folderId: other.id, url: 'b.com' })
    const before = store.getState().doc.updatedAt
    store.moveLink(a.id, other.id, [a.id, b.id])
    const doc = store.getState().doc
    expect(doc.updatedAt).not.toBe(before)
    expect(selectLinks(doc, folder.id)).toEqual([])
    expect(selectLinks(doc, other.id).map((link) => link.id)).toEqual([a.id, b.id])
  })

  it('updateSettings validates values and bumps updatedAt', async () => {
    const { store } = await setup()
    store.updateSettings({ accent: 'green', columns: 42, title: '  Home  ' })
    const { settings } = store.getState().doc.synced
    expect(settings).toMatchObject({ accent: 'green', columns: 0, title: 'Home' })
    expect(settings.updatedAt).toBe(store.getState().doc.updatedAt)
  })

  it('keeps short icons and cuts long ones', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    const link = store.addLink({ folderId: folder.id, url: 'a.com', icon: ' 🦀 ' })
    store.updateLink(link.id, { icon: 'abcdefgh' })
    expect(link.icon).toBe('🦀')
    expect(store.getState().doc.synced.links[0].icon).toBe('abcd')
  })
})

describe('device', () => {
  it('"this-device" is stored as the device tag', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    const link = store.addLink({
      folderId: folder.id,
      url: 'https://a.com',
      visibleOn: 'this-device',
    })
    const { deviceId } = store.getState().doc.deviceLocal
    expect(link.visibleOn).toEqual([deviceTag(deviceId)])
  })

  it('active space, name, tags and theme end up in deviceLocal', async () => {
    const { store } = await setup()
    const { space } = seed(store)
    const syncedBefore = store.getState().doc.synced
    store.setActiveSpace(space.id)
    store.updateDevice({ deviceName: ' Laptop ', deviceTags: ['work', 'work'] })
    store.setTheme('dark')
    const { synced, deviceLocal } = store.getState().doc
    expect(synced).toBe(syncedBefore)
    expect(deviceLocal).toMatchObject({
      activeSpaceId: space.id,
      deviceName: 'Laptop',
      deviceTags: ['work'],
      theme: 'dark',
    })
    expect(() => store.setTheme('pink')).toThrow()
  })
})

describe('multiple tabs', () => {
  function createTarget() {
    const target = new EventTarget()
    return {
      target,
      emit: (storage, value) =>
        target.dispatchEvent(
          Object.assign(new Event('storage'), {
            key: LOCAL_STORAGE_KEY,
            newValue: JSON.stringify(value),
            storageArea: storage,
          }),
        ),
    }
  }

  it('merges what another tab saved without losing its own changes', async () => {
    const storage = createMemoryStorage()
    const { target, emit } = createTarget()
    const { store } = await setup({ storage, target })
    const mine = store.addSpace({ name: 'Mine' })
    await store.whenSaved()

    // Another tab saved without having seen "Mine".
    const otherDoc = structuredClone(store.getState().doc)
    const theirs = createSpace({ name: 'Theirs' }, '2026-11-28T13:00:00.000Z')
    otherDoc.synced.spaces = [theirs]
    storage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(otherDoc))
    emit(storage, otherDoc)

    const names = store
      .getState()
      .doc.synced.spaces.map((space) => space.name)
      .sort()
    expect(names).toEqual(['Mine', 'Theirs'])
    await store.whenSaved()
    const saved = JSON.parse(storage.getItem(LOCAL_STORAGE_KEY))
    expect(saved.synced.spaces.map((space) => space.id)).toContain(mine.id)
  })
})

describe('acceptance criterion', () => {
  it('a "this device only" link does not show up on another device', async () => {
    const { store: laptop } = await setup()
    const { folder } = seed(laptop)
    laptop.addLink({ folderId: folder.id, url: 'https://a.com', visibleOn: 'this-device' })
    laptop.addLink({ folderId: folder.id, url: 'https://b.com' })

    const { store: desktop } = await setup()
    const exported = JSON.parse(JSON.stringify(laptop.getState().doc))
    const desktopDoc = { ...desktop.getState().doc, synced: exported.synced }

    expect(selectLinks(laptop.getState().doc, folder.id)).toHaveLength(2)
    expect(selectLinks(desktopDoc, folder.id).map((link) => link.url)).toEqual(['https://b.com/'])
  })
})

describe('import', () => {
  it('replace makes the backup the whole content and syncs as the newest version', async () => {
    const { store } = await setup()
    const { folder } = seed(store)
    store.addLink({ folderId: folder.id, url: 'example.com' })
    const backup = (await setup()).store
    const other = seed(backup)
    backup.addLink({ folderId: other.folder.id, url: 'other.example' })

    store.importBackup(backup.getState().doc.synced, 'replace')
    const { doc } = store.getState()
    expect(doc.synced.spaces.filter((space) => !space.deletedAt)).toEqual([
      expect.objectContaining({ id: other.space.id }),
    ])
    expect(selectLinks(doc, folder.id)).toEqual([])
    expect(selectLinks(doc, other.folder.id)).toHaveLength(1)
  })

  it('merge keeps both', async () => {
    const { store } = await setup()
    seed(store)
    const backup = (await setup()).store
    seed(backup)
    store.importBackup(backup.getState().doc.synced, 'merge')
    expect(store.getState().doc.synced.spaces).toHaveLength(2)
  })

  it('bookmarks go into a new space that becomes active', async () => {
    const { store } = await setup()
    seed(store)
    const parsed = {
      folders: [{ name: 'Dev', links: [{ url: 'https://vite.dev/', title: 'Vite', tags: [] }] }],
      skipped: 0,
    }
    const result = store.importBookmarks(parsed, { spaceName: 'Chrome' })
    const { doc } = store.getState()
    expect(result).toMatchObject({ folders: 1, links: 1, duplicates: 0 })
    expect(doc.deviceLocal.activeSpaceId).toBe(result.spaceId)
    expect(doc.synced.spaces.find((space) => space.id === result.spaceId).name).toBe('Chrome')
    expect(store.importBookmarks(parsed, { spaceId: result.spaceId })).toMatchObject({
      links: 0,
      duplicates: 1,
    })
  })
})

describe('removeSpace', () => {
  it('keeps the settings', async () => {
    const { store } = await setup()
    const { space } = seed(store)
    store.updateSettings({ accent: 'teal' })
    store.removeSpace(space.id)
    expect(store.getState().doc.synced.settings.accent).toBe('teal')
  })
})
