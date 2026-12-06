import { describe, expect, it } from 'vitest'
import { en, type MessageKey } from './en'
import { sl } from './sl'
import { formatNumber, translate } from './translate'

const keys = Object.keys(en) as MessageKey[]

/** All {placeholder} names in a template, e.g. "{a} and {b|one:...}" -> ["a", "b"]. */
function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()
}

/** All plural blocks in a template: { name, categories }. */
function plurals(template: string) {
  return [...template.matchAll(/\{(\w+)\|([^}]*)\}/g)].map((m) => ({
    name: m[1],
    categories: m[2].split('|').map((form) => form.slice(0, form.indexOf(':'))),
  }))
}

describe('dictionaries', () => {
  it('Slovenian has exactly the same keys as English', () => {
    expect(Object.keys(sl).sort()).toEqual([...keys].sort())
  })

  it('uses the same placeholders in both languages', () => {
    for (const key of keys) {
      expect(placeholders(sl[key]), key).toEqual(placeholders(en[key]))
    }
  })

  it('has no empty texts', () => {
    for (const key of keys) {
      expect(en[key].trim(), key).not.toBe('')
      expect(sl[key].trim(), key).not.toBe('')
    }
  })

  it('uses only plural categories that exist in each language, always including "other"', () => {
    const allowed = { en: ['one', 'other'], sl: ['one', 'two', 'few', 'other'] }
    for (const [lang, dictionary] of [['en', en], ['sl', sl]] as const) {
      for (const key of keys) {
        for (const plural of plurals(dictionary[key])) {
          expect(plural.categories, `${lang} ${key}`).toContain('other')
          for (const category of plural.categories) {
            expect(allowed[lang], `${lang} ${key}: ${category}`).toContain(category)
          }
        }
      }
    }
  })

  it('gives Slovenian plurals all four forms whenever it uses one', () => {
    for (const key of keys) {
      for (const plural of plurals(sl[key])) {
        expect(plural.categories.sort(), key).toEqual(['few', 'one', 'other', 'two'])
      }
    }
  })
})

describe('translate', () => {
  it('fills in placeholders', () => {
    expect(translate('en', 'q.network', { address: '10.1.2.3', prefix: 8 })).toBe('What is the network address of 10.1.2.3/8?')
    expect(translate('sl', 'q.network', { address: '10.1.2.3', prefix: 8 })).toBe('Kateri je naslov omrežja za 10.1.2.3/8?')
  })

  it('leaves a missing placeholder visible', () => {
    expect(translate('en', 'practice.correctAnswerIs')).toBe('The correct answer is {answer}.')
  })

  it('formats numbers per language', () => {
    expect(translate('en', 'calc.vlsmFree', { free: 4094 })).toBe('Free addresses left in the network: 4,094.')
    // Slovenian groups only numbers with 5+ digits: 4094, but 40.940 (CLDR minimumGroupingDigits = 2).
    expect(translate('sl', 'calc.vlsmFree', { free: 4094 })).toBe('Prostih naslovov v omrežju: 4094.')
    expect(translate('sl', 'calc.vlsmFree', { free: 40940 })).toBe('Prostih naslovov v omrežju: 40.940.')
    expect(formatNumber('sl', 2n ** 64n)).toBe('18.446.744.073.709.551.616')
    expect(formatNumber('en', 2n ** 64n)).toBe('18,446,744,073,709,551,616')
  })

  it('picks English plural forms', () => {
    const bits = (n: number) => translate('en', 'calc.bits', { network: n, host: 32 - n })
    expect(bits(31)).toBe('31 network bits + 1 host bit')
    expect(bits(1)).toBe('1 network bit + 31 host bits')
  })

  it.each([
    [1, '1 omrežni bit'],
    [2, '2 omrežna bita'],
    [3, '3 omrežni biti'],
    [4, '4 omrežni biti'],
    [5, '5 omrežnih bitov'],
    [24, '24 omrežnih bitov'],
    [101, '101 omrežni bit'], // Slovenian looks at the last two digits
    [102, '102 omrežna bita'],
    [103, '103 omrežni biti'],
    [111, '111 omrežnih bitov'],
  ])('picks the Slovenian plural form for %i', (n, expected) => {
    expect(translate('sl', 'calc.bits', { network: n, host: 0 })).toBe(`${expected} + 0 gostiteljskih bitov`)
  })

  it('replaces # in a plural form and handles whole phrases', () => {
    expect(translate('sl', 'step.v6CountGroups', { written: 2, missing: 6, result: 'x' })).toBe(
      'Zapisani sta 2 skupini, zato "::" nadomešča 8 − 2 = 6 ničelnih skupin: x',
    )
    expect(translate('sl', 'step.v6CountGroups', { written: 3, missing: 5, result: 'x' })).toBe(
      'Zapisane so 3 skupine, zato "::" nadomešča 8 − 3 = 5 ničelnih skupin: x',
    )
  })

  it('formats big numbers in plurals too', () => {
    expect(translate('en', 'calc.splitSummary', { bits: 16, count: 65536, prefix: 24, size: 256, usable: 254 })).toBe(
      'Borrow 16 bits: 65,536 subnets of /24, each with 256 addresses (254 usable hosts).',
    )
  })
})
