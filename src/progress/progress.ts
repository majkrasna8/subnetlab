// progress.ts: the rules for score and streaks, as pure functions.
//
// "Pure" means: no localStorage, no React, no Date. Each function gets the
// old progress and returns a NEW object; it never changes the old one.
// That's what React expects (it compares old and new state to decide
// what to re-render), and it makes the rules trivial to test.

import type { Level } from '../practice/types'

export interface LevelStats {
  correct: number
  attempts: number
}

export interface Progress {
  score: number // total points
  streak: number // correct answers in a row, right now
  bestStreak: number // the longest streak ever
  correct: number // all correct answers
  attempts: number // all answers that were checked (unreadable ones don't count)
  byLevel: Record<Level, LevelStats>
}

/** Harder tasks are worth more. */
export const POINTS: Record<Level, number> = { easy: 1, medium: 2, hard: 3 }

export function emptyProgress(): Progress {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    attempts: 0,
    byLevel: {
      easy: { correct: 0, attempts: 0 },
      medium: { correct: 0, attempts: 0 },
      hard: { correct: 0, attempts: 0 },
    },
  }
}

/** Returns the progress after one more answer. */
export function recordAnswer(progress: Progress, level: Level, isCorrect: boolean): Progress {
  const streak = isCorrect ? progress.streak + 1 : 0
  const levelStats = progress.byLevel[level]

  // The "..." (spread) copies all fields; the ones written after it are replaced.
  return {
    ...progress,
    score: progress.score + (isCorrect ? POINTS[level] : 0),
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    correct: progress.correct + (isCorrect ? 1 : 0),
    attempts: progress.attempts + 1,
    byLevel: {
      ...progress.byLevel,
      [level]: {
        correct: levelStats.correct + (isCorrect ? 1 : 0),
        attempts: levelStats.attempts + 1,
      },
    },
  }
}

/** Percentage of correct answers, rounded; null when nothing was answered yet (no dividing by 0). */
export function accuracy(stats: LevelStats): number | null {
  if (stats.attempts === 0) return null
  return Math.round((stats.correct / stats.attempts) * 100)
}
