/** Whether a keyboard event comes from a place where the user types. */
export function isEditable(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  )
}

/** Whether a modal dialog is open. */
export function isDialogOpen() {
  return document.querySelector('dialog[open]') !== null
}

export const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/**
 * Opens a URL like a link would.
 * @param {string} url
 * @param {boolean} newTab
 */
export function openUrl(url, newTab) {
  if (newTab) window.open(url, '_blank', 'noopener,noreferrer')
  else window.location.assign(url)
}

/** Downloads text as a file. */
export function downloadText(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename })
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
