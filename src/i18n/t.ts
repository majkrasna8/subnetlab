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
