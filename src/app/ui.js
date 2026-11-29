// UI-only state (which dialog is open, search requests). It is not saved.

import { useSyncExternalStore } from 'preact/compat'

/**
 * @typedef {Object} UiState
 * @property {{ id: number, type: string, props: object } | null} dialog
 * @property {boolean} searchOpen    The search box is shown even if hidden in settings.
 * @property {number} searchRequests Incremented each time the search box must take focus.
 */

/** @type {UiState} */
let state = { dialog: null, searchOpen: false, searchRequests: 0 }
let nextDialogId = 1
const listeners = new Set()

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export const ui = {
  getState: () => state,
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** Opens a dialog, replacing the current one. */
  openDialog(type, props = {}) {
    setState({ dialog: { id: nextDialogId++, type, props } })
  },
  /**
   * Closes the dialog. With an id, only if that dialog is still the open one,
   * so a late `close` event never closes the dialog that replaced it.
   * @param {number} [id]
   */
  closeDialog(id) {
    if (!state.dialog || (id !== undefined && state.dialog.id !== id)) return
    setState({ dialog: null })
  },
  requestSearch() {
    setState({ searchOpen: true, searchRequests: state.searchRequests + 1 })
  },
  releaseSearch() {
    if (state.searchOpen) setState({ searchOpen: false })
  },
}

/**
 * @template T
 * @param {(state: UiState) => T} selector
 * @returns {T}
 */
export function useUi(selector) {
  return useSyncExternalStore(ui.subscribe, () => selector(state))
}
