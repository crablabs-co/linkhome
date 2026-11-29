// Browser bookmarks: the "Netscape bookmark file" HTML that Chrome, Edge,
// Firefox, Safari, Brave and others export. It is parsed with a small
// tokenizer instead of DOMParser so it also runs (and is tested) outside the
// browser.
//
// Bookmarks nest folders without limit; here a space has one level of
// folders. Each bookmark folder becomes a folder named by its path
// ("Dev / Tools"), and the browser's own root folders ("Bookmarks bar",
// "Other bookmarks"…) are dropped from those paths.

import {
  cleanTitle,
  createFolder,
  createLink,
  createSpace,
  hostnameOf,
  live,
  normalizeUrl,
} from '../model/index.js'

const TAG = /<(\/?)([a-z][a-z0-9]*)([^>]*)>/gi
const ATTRIBUTE = /([a-z_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi

// Attributes browsers put on their root folders, plus the names of the roots
// of browsers that mark none (checked in lower case).
const ROOT_ATTRIBUTES = ['personal_toolbar_folder', 'unfiled_bookmarks_folder']
const ROOT_NAMES = new Set([
  'bookmarks bar',
  'bookmarks toolbar',
  'bookmarks menu',
  'other bookmarks',
  'mobile bookmarks',
  'favorites',
  'favorites bar',
  'other favorites',
])

/** Name of the folder for bookmarks that are in no folder. */
export const LOOSE_FOLDER = 'Bookmarks'

/**
 * @typedef {Object} BookmarkFolder
 * @property {string} name   Path of the folder, for example "Dev / Tools".
 * @property {{ url: string, title: string, tags: string[] }[]} links
 */

/**
 * @typedef {Object} ParsedBookmarks
 * @property {BookmarkFolder[]} folders  In file order; only folders with links.
 * @property {number} skipped  Bookmarks that cannot be opened from a page
 *   (bookmarklets, `place:` queries, `data:`…).
 */

/** Whether a text looks like a bookmarks export. */
export function isBookmarksHtml(text) {
  const head = text.slice(0, 2000).toLowerCase()
  return head.includes('netscape-bookmark-file') || /<dl[\s>]/.test(head)
}

/**
 * @param {string} html
 * @returns {ParsedBookmarks}
 */
export function parseBookmarksHtml(html) {
  /** @type {Map<string, BookmarkFolder>} */
  const folders = new Map()
  let skipped = 0

  // Path of the folder being read. A <DL> after an <H3> opens that folder; a
  // <DL> without one (the root) opens nothing, marked with null.
  const stack = []
  let pendingFolder = null

  const pathOf = () => stack.filter(Boolean)
  const tokens = tokenize(html)
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    if (token.type !== 'tag') continue

    if (token.name === 'h3' && !token.closing) {
      const { text, end } = readText(tokens, index, 'h3')
      index = end
      const isRoot =
        stack.filter(Boolean).length === 0 &&
        (ROOT_ATTRIBUTES.some((name) => name in token.attributes) ||
          ROOT_NAMES.has(text.toLowerCase()))
      pendingFolder = { name: text || 'Untitled', isRoot }
    } else if (token.name === 'dl') {
      if (token.closing) stack.pop()
      else {
        stack.push(pendingFolder)
        pendingFolder = null
      }
    } else if (token.name === 'a' && !token.closing) {
      const { text, end } = readText(tokens, index, 'a')
      index = end
      const url = normalizeUrl(token.attributes.href ?? '')
      if (!url || !/^https?:\/\//i.test(url)) {
        skipped++
        continue
      }
      const name = folderName(pathOf())
      if (!folders.has(name)) folders.set(name, { name, links: [] })
      folders.get(name).links.push({
        url,
        title: cleanTitle(text) || hostnameOf(url) || url,
        tags: splitTags(token.attributes.tags),
      })
    }
  }
  return { folders: [...folders.values()], skipped }
}

/**
 * Builds the items to add to the document, without touching it.
 * @param {ParsedBookmarks} parsed
 * @param {import('../model/types.js').Synced} synced  Current content.
 * @param {{ spaceId?: string | null, spaceName?: string, skipDuplicates?: boolean,
 *   now: string }} options  Without `spaceId`, a new space named `spaceName`.
 */
export function planBookmarksImport(parsed, synced, options) {
  const { spaceId = null, spaceName = 'Bookmarks', skipDuplicates = true, now } = options
  const spaces = live(synced.spaces)
  const folders = live(synced.folders)
  const links = live(synced.links)

  // A new space is only created once there is something to put in it.
  const newSpaces = []
  let targetSpaceId = spaceId
  if (targetSpaceId && !spaces.some((space) => space.id === targetSpaceId)) {
    throw new Error(`Item ${targetSpaceId} does not exist`)
  }
  const ensureSpace = () => {
    if (targetSpaceId) return targetSpaceId
    const order = spaces.reduce((max, space) => Math.max(max, space.order + 1), 0)
    const space = createSpace({ name: spaceName.trim() || 'Bookmarks', order }, now)
    newSpaces.push(space)
    return (targetSpaceId = space.id)
  }

  const known = new Set(skipDuplicates ? links.map((link) => link.url) : [])
  const spaceFolders = folders.filter((folder) => folder.spaceId === spaceId)
  let nextFolderOrder = spaceFolders.reduce((max, folder) => Math.max(max, folder.order + 1), 0)
  const newFolders = []
  const newLinks = []
  let duplicates = 0

  for (const source of parsed.folders) {
    const fresh = source.links.filter((link) => {
      if (!skipDuplicates) return true
      if (known.has(link.url)) {
        duplicates++
        return false
      }
      known.add(link.url)
      return true
    })
    if (fresh.length === 0) continue

    // A folder with the same name in that space is reused.
    let folder = spaceFolders.find((candidate) => candidate.name === source.name)
    if (!folder) {
      folder = createFolder(
        { spaceId: ensureSpace(), name: source.name, order: nextFolderOrder++ },
        now,
      )
      newFolders.push(folder)
      spaceFolders.push(folder)
    }
    const siblings = [...links, ...newLinks].filter((link) => link.folderId === folder.id)
    let order = siblings.reduce((max, link) => Math.max(max, link.order + 1), 0)
    for (const link of fresh) {
      newLinks.push(createLink({ folderId: folder.id, ...link, order: order++ }, now))
    }
  }

  return {
    /** Where the links went; null when nothing was added to a new space. */
    spaceId: targetSpaceId,
    spaces: newSpaces,
    folders: newFolders,
    links: newLinks,
    duplicates,
  }
}

// --- Parsing ---------------------------------------------------------------

function tokenize(html) {
  const tokens = []
  let last = 0
  for (const match of html.matchAll(TAG)) {
    if (match.index > last) tokens.push({ type: 'text', value: html.slice(last, match.index) })
    tokens.push({
      type: 'tag',
      closing: match[1] === '/',
      name: match[2].toLowerCase(),
      attributes: readAttributes(match[3]),
    })
    last = match.index + match[0].length
  }
  if (last < html.length) tokens.push({ type: 'text', value: html.slice(last) })
  return tokens
}

function readAttributes(source) {
  const attributes = {}
  for (const match of source.matchAll(ATTRIBUTE)) {
    attributes[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '')
  }
  return attributes
}

/** Text up to the closing tag `name`; returns where it ends. */
function readText(tokens, start, name) {
  let text = ''
  let index = start + 1
  for (; index < tokens.length; index++) {
    const token = tokens[index]
    if (token.type === 'text') text += token.value
    else if (token.name === name && token.closing) break
    // A missing closing tag must not swallow the rest of the file.
    else if (token.name === 'dl' || token.name === 'dt') {
      index--
      break
    }
  }
  return { text: decodeEntities(text).replace(/\s+/g, ' ').trim(), end: index }
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== '#') return NAMED_ENTITIES[code.toLowerCase()] ?? entity
    const point =
      code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity
  })
}

function folderName(path) {
  const names = path[0]?.isRoot && path.length > 1 ? path.slice(1) : path
  if (names.length === 0) return LOOSE_FOLDER
  return names
    .map((folder) => folder.name)
    .join(' / ')
    .slice(0, 200)
}

function splitTags(value) {
  if (!value) return []
  return [
    ...new Set(
      value
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ]
}
