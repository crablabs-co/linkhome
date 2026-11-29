/**
 * In-memory stand-in for localStorage in tests (Vitest runs in Node).
 * @returns {Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>}
 */
export function createMemoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
  }
}
