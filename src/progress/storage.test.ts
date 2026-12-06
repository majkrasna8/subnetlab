import { describe, expect, it } from 'vitest'
import { emptyProgress, recordAnswer } from './progress'
import { STORAGE_KEY, loadProgress, saveProgress, type SimpleStorage } from './storage'

/** A fake localStorage: just a Map with the same two methods. */
function fakeStorage(initial?: string): SimpleStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
}

/** A storage that throws on every call, like Safari in some private modes. */
const brokenStorage: SimpleStorage = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
}

describe('saveProgress / loadProgress', () => {
  it('saves and loads the same progress', () => {
    const storage = fakeStorage()
    const progress = recordAnswer(recordAnswer(emptyProgress(), 'hard', true), 'easy', false)
    saveProgress(progress, storage)
    expect(storage.data.has(STORAGE_KEY)).toBe(true)
    expect(loadProgress(storage)).toEqual(progress)
  })

  it('starts empty when nothing was saved yet', () => {
    expect(loadProgress(fakeStorage())).toEqual(emptyProgress())
  })

  it('starts empty when there is no storage at all', () => {
    expect(loadProgress(null)).toEqual(emptyProgress())
    expect(() => saveProgress(emptyProgress(), null)).not.toThrow()
  })

  it.each(['not json {', 'null', '42', '"text"', '[]'])('ignores broken data: %s', (text) => {
    expect(loadProgress(fakeStorage(text))).toEqual(emptyProgress())
  })

  it('repairs individual bad values instead of throwing everything away', () => {
    const edited = JSON.stringify({
      score: 12,
      streak: -4, // negative
      bestStreak: 'lots', // not a number
      correct: 99, // more than attempts
      attempts: 10,
      byLevel: { easy: { correct: 3, attempts: 1.5 }, hard: null },
    })
    const p = loadProgress(fakeStorage(edited))
    expect(p.score).toBe(12)
    expect(p.streak).toBe(0)
    expect(p.bestStreak).toBe(0)
    expect(p.correct).toBe(10) // capped at attempts
    expect(p.byLevel.easy).toEqual({ correct: 0, attempts: 0 })
    expect(p.byLevel.medium).toEqual({ correct: 0, attempts: 0 })
    expect(p.byLevel.hard).toEqual({ correct: 0, attempts: 0 })
  })

  it('keeps bestStreak at least as high as the current streak', () => {
    const p = loadProgress(fakeStorage(JSON.stringify({ streak: 7, bestStreak: 2 })))
    expect(p.bestStreak).toBe(7)
  })

  it('does not crash when the storage itself throws', () => {
    expect(loadProgress(brokenStorage)).toEqual(emptyProgress())
    expect(() => saveProgress(emptyProgress(), brokenStorage)).not.toThrow()
  })
})
