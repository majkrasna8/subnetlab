// language.ts: which language to start with, and remembering the choice.

import type { SimpleStorage } from '../progress/storage'
import { LANGUAGES, type Lang } from './translate'

export const LANGUAGE_KEY = 'subnetlab.language'

function isLang(value: unknown): value is Lang {
  // "value is Lang" is a type guard: after `if (isLang(x))`, TypeScript knows x is a Lang.
  return LANGUAGES.includes(value as Lang)
}

/**
 * 1. A language the user picked before (saved in storage) wins.
 * 2. Otherwise follow the browser: "sl" or "sl-SI" -> Slovenian.
 * 3. Otherwise English.
 */
export function initialLanguage(storage: SimpleStorage | null, browserLanguages: readonly string[]): Lang {
  try {
    const saved = storage?.getItem(LANGUAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // storage blocked: fall through to the browser language
  }
  const prefersSlovenian = browserLanguages.some((code) => code.toLowerCase().startsWith('sl'))
  return prefersSlovenian ? 'sl' : 'en'
}

export function saveLanguage(lang: Lang, storage: SimpleStorage | null): void {
  try {
    storage?.setItem(LANGUAGE_KEY, lang)
  } catch {
    // not saved; the app still works
  }
}

/** The browser's preferred languages, most preferred first, e.g. ["sl-SI", "en"]. */
export function browserLanguages(): readonly string[] {
  return typeof navigator === 'undefined' ? [] : navigator.languages
}
