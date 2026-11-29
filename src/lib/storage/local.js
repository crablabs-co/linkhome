// Default adapter: saves the whole document in localStorage.
// It is also the cache for remote adapters (the UI never waits on the network).

export const LOCAL_STORAGE_KEY = 'linkhome:document'

/**
 * @param {{ storage?: Storage, key?: string, target?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> }} [options]
 *   `storage` and `target` can be replaced in tests.
 * @returns {import('./types.js').StorageAdapter}
 */
export function createLocalAdapter({
  storage = globalThis.localStorage,
  key = LOCAL_STORAGE_KEY,
  target = globalThis.window,
} = {}) {
  return {
    id: 'local',
    label: 'This browser',

    async load() {
      const text = storage.getItem(key)
      if (text === null) return null
      try {
        return JSON.parse(text)
      } catch (error) {
        throw new Error('The data saved in this browser is not valid JSON', {
          cause: error,
        })
      }
    },

    async save(doc) {
      storage.setItem(key, JSON.stringify(doc))
    },

    // Another tab in this browser saved changes.
    subscribe(callback) {
      if (!target?.addEventListener) return () => {}
      const onStorage = (event) => {
        if (event.key !== key || event.storageArea !== storage || event.newValue === null) return
        try {
          callback(JSON.parse(event.newValue))
        } catch {
          // An unreadable value from another tab is ignored; our own is left untouched.
        }
      }
      target.addEventListener('storage', onStorage)
      return () => target.removeEventListener('storage', onStorage)
    },

    async test() {
      const probe = `${key}:test`
      try {
        storage.setItem(probe, '1')
        storage.removeItem(probe)
        return true
      } catch {
        return false
      }
    },
  }
}

/**
 * Asks the browser not to evict the app data when storage runs low.
 * @returns {Promise<boolean>} Whether the browser granted it.
 */
export async function requestPersistentStorage() {
  try {
    return (await globalThis.navigator?.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
