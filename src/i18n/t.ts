// t.ts: looks up a text by key and fills in its {placeholders}.
//
//   t('q.network', { address: '10.0.0.5', prefix: 8 })
//   -> 'What is the network address of 10.0.0.5/8?'
//
// For now this always uses English. Step 6 adds language switching.

import { en, type MessageKey } from './en'

export type { MessageKey }

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  // /\{(\w+)\}/g finds every {word}. For each one we look up the value;
  // if there is no value we leave the {word} as it is, so the mistake is visible.
  return en[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in params ? String(params[name]) : placeholder,
  )
}

/**
 * Writes a big number with thousands separators: 18446744073709551616 ->
 * "18,446,744,073,709,551,616". Works for normal numbers and BigInt.
 * (Slovenian uses dots instead of commas; Step 6 switches the locale.)
 */
export function formatNumber(value: number | bigint): string {
  return value.toLocaleString('en-US')
}
