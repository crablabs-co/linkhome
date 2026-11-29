/** Current document version. Each format change adds 1 and a migration. */
export const CURRENT_VERSION = 1

/** Identifier prefixes. */
export const PREFIX = Object.freeze({
  space: 'sp',
  folder: 'fo',
  link: 'li',
  device: 'de',
})

/** @type {readonly import('./types.js').Theme[]} */
export const THEMES = Object.freeze(['system', 'light', 'dark'])

/** Adapter a space uses when none is specified. */
export const DEFAULT_ADAPTER = 'local'

/** Maximum number of recent links kept per device. */
export const MAX_RECENTS = 20

/** Identifies this app's backup files (and their default name). */
export const APP_ID = 'linkhome'
