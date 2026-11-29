// Page titles copied from the browser are noisy: "(865) YouTube",
// "Page design – Figma", "Pull requests · Issues (12)". This keeps
// the useful part. It only runs on titles that come from outside (imported
// bookmarks, dropped links); a title the user types is saved as is.

const LEADING_COUNTER = /^\s*[([]\d+\+?[)\]]\s*/
const TRAILING_COUNTER = /\s*[([]\d+\+?[)\]]\s*$/
const SEPARATORS = [' | ', ' - ', ' – ', ' — ', ' · ', ' • ']

/**
 * @param {string} title
 * @returns {string}
 */
export function cleanTitle(title) {
  let text = String(title ?? '')
    .replace(/\s+/g, ' ')
    .replace(LEADING_COUNTER, '')
    .trim()

  // "Article name - Site": keep the first part when it is long enough to
  // stand on its own; "Site - Home" style titles are left alone.
  for (const separator of SEPARATORS) {
    const index = text.indexOf(separator)
    if (index >= 8) {
      text = text.slice(0, index)
      break
    }
  }
  return text.replace(TRAILING_COUNTER, '').trim()
}
