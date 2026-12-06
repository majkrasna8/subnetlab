// translate.ts: turns a message key into text in the chosen language.
//
// Template syntax (used in en.ts and sl.ts):
//
//   {name}                 -> the value of `name`. Numbers are formatted for
//                             the language: 4094 -> "4,094" (en) / "4.094" (sl)
//   {name|one:# bit|other:# bits}
//                          -> a PLURAL: picks the form that fits the number,
//                             and "#" inside the form becomes the number.
//
// Which form fits is decided by Intl.PluralRules, built into every browser.
// English has two forms ("one", "other"). Slovenian has four:
//   one   1, 101, 201 ...      1 bit
//   two   2, 102, 202 ...      2 bita
//   few   3, 4, 103, 104 ...   3 biti
//   other 0, 5-100, 105 ...    5 bitov

import { en, type MessageKey } from './en'
import { sl } from './sl'

export type Lang = 'sl' | 'en'
export const LANGUAGES: Lang[] = ['sl', 'en']

/** Each language's name in that language, for the switcher (not translated on purpose). */
export const LANGUAGE_NAMES: Record<Lang, string> = { sl: 'Slovenščina', en: 'English' }

export type MessageParams = Record<string, string | number | bigint>

const messages: Record<Lang, Record<MessageKey, string>> = { en, sl }

// Creating these objects is relatively slow, so we make them once and reuse them.
const pluralRules: Record<Lang, Intl.PluralRules> = {
  en: new Intl.PluralRules('en'),
  sl: new Intl.PluralRules('sl'),
}
const numberFormats: Record<Lang, Intl.NumberFormat> = {
  en: new Intl.NumberFormat('en-US'),
  sl: new Intl.NumberFormat('sl-SI'),
}

/** 18446744073709551616 -> "18,446,744,073,709,551,616" (en) or "18.446.744.073.709.551.616" (sl). */
export function formatNumber(lang: Lang, value: number | bigint): string {
  return numberFormats[lang].format(value)
}

function formatValue(lang: Lang, value: string | number | bigint): string {
  return typeof value === 'string' ? value : formatNumber(lang, value)
}

/** Picks the plural form, e.g. ("sl", 3, "|one:# bit|few:# biti|other:# bitov") -> "3 biti". */
function choosePlural(lang: Lang, value: string | number | bigint, formsText: string): string | null {
  // "|one:# bit|other:# bits" -> { one: '# bit', other: '# bits' }
  const forms: Record<string, string> = {}
  for (const part of formsText.slice(1).split('|')) {
    const colon = part.indexOf(':')
    forms[part.slice(0, colon)] = part.slice(colon + 1)
  }
  const category = pluralRules[lang].select(Number(value)) // 'one' | 'two' | 'few' | 'other' ...
  const form = forms[category] ?? forms.other
  return form === undefined ? null : form.replaceAll('#', formatValue(lang, value))
}

export function translate(lang: Lang, key: MessageKey, params: MessageParams = {}): string {
  // \{(\w+)       "{" and the parameter name
  // ((?:\|[^}]*)?) optionally "|" followed by plural forms, up to the closing brace
  // \}            "}"
  return messages[lang][key].replace(/\{(\w+)((?:\|[^}]*)?)\}/g, (placeholder, name: string, forms: string) => {
    // A missing value stays visible as {name}, so the mistake is easy to spot.
    if (!(name in params)) return placeholder
    const value = params[name]
    if (forms === '') return formatValue(lang, value)
    return choosePlural(lang, value, forms) ?? placeholder
  })
}
