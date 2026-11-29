// Small text helpers for the UI.

/** plural(1, 'link') → "1 link", plural(2, 'link') → "2 links" */
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "a, b ,, c" → ["a", "b", "c"] */
export function splitList(text) {
  return String(text ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

/** Message to show for something thrown. */
export const errorMessage = (error) => (error instanceof Error ? error.message : String(error))
