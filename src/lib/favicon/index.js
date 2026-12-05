// Link icons. By default each site is asked for its own icon, so no third
// party learns which sites are saved (and the site only sees a request you
// would make anyway by visiting it). Many sites have no `/favicon.ico` and
// only declare their icon in their HTML, which a page cannot read from another
// site, so a few common addresses are tried in order (and the one that worked
// is remembered, see memory.js). If they all fail, the UI shows a letter on a
// color derived from the domain.

import { cleanTitle, hostnameOf } from '../model/index.js'

/**
 * Images to try for a link, best first. Empty when there is none to try.
 * @param {string} url
 * @param {keyof typeof import('../model/settings.js').FAVICON_SOURCES} source
 * @returns {string[]}
 */
export function faviconCandidates(url, source) {
  const parsed = webUrl(url)
  if (!parsed || source === 'none') return []
  const service = source === 'site' ? null : serviceIconUrl(url, source)
  return service ? [service, ...siteCandidates(parsed)] : siteCandidates(parsed)
}

/**
 * The icon a third-party service has for a link's site.
 * @param {string} url
 * @param {'duckduckgo' | 'google'} service
 * @returns {string|null}
 */
export function serviceIconUrl(url, service) {
  const parsed = webUrl(url)
  if (!parsed) return null
  const host = encodeURIComponent(parsed.hostname)
  if (service === 'duckduckgo') return `https://icons.duckduckgo.com/ip3/${host}.ico`
  if (service === 'google') return `https://www.google.com/s2/favicons?domain=${host}&sz=64`
  return null
}

/** @param {string} url @returns {URL|null} */
function webUrl(url) {
  try {
    const parsed = new URL(url)
    return /^https?:$/.test(parsed.protocol) && parsed.hostname ? parsed : null
  } catch {
    return null
  }
}

/**
 * Where sites usually keep their icon, most common first: `/favicon.ico`, the
 * icon Apple devices use, and the files that frameworks such as Next.js and
 * Vite serve (`/icon.png`, `/favicon.svg`…). An http page cannot load images
 * from https://…, so the page scheme is kept.
 */
const SITE_PATHS = [
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icon.png',
  '/icon.svg',
  '/favicon.svg',
  '/favicon.png',
]

/** @param {URL} parsed */
function siteCandidates(parsed) {
  const { protocol, origin, hostname, port } = parsed
  const candidates = SITE_PATHS.map((path) => origin + path)
  // docs.example.com or www.example.com may have no icon of their own, but
  // example.com does. Some sites also forbid other pages to show their icon
  // (Gmail does), and then the parent's icon is the closest one.
  const labels = hostname.split('.')
  const isIp = /^[\d.]+$/.test(hostname) || hostname.includes(':')
  if (!isIp && labels.length > 2) {
    const parent = labels.slice(1).join('.')
    candidates.push(`${protocol}//${parent}${port ? `:${port}` : ''}/favicon.ico`)
  }
  return candidates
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
