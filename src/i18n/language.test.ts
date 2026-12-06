import { describe, expect, it } from 'vitest'
import type { SimpleStorage } from '../progress/storage'
import { LANGUAGE_KEY, initialLanguage, saveLanguage } from './language'

function fakeStorage(saved?: string): SimpleStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (saved !== undefined) data.set(LANGUAGE_KEY, saved)
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) }
}

describe('initialLanguage', () => {
  it('prefers a saved choice over the browser language', () => {
    expect(initialLanguage(fakeStorage('en'), ['sl-SI'])).toBe('en')
    expect(initialLanguage(fakeStorage('sl'), ['en-US'])).toBe('sl')
  })

  it('follows the browser when nothing (valid) is saved', () => {
    expect(initialLanguage(fakeStorage(), ['sl-SI', 'en'])).toBe('sl')
    expect(initialLanguage(fakeStorage(), ['de-DE', 'sl'])).toBe('sl')
    expect(initialLanguage(fakeStorage('klingon'), ['sl'])).toBe('sl')
    expect(initialLanguage(null, ['SL'])).toBe('sl')
  })

  it('falls back to English', () => {
    expect(initialLanguage(fakeStorage(), ['de-DE', 'en-GB'])).toBe('en')
    expect(initialLanguage(null, [])).toBe('en')
  })

  it('survives a storage that throws', () => {
    const broken: SimpleStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(initialLanguage(broken, ['sl'])).toBe('sl')
    expect(() => saveLanguage('sl', broken)).not.toThrow()
  })
})

describe('saveLanguage', () => {
  it('remembers the choice', () => {
    const storage = fakeStorage()
    saveLanguage('sl', storage)
    expect(initialLanguage(storage, ['en'])).toBe('sl')
  })
})
