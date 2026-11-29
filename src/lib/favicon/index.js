// Link icons. By default each site is asked for its own `/favicon.ico`, so no
// third party learns which sites are saved (and the site only sees a request
// you would make anyway by visiting it). If that fails, the UI shows a letter
// on a color derived from the domain.

import { cleanTitle, hostnameOf } from '../model/index.js'

/**
 * @param {string} url
 * @param {keyof typeof import('../model/settings.js').FAVICON_SOURCES} source
 * @returns {string|null}  `null` when there is no image to try.
 */
export function faviconUrl(url, source) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) return null
  const host = encodeURIComponent(parsed.hostname)
  switch (source) {
    case 'site':
      // An http page cannot load images from https://…, so keep the page scheme.
      return `${parsed.origin}/favicon.ico`
    case 'duckduckgo':
      return `https://icons.duckduckgo.com/ip3/${host}.ico`
    case 'google':
      return `https://www.google.com/s2/favicons?domain=${host}&sz=64`
    default:
      return null
  }
}

/**
 * Letter shown when there is no icon: first letter of the title, or of the domain.
 * @param {string} title
 * @param {string} url
 */
export function letterOf(title, url) {
  const source = cleanTitle(title) || hostnameOf(url) || '?'
  const match = source.match(/[\p{L}\p{N}]/u)
  return (match ? match[0] : source[0]).toUpperCase()
}

/** Hues that read well with white text in both themes. */
const HUES = [210, 250, 280, 320, 0, 25, 40, 140, 170, 195]

/**
 * Stable color for a domain, so the same site always gets the same color.
 * @param {string} url
 * @returns {string}  A CSS color.
 */
export function colorOf(url) {
  const key = hostnameOf(url) || String(url ?? '')
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return `hsl(${HUES[hash % HUES.length]} 55% 45%)`
}
