// Appearance and behavior settings shared by every device (`synced.settings`).
// The light/dark theme is not here: it belongs to each device (`deviceLocal`).
//
// Settings are read leniently: an unknown or invalid value falls back to its
// default instead of rejecting the whole document, so a setting written by a
// newer version never locks anyone out of their links.

import { isIsoDate, isPlainObject } from './guards.js'
import { isSafeUrl } from './url.js'

/** Accent colors. The key is stored; the value is the CSS color. */
export const ACCENTS = Object.freeze({
  blue: '#2563eb',
  indigo: '#4f46e5',
  violet: '#7c3aed',
  pink: '#db2777',
  red: '#dc2626',
  orange: '#ea580c',
  amber: '#d97706',
  green: '#16a34a',
  teal: '#0d9488',
  slate: '#475569',
})

/**
 * Page backgrounds, in the order the settings show them.
 * - `gradient` and `solid` presets have a light and a dark version.
 * - `color` uses `backgroundColor` (any hex color, the same on both themes).
 * - `image` uses `backgroundImage` (an http(s) URL).
 */
export const BACKGROUNDS = Object.freeze({
  none: { label: 'None', kind: 'none', light: '', dark: '' },
  dawn: {
    label: 'Dawn',
    kind: 'gradient',
    light: 'linear-gradient(135deg, #fde2e4 0%, #fff1e6 50%, #e2ece9 100%)',
    dark: 'linear-gradient(135deg, #3b1f2b 0%, #2a2133 50%, #1b2a2f 100%)',
  },
  ocean: {
    label: 'Ocean',
    kind: 'gradient',
    light: 'linear-gradient(135deg, #dbeafe 0%, #e0f2fe 50%, #ccfbf1 100%)',
    dark: 'linear-gradient(135deg, #0b1d3a 0%, #0c2a3d 50%, #0b2e2b 100%)',
  },
  forest: {
    label: 'Forest',
    kind: 'gradient',
    light: 'linear-gradient(135deg, #dcfce7 0%, #ecfccb 50%, #fef9c3 100%)',
    dark: 'linear-gradient(135deg, #0f2a1d 0%, #1a2b14 50%, #2a2a12 100%)',
  },
  dusk: {
    label: 'Dusk',
    kind: 'gradient',
    light: 'linear-gradient(135deg, #ede9fe 0%, #fae8ff 50%, #ffe4e6 100%)',
    dark: 'linear-gradient(135deg, #1e1b4b 0%, #2e1065 50%, #3b0a2a 100%)',
  },
  sand: { label: 'Sand', kind: 'solid', light: '#f3eee4', dark: '#1f1b16' },
  mist: { label: 'Mist', kind: 'solid', light: '#e9edf2', dark: '#16191e' },
  sky: { label: 'Sky', kind: 'solid', light: '#e3eefb', dark: '#0f1a2b' },
  mint: { label: 'Mint', kind: 'solid', light: '#e2f4ea', dark: '#0f2019' },
  blush: { label: 'Blush', kind: 'solid', light: '#fbe8eb', dark: '#29151a' },
  color: { label: 'Custom', kind: 'color', light: '', dark: '' },
  image: { label: 'Image', kind: 'image', light: '', dark: '' },
})

/** Custom background color used until the user picks one. */
export const DEFAULT_BACKGROUND_COLOR = '#64748b'

/**
 * `#abc` or `#aabbcc` (with or without "#", any case) as `#aabbcc`; `null` if
 * it is not a hex color.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeHexColor(value) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value ?? '').trim())
  if (!match) return null
  const hex = match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1]
  return `#${hex.toLowerCase()}`
}

/**
 * Whether a hex color is dark, by its relative luminance (WCAG). Used to warn
 * when a custom background would make the text of the current theme hard to read.
 * @param {string} hex  `#aabbcc`
 * @returns {boolean}
 */
export function isDarkColor(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18
}

/** Web search engines. `%s` is replaced with the query. */
export const SEARCH_ENGINES = Object.freeze({
  duckduckgo: { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  google: { label: 'Google', url: 'https://www.google.com/search?q=%s' },
  bing: { label: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  startpage: { label: 'Startpage', url: 'https://www.startpage.com/search?q=%s' },
  ecosia: { label: 'Ecosia', url: 'https://www.ecosia.org/search?q=%s' },
  custom: { label: 'Custom URL', url: '' },
})

/**
 * Where link icons come from. `site` asks each site for its own favicon, so
 * no third party learns which sites you have saved.
 */
export const FAVICON_SOURCES = Object.freeze({
  site: 'From each site',
  duckduckgo: 'DuckDuckGo icon service',
  google: 'Google icon service',
  none: 'Letters only',
})

export const DENSITIES = Object.freeze(['comfortable', 'compact'])
export const ICON_SHAPES = Object.freeze(['rounded', 'circle'])

/** Folder columns on wide screens; 0 means automatic. */
export const MAX_COLUMNS = 6

/**
 * @typedef {Object} Settings
 * @property {string} title            Browser tab title ("" uses the default).
 * @property {keyof typeof ACCENTS} accent
 * @property {keyof typeof BACKGROUNDS} background
 * @property {string} backgroundColor  Hex color when `background` is "color".
 * @property {string} backgroundImage  Image URL when `background` is "image".
 * @property {'comfortable' | 'compact'} density
 * @property {'rounded' | 'circle'} iconShape
 * @property {number} columns          0 (auto) to MAX_COLUMNS.
 * @property {boolean} showSearch
 * @property {boolean} focusSearch    Put the cursor in the search box when the page opens.
 * @property {boolean} showPinned
 * @property {keyof typeof SEARCH_ENGINES} searchEngine
 * @property {string} searchUrl        Custom engine URL with `%s`.
 * @property {boolean} openInNewTab
 * @property {keyof typeof FAVICON_SOURCES} faviconSource
 * @property {string} updatedAt
 */

/** Date of the default settings: any real change made anywhere wins over them. */
export const SETTINGS_EPOCH = new Date(0).toISOString()

/** @returns {Settings} */
export function createSettings(updatedAt = SETTINGS_EPOCH) {
  return {
    title: '',
    accent: 'blue',
    background: 'none',
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    backgroundImage: '',
    density: 'comfortable',
    iconShape: 'rounded',
    columns: 0,
    showSearch: true,
    focusSearch: true,
    showPinned: true,
    searchEngine: 'duckduckgo',
    searchUrl: '',
    openInNewTab: false,
    faviconSource: 'site',
    updatedAt,
  }
}

/**
 * Returns complete, valid settings from any input. Never fails.
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const defaults = createSettings()
  if (!isPlainObject(raw)) return defaults
  const oneOf = (value, options, fallback) => (options.includes(value) ? value : fallback)
  const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback)
  const text = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

  const backgroundImage = text(raw.backgroundImage, 2000)
  const searchUrl = text(raw.searchUrl, 2000)
  return {
    title: text(raw.title, 100),
    accent: oneOf(raw.accent, Object.keys(ACCENTS), defaults.accent),
    background: oneOf(raw.background, Object.keys(BACKGROUNDS), defaults.background),
    backgroundColor: normalizeHexColor(raw.backgroundColor) ?? defaults.backgroundColor,
    backgroundImage: isHttpUrl(backgroundImage) ? backgroundImage : '',
    density: oneOf(raw.density, DENSITIES, defaults.density),
    iconShape: oneOf(raw.iconShape, ICON_SHAPES, defaults.iconShape),
    columns:
      Number.isInteger(raw.columns) && raw.columns >= 0 && raw.columns <= MAX_COLUMNS
        ? raw.columns
        : defaults.columns,
    showSearch: bool(raw.showSearch, defaults.showSearch),
    focusSearch: bool(raw.focusSearch, defaults.focusSearch),
    showPinned: bool(raw.showPinned, defaults.showPinned),
    searchEngine: oneOf(raw.searchEngine, Object.keys(SEARCH_ENGINES), defaults.searchEngine),
    searchUrl: isHttpUrl(searchUrl) && searchUrl.includes('%s') ? searchUrl : '',
    openInNewTab: bool(raw.openInNewTab, defaults.openInNewTab),
    faviconSource: oneOf(raw.faviconSource, Object.keys(FAVICON_SOURCES), defaults.faviconSource),
    updatedAt: isIsoDate(raw.updatedAt) ? raw.updatedAt : defaults.updatedAt,
  }
}

function isHttpUrl(value) {
  return isSafeUrl(value) && /^https?:\/\//i.test(value)
}
