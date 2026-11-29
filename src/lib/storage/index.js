// Adapter registry. Each entry loads its file when used, so the SDKs of
// advanced adapters (Supabase, Firebase…) stay out of the basic bundle. To add
// one: create `my-adapter.js` with a factory that satisfies `StorageAdapter`
// (see `types.js`) and register it here.

import { createLocalAdapter } from './local.js'

/** @type {Record<string, { label: string, load: () => Promise<import('./types.js').StorageAdapterFactory> }>} */
export const adapterRegistry = {
  local: { label: 'This browser', load: async () => createLocalAdapter },
  // gist: { label: 'GitHub Gist', load: () => import('./gist.js').then((m) => m.createGistAdapter) },
}

/**
 * @param {string} id
 * @param {object} [config]
 * @returns {Promise<import('./types.js').StorageAdapter>}
 */
export async function createAdapter(id, config) {
  const entry = adapterRegistry[id]
  if (!entry) throw new Error(`Adapter "${id}" does not exist`)
  const factory = await entry.load()
  return factory(config)
}

export { createLocalAdapter, requestPersistentStorage, LOCAL_STORAGE_KEY } from './local.js'
