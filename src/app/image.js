// Turns an image the user picks into a small icon saved inside the link, so it
// needs no server and travels with backups.

import { MAX_ICON_DATA_LENGTH } from '../lib/model/index.js'

/** Side of the saved icon, in pixels: sharp at twice the largest icon shown. */
const ICON_SIZE = 64

/**
 * Reads an image file and returns it as a square PNG (or WebP/JPEG if smaller)
 * data URL, scaled to fit and centered on a transparent background.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function imageFileToIcon(file) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    try {
      await image.decode()
    } catch {
      throw new Error('This file is not an image the browser can read.')
    }
    // An SVG without a size reports 0: draw it at the full size.
    const width = image.naturalWidth || ICON_SIZE
    const height = image.naturalHeight || ICON_SIZE
    const scale = Math.min(ICON_SIZE / width, ICON_SIZE / height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = ICON_SIZE
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot resize images.')
    context.imageSmoothingQuality = 'high'
    context.drawImage(
      image,
      (ICON_SIZE - width * scale) / 2,
      (ICON_SIZE - height * scale) / 2,
      width * scale,
      height * scale,
    )
    for (const [type, quality] of [
      ['image/png', undefined],
      ['image/webp', 0.9],
      ['image/jpeg', 0.85],
    ]) {
      const data = canvas.toDataURL(type, quality)
      // Browsers that cannot encode a type fall back to PNG.
      if (data.startsWith(`data:${type};`) && data.length <= MAX_ICON_DATA_LENGTH) return data
    }
    throw new Error('This image is too detailed to save as an icon. Try a simpler one.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
