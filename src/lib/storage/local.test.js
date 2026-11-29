import { describe, expect, it, vi } from 'vitest'
import { createDocument } from '../model/index.js'
import { createMemoryStorage } from '../../test/memoryStorage.js'
import { createAdapter, createLocalAdapter, LOCAL_STORAGE_KEY } from './index.js'

function createEventTarget() {
  const target = new EventTarget()
  const dispatch = (fields) => target.dispatchEvent(Object.assign(new Event('storage'), fields))
  return { target, dispatch }
}

describe('local adapter', () => {
  it('returns null when nothing is saved', async () => {
    const adapter = createLocalAdapter({ storage: createMemoryStorage() })
    expect(await adapter.load()).toBeNull()
  })

  it('saves and reads back the same document', async () => {
    const storage = createMemoryStorage()
    const doc = createDocument()
    await createLocalAdapter({ storage }).save(doc)
    expect(await createLocalAdapter({ storage }).load()).toEqual(doc)
  })

  it('fails with a clear message when the saved data is not JSON', async () => {
    const storage = createMemoryStorage()
    storage.setItem(LOCAL_STORAGE_KEY, '{broken')
    await expect(createLocalAdapter({ storage }).load()).rejects.toThrow(/not valid JSON/)
  })

  it('notifies of changes from another tab only for its own key', () => {
    const storage = createMemoryStorage()
    const { target, dispatch } = createEventTarget()
    const adapter = createLocalAdapter({ storage, target })
    const callback = vi.fn()
    const unsubscribe = adapter.subscribe(callback)

    dispatch({ key: 'other', newValue: '{}', storageArea: storage })
    dispatch({ key: LOCAL_STORAGE_KEY, newValue: '{broken', storageArea: storage })
    dispatch({ key: LOCAL_STORAGE_KEY, newValue: '{"version":1}', storageArea: storage })
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith({ version: 1 })

    unsubscribe()
    dispatch({ key: LOCAL_STORAGE_KEY, newValue: '{"version":1}', storageArea: storage })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('test() checks that writing works', async () => {
    expect(await createLocalAdapter({ storage: createMemoryStorage() }).test()).toBe(true)
    const full = {
      ...createMemoryStorage(),
      setItem: () => {
        throw new Error('full')
      },
    }
    expect(await createLocalAdapter({ storage: full }).test()).toBe(false)
  })
})

describe('adapter registry', () => {
  it('creates the local adapter by id and rejects unknown ids', async () => {
    const adapter = await createAdapter('local', { storage: createMemoryStorage() })
    expect(adapter.id).toBe('local')
    await expect(createAdapter('nothing')).rejects.toThrow(/does not exist/)
  })
})
