import { describe, expect, it } from 'vitest'
import { accuracy, emptyProgress, recordAnswer, type Progress } from './progress'
import type { Level } from '../practice/types'

/** Applies a list of answers, e.g. [['easy', true], ['hard', false]]. */
function play(answers: [Level, boolean][], start: Progress = emptyProgress()): Progress {
  return answers.reduce((p, [level, ok]) => recordAnswer(p, level, ok), start)
}

describe('recordAnswer', () => {
  it('gives 1, 2 or 3 points depending on the level', () => {
    expect(play([['easy', true]]).score).toBe(1)
    expect(play([['medium', true]]).score).toBe(2)
    expect(play([['hard', true]]).score).toBe(3)
    expect(play([['hard', false]]).score).toBe(0)
  })

  it('counts a streak and resets it on a wrong answer, keeping the best', () => {
    const p = play([
      ['easy', true],
      ['easy', true],
      ['easy', true],
      ['medium', false],
      ['hard', true],
    ])
    expect(p.streak).toBe(1)
    expect(p.bestStreak).toBe(3)
    expect(p.score).toBe(1 + 1 + 1 + 3)
  })

  it('counts attempts and correct answers in total and per level', () => {
    const p = play([
      ['easy', true],
      ['easy', false],
      ['hard', true],
    ])
    expect(p.attempts).toBe(3)
    expect(p.correct).toBe(2)
    expect(p.byLevel.easy).toEqual({ correct: 1, attempts: 2 })
    expect(p.byLevel.medium).toEqual({ correct: 0, attempts: 0 })
    expect(p.byLevel.hard).toEqual({ correct: 1, attempts: 1 })
  })

  it('never changes the progress object it was given', () => {
    const before = emptyProgress()
    const copy = structuredClone(before)
    recordAnswer(before, 'easy', true)
    expect(before).toEqual(copy)
  })
})

describe('accuracy', () => {
  it('is a rounded percentage, or null before the first answer', () => {
    expect(accuracy({ correct: 0, attempts: 0 })).toBeNull()
    expect(accuracy({ correct: 2, attempts: 3 })).toBe(67)
    expect(accuracy({ correct: 5, attempts: 5 })).toBe(100)
  })
})
