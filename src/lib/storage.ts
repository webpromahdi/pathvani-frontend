/**
 * Browser storage isolated behind a small interface so services stay
 * environment-agnostic and safe to evaluate during server rendering.
 */
export interface KeyValueStore {
  get<T>(key: string): T | null
  set<T>(key: string, value: T): void
  remove(key: string): void
}

const memory = new Map<string, string>()

function resolveStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null
    return window.localStorage
  } catch {
    return null
  }
}

export const mockPersistence: KeyValueStore = {
  get<T>(key: string) {
    const raw = resolveStorage()?.getItem(key) ?? memory.get(key) ?? null
    if (raw === null) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  },
  set(key, value) {
    const raw = JSON.stringify(value)
    memory.set(key, raw)
    try {
      resolveStorage()?.setItem(key, raw)
    } catch {
      /* storage may be full or blocked; memory fallback still applies */
    }
  },
  remove(key) {
    memory.delete(key)
    try {
      resolveStorage()?.removeItem(key)
    } catch {
      /* ignore */
    }
  },
}
