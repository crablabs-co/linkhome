// useSyncExternalStore comes from preact/compat; the rest of the app uses Preact directly.
import { useSyncExternalStore } from 'preact/compat'
import { createLocalAdapter } from '../lib/storage/index.js'
import { createAppStore } from './createAppStore.js'

/** Global app state, saved in this browser. */
export const appStore = createAppStore({ adapter: createLocalAdapter() })

const selectAll = (state) => state

/**
 * Reads the global state from a component and re-renders it when it changes.
 *
 * The selector must return something that already exists in the state (for
 * example `state.doc.synced`), not a new list or object on every call: it
 * would be seen as a change on every render. To derive lists, use `useMemo`
 * with the selectors from `lib/model`.
 *
 * @template T
 * @param {(state: import('./createAppStore.js').AppState) => T} [selector]
 * @returns {T}
 */
export function useAppState(selector = selectAll) {
  return useSyncExternalStore(appStore.subscribe, () => selector(appStore.getState()))
}
