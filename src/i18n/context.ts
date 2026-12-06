// context.ts: makes the current language available to every component.
//
// React Context is a way to pass a value deep down the component tree
// without handing it through every component's props. The provider
// (I18nProvider.tsx) puts the value in; any component reads it with:
//
//   const { t, formatNumber } = useI18n()
//   <p>{t('practice.correct')}</p>

import { createContext, useContext } from 'react'
import type { MessageKey } from './en'
import { formatNumber, translate, type Lang, type MessageParams } from './translate'

export interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: MessageKey, params?: MessageParams) => string
  formatNumber: (value: number | bigint) => string
}

/** Builds the value for one language. */
export function makeI18n(lang: Lang, setLang: (lang: Lang) => void): I18n {
  return {
    lang,
    setLang,
    t: (key, params) => translate(lang, key, params),
    formatNumber: (value) => formatNumber(lang, value),
  }
}

// The default value is used when there is no provider above a component.
// That happens in tests that render a single page: they simply get English.
export const I18nContext = createContext<I18n>(makeI18n('en', () => {}))

export function useI18n(): I18n {
  return useContext(I18nContext)
}
