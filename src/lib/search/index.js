// Search over the links visible on this device, in every space.
//
// - Every word must match the title, the URL, a tag, the folder or the space.
// - `#tag` only keeps links with that tag (prefix match: `#cli` finds `client`).
// - Results are ranked: title start > title word > title > tag > host > rest.
// Accents and case are ignored ("diseno" finds "Diseño").

import { SEARCH_ENGINES, hostnameOf, normalizeUrl } from '../model/index.js'

/** @param {string} text */
export function fold(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * @param {string} query
 * @returns {{ words: string[], tags: string[] }}
 */
export function parseQuery(query) {
  const words = []
  const tags = []
  for (const token of fold(query).split(/\s+/).filter(Boolean)) {
    if (token.startsWith('#') && token.length > 1) tags.push(token.slice(1))
    else if (token !== '#') words.push(token)
  }
  return { words, tags }
}

/**
 * @template {{ link: import('../model/types.js').Link, folder: { name: string },
 *   space: { name: string } }} E
 * @param {E[]} entries  From `selectVisibleEntries`.
 * @param {string} query
 * @param {{ limit?: number }} [options]
 * @returns {E[]}
 */
export function searchEntries(entries, query, { limit = 8 } = {}) {
  const { words, tags } = parseQuery(query)
  if (!words.length && !tags.length) return []

  const scored = []
  for (const entry of entries) {
    const { link } = entry
    const linkTags = link.tags.map(fold)
    if (!tags.every((tag) => linkTags.some((linkTag) => linkTag.startsWith(tag)))) continue

    const title = fold(link.title)
    const host = fold(hostnameOf(link.url))
    const url = fold(link.url)
    const context = `${fold(entry.folder.name)} ${fold(entry.space.name)}`
    let score = 0
    let matchesAll = true
    for (const word of words) {
      const points = title.startsWith(word)
        ? 60
        : title.split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(word))
          ? 40
          : title.includes(word)
            ? 30
            : linkTags.some((tag) => tag.startsWith(word))
              ? 25
              : host.includes(word)
                ? 20
                : url.includes(word) || context.includes(word)
                  ? 5
                  : 0
      if (!points) {
        matchesAll = false
        break
      }
      score += points
    }
    if (matchesAll) scored.push({ entry, score: score + (link.pinned ? 3 : 0) })
  }

  return scored
    .sort((a, b) => b.score - a.score || a.entry.link.title.localeCompare(b.entry.link.title))
    .slice(0, limit)
    .map(({ entry }) => entry)
}

/**
 * Tells whether the text typed in the search box is meant as an address:
 * "example.com", "localhost:3000", "https://…". Plain words are not.
 * @param {string} text
 * @returns {string|null}  The normalized URL, or `null`.
 */
export function asUrl(text) {
  const value = String(text ?? '').trim()
  if (!value || /\s/.test(value)) return null
  const looksLikeUrl =
    /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ||
    /^localhost(:\d+)?(\/|$)/i.test(value) ||
    /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(:\d+)?(\/|$)/i.test(value) ||
    /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/|$)/.test(value)
  return looksLikeUrl ? normalizeUrl(value) : null
}

/**
 * @param {import('../model/settings.js').Settings} settings
 * @param {string} query
 * @returns {string}
 */
export function webSearchUrl(settings, query) {
  const template =
    settings.searchEngine === 'custom'
      ? settings.searchUrl || SEARCH_ENGINES.duckduckgo.url
      : SEARCH_ENGINES[settings.searchEngine]?.url || SEARCH_ENGINES.duckduckgo.url
  return template.replace('%s', encodeURIComponent(query.trim()))
}

/** @param {import('../model/settings.js').Settings} settings */
export function webSearchLabel(settings) {
  if (settings.searchEngine === 'custom') {
    return settings.searchUrl ? hostnameOf(settings.searchUrl) : SEARCH_ENGINES.duckduckgo.label
  }
  return SEARCH_ENGINES[settings.searchEngine]?.label ?? SEARCH_ENGINES.duckduckgo.label
}
