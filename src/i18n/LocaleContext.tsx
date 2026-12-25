import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Locale } from '../../shared/types.ts'
import { LOCALES } from '../../shared/types.ts'
import { LocaleContext, type LocaleContextValue } from './locale-context.ts'
import { MESSAGES, type MessageKey } from './messages.ts'

const STORAGE_KEY = 'civicsathi.locale'

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored && (LOCALES as readonly string[]).includes(stored)) return stored as Locale
  } catch {
    // Private mode or storage disabled: fall through to the default.
  }
  return 'en'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not fatal: the choice simply will not persist.
    }
  }, [])

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key: MessageKey) => MESSAGES[locale][key],
    }),
    [locale, setLocale],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
