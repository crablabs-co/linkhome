/**
 * @param {unknown} value
 * @returns {value is Record<string, any>}
 */
export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isIsoDate(value) {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value))
}
