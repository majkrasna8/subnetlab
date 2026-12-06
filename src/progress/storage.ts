// storage.ts: saves progress in the browser's localStorage.
//
// localStorage stores only strings, per website, and survives closing the
// browser. We store the progress as JSON under one key.
//
// Never trust what you read back: the user can edit it in the browser's
// developer tools, an older version of the app may have saved a different
// shape, and in some private-browsing modes localStorage throws errors.
// So every read is checked, and anything strange falls back to zero.

import type { Level } from '../practice/types'
import { emptyProgress, type LevelStats, type Progress } from './progress'

/** The "v1" lets a future version change the format without misreading old data. */
export const STORAGE_KEY = 'subnetlab.progress.v1'

/**
 * The part of the browser's Storage we use. Tests pass a simple fake object
 * with these two methods instead of the real localStorage.
 */
export type SimpleStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The real localStorage, or null where there is none (or it's blocked). */
export function browserStorage(): SimpleStorage | null {
  try {
    // Check for `window` first: outside a browser (e.g. tests in Node) there is no real localStorage.
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null // some browsers throw just for accessing it when storage is disabled
  }
}

/** A whole number >= 0, or 0 for anything else (text, -5, 1.5, missing...). */
function count(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0
}

function levelStats(value: unknown): LevelStats {
  // `as` tells TypeScript to trust us; count() then checks every field anyway.
  const v = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const attempts = count(v.attempts)
  return { attempts, correct: Math.min(count(v.correct), attempts) }
}

export function loadProgress(storage: SimpleStorage | null = browserStorage()): Progress {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    if (!text) return emptyProgress()

    const data: unknown = JSON.parse(text) // throws on broken JSON -> catch below
    if (typeof data !== 'object' || data === null) return emptyProgress()
    const d = data as Record<string, unknown>
    const byLevel = (typeof d.byLevel === 'object' && d.byLevel !== null ? d.byLevel : {}) as Record<Level, unknown>

    const attempts = count(d.attempts)
    const streak = count(d.streak)
    return {
      score: count(d.score),
      streak,
      bestStreak: Math.max(count(d.bestStreak), streak),
      correct: Math.min(count(d.correct), attempts),
      attempts,
      byLevel: {
        easy: levelStats(byLevel.easy),
        medium: levelStats(byLevel.medium),
        hard: levelStats(byLevel.hard),
      },
    }
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress: Progress, storage: SimpleStorage | null = browserStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Storage full or blocked: the app still works, progress just isn't kept.
  }
}
