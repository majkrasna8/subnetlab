// I18nProvider.tsx: holds the current language in state and shares it via context.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { browserStorage, type SimpleStorage } from '../progress/storage'
import { I18nContext, makeI18n } from './context'
import { browserLanguages, initialLanguage, saveLanguage } from './language'
import type { Lang } from './translate'

interface Props {
  children: ReactNode
  storage?: SimpleStorage | null
}

export function I18nProvider({ children, storage = browserStorage() }: Props) {
  const [lang, setLang] = useState<Lang>(() => initialLanguage(storage, browserLanguages()))

  // After every language change: remember it, and set <html lang="sl">.
  // The lang attribute tells screen readers how to pronounce the text,
  // and browsers which dictionary to use for hyphenation.
  useEffect(() => {
    saveLanguage(lang, storage)
    document.documentElement.lang = lang
  }, [lang, storage])

  // useMemo keeps the same object until `lang` changes. Without it, every
  // render would create a new object and re-render every component that
  // uses the context, even when nothing changed.
  const value = useMemo(() => makeI18n(lang, setLang), [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
