/**
 * Generates a prefixed identifier, for example `li_3f2c…`.
 * @param {string} prefix
 * @returns {string}
 */
export function createId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`
}

/**
 * Implicit tag of a device. "This device only" stores this tag in
 * `visibleOn`, so it stays valid after syncing.
 * @param {string} deviceId
 * @returns {string}
 */
export function deviceTag(deviceId) {
  return `device:${deviceId}`
}

/** @returns {string} Current date in ISO 8601. */
export function nowIso() {
  return new Date().toISOString()
}
