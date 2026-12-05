// Document types (JSDoc only; no runtime code).
//
// The document separates what is synced (`synced`) from what belongs to each
// browser (`deviceLocal`). The `synced` collections are flat: each folder
// points to its space and each link to its folder, so moving a link means
// changing one field and merging by id never duplicates it.

/**
 * @typedef {string} IsoDate  ISO 8601 date, for example "2026-11-28T12:00:00.000Z".
 */

/**
 * "all" or a list of device tags. Each browser also has the implicit tag
 * `device:<deviceId>`, used for "this device only".
 * @typedef {'all' | string[]} Visibility
 */

/**
 * @typedef {Object} Space
 * @property {string} id            Prefix `sp_`.
 * @property {string} name
 * @property {string} icon          Emoji or short text; may be "".
 * @property {string|null} color
 * @property {string} adapter       Storage adapter id ("local" by default).
 * @property {number} order
 * @property {IsoDate} updatedAt
 * @property {IsoDate|null} deletedAt  Deletion marker (tombstone).
 */

/**
 * @typedef {Object} Folder
 * @property {string} id            Prefix `fo_`.
 * @property {string} spaceId
 * @property {string} name
 * @property {number} order
 * @property {IsoDate} updatedAt
 * @property {IsoDate|null} deletedAt
 */

/**
 * @typedef {Object} Link
 * @property {string} id            Prefix `li_`.
 * @property {string} folderId
 * @property {string} title
 * @property {string} url
 * @property {string} icon          Emoji or short text shown instead of the favicon; may be "".
 * @property {string} iconUrl       Image shown instead of the favicon: an http(s) address or a
 *                                  small data URL; may be "". Added without a version change:
 *                                  older documents simply lack it.
 * @property {string[]} tags
 * @property {boolean} pinned       Shown in the pinned grid at the top of its space.
 * @property {number} pinOrder      Position in the pinned grid.
 * @property {Visibility} visibleOn
 * @property {number} order
 * @property {IsoDate} updatedAt
 * @property {IsoDate|null} deletedAt
 */

/**
 * @typedef {Object} Synced
 * @property {Space[]} spaces
 * @property {Folder[]} folders
 * @property {Link[]} links
 * @property {import('./settings.js').Settings} settings  Merged as a whole by `updatedAt`.
 */

/**
 * @typedef {'system' | 'light' | 'dark'} Theme
 */

/**
 * @typedef {Object} DeviceLocal
 * @property {string} deviceId      Prefix `de_`; generated once per browser.
 * @property {string} deviceName
 * @property {string[]} deviceTags
 * @property {string|null} activeSpaceId
 * @property {Theme} theme
 * @property {string[]} recents     Ids of recently opened links.
 * @property {Record<string, object>} adapterConfigs  Credentials the user pastes in; never synced.
 */

/**
 * Full document, as saved in localStorage.
 * @typedef {Object} AppDocument
 * @property {number} version
 * @property {IsoDate} updatedAt
 * @property {Synced} synced
 * @property {DeviceLocal} deviceLocal
 */

/**
 * What goes to a remote adapter or an exported file: without `deviceLocal`.
 * @typedef {Object} SyncedEnvelope
 * @property {number} version
 * @property {IsoDate} updatedAt
 * @property {Synced} synced
 */

/**
 * @template T
 * @typedef {{ ok: true, value: T } | { ok: false, issues: string[] }} Result
 */

export {}
