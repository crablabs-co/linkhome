// Remembers, per site, which icon address worked, so the next time the page
// opens it asks for that one first instead of going through the whole list;
// and that none worked, so a site without an icon is not asked again for a
// few days. It is a cache of this browser only: not part of the document, not
// synced and not in backups. Losing it only means trying the list again.

const STORAGE_KEY = 'linkhome:favicons'
const DAY = 24 * 60 * 60 * 1000
/** A found icon is checked again after this long (its address may change). */
const FOUND_FOR = 30 * DAY
/** A site with no icon is asked again after this long. */
const MISSING_FOR = 3 * DAY
const MAX_ENTRIES = 1000

/**
 * @typedef {{ src: string, at: number }} Entry  `src` is "" when nothing loaded.
 */

/**
 * @param {{ storage?: Pick<Storage, 'getItem' | 'setItem'> | null, now?: () => number }} [options]
 */
export function createIconMemory({ storage = defaultStorage(), now = Date.now } = {}) {
  /** @type {Record<string, Entry>} */
  let entries = read()

  function read() {
    try {
      const value = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '{}')
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
    } catch {
      return {}
    }
  }

  function write(key, src) {
    const current = entries[key]
    // Rewrite a known answer only once a day, so loading a page full of icons
    // does not save the cache again for each one.
    if (current && current.src === src && now() - current.at < DAY) return
    entries = { ...entries, [key]: { src, at: now() } }
    const keys = Object.keys(entries)
    if (keys.length > MAX_ENTRIES) {
      keys
        .sort((a, b) => entries[a].at - entries[b].at)
        .slice(0, keys.length - MAX_ENTRIES)
        .forEach((old) => delete entries[old])
    }
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // Full or unavailable storage: the icons still work, just without memory.
    }
  }

  return {
    /**
     * The candidates in the order to try them: the one that worked last time
     * first, or none if none worked recently.
     * @param {string[]} candidates  From `faviconCandidates`; the first one is the key.
     * @param {{ retry?: boolean }} [options]  `retry` ignores a remembered failure.
     * @returns {string[]}
     */
    order(candidates, { retry = false } = {}) {
      const entry = candidates.length ? entries[candidates[0]] : undefined
      if (!entry || typeof entry.src !== 'string' || typeof entry.at !== 'number') {
        return candidates
      }
      const age = now() - entry.at
      if (!entry.src) return !retry && age < MISSING_FOR ? [] : candidates
      if (age >= FOUND_FOR || !candidates.includes(entry.src)) return candidates
      return [entry.src, ...candidates.filter((candidate) => candidate !== entry.src)]
    },
    /** @param {string[]} candidates @param {string} src  The one that loaded. */
    found(candidates, src) {
      if (candidates.length) write(candidates[0], src)
    },
    /** @param {string[]} candidates  All of them failed. */
    missing(candidates) {
      if (candidates.length) write(candidates[0], '')
    },
  }
}

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}
