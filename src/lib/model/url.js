// Protocols that can run code when used as an href. They are blocked on every
// link, including those that arrive through import or sync.
const BLOCKED_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:', 'blob:'])

// Schemes that do not use "//" (mailto:hello@…, tel:+34…).
const OPAQUE_SCHEMES = /^(mailto|tel|sms):/i
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i

/**
 * Tells whether a URL can be saved and opened safely.
 * Custom schemes (for example `obsidian://`) are allowed; blocked-list ones are not.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isSafeUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return false
  try {
    return !BLOCKED_PROTOCOLS.has(new URL(value.trim()).protocol)
  } catch {
    return false
  }
}

/**
 * Completes what the user types: `example.com` becomes `https://example.com`.
 * Returns `null` if the result is not a valid, safe URL.
 * @param {string} input
 * @returns {string|null}
 */
export function normalizeUrl(input) {
  const value = String(input ?? '').trim()
  if (!value) return null
  const withScheme =
    HAS_SCHEME.test(value) || OPAQUE_SCHEMES.test(value) ? value : `https://${value}`
  if (!isSafeUrl(withScheme)) return null
  return new URL(withScheme).href
}

/**
 * Hostname to display or to request the favicon. Empty if there is no host.
 * @param {string} url
 * @returns {string}
 */
export function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Longest image stored inside a link (a small uploaded icon, as a data URL). */
export const MAX_ICON_DATA_LENGTH = 32_000

const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i

/**
 * A link's own image: an http(s) address, or a small image saved as a data
 * URL. Returns "" for anything else, so a bad value is dropped, not rejected.
 * @param {unknown} value
 * @returns {string}
 */
export function cleanIconUrl(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.startsWith('data:')) {
    return text.length <= MAX_ICON_DATA_LENGTH && DATA_IMAGE.test(text) ? text : ''
  }
  if (text.length > 2000 || !/^https?:\/\//i.test(text)) return ''
  try {
    return new URL(text).href
  } catch {
    return ''
  }
}
