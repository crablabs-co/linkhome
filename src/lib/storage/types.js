// Contract that every storage adapter satisfies. Adding a new one means
// creating a file in this folder and registering it in `index.js`.

/**
 * @typedef {Object} StorageAdapter
 * @property {string} id
 * @property {string} label
 * @property {() => Promise<object|null>} load  Returns the raw (unvalidated) document, or `null` if nothing is saved.
 * @property {(doc: object) => Promise<void>} save
 * @property {(cb: (doc: object) => void) => () => void} [subscribe]  Notifies of changes made elsewhere; returns the function to stop listening.
 * @property {() => Promise<boolean>} [test]  Checks that the storage (or its credentials) works.
 */

/**
 * Creates an adapter from its configuration (for example, a Gist token).
 * @typedef {(config?: object) => StorageAdapter} StorageAdapterFactory
 */

export {}
