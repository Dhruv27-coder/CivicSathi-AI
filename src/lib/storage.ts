/**
 * Minimal structural storage interface so pure storage modules can be tested
 * in Node without DOM types, while still working with browser storage.
 */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

type StorageKind = 'localStorage' | 'sessionStorage'

function readStorage(kind: StorageKind): StorageLike | null {
  try {
    const holder = globalThis as unknown as Partial<Record<StorageKind, StorageLike>>
    const store = holder[kind]
    return store ?? null
  } catch {
    return null
  }
}

export function getLocalStorage(): StorageLike | null {
  return readStorage('localStorage')
}

export function getSessionStorage(): StorageLike | null {
  return readStorage('sessionStorage')
}
