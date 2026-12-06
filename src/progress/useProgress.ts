// useProgress.ts: a custom React hook that keeps progress in state and in localStorage.
//
// A "hook" is just a function whose name starts with "use" and that calls
// other hooks. It lets a component write:
//   const { progress, record, reset } = useProgress()
// without knowing anything about localStorage.

import { useEffect, useState } from 'react'
import { emptyProgress, recordAnswer, type Progress } from './progress'
import { browserStorage, loadProgress, saveProgress, type SimpleStorage } from './storage'
import type { Level } from '../practice/types'

export function useProgress(storage: SimpleStorage | null = browserStorage()) {
  // Read localStorage only once, when the component first appears.
  const [progress, setProgress] = useState<Progress>(() => loadProgress(storage))

  // useEffect runs AFTER React has updated the screen. Here: whenever
  // `progress` changes, write it to storage. Keeping the saving in one place
  // means we can't forget it when we add new ways to change progress.
  useEffect(() => {
    saveProgress(progress, storage)
  }, [progress, storage])

  return {
    progress,
    // setProgress(old => new) is the safe form: it always starts from the
    // latest state, even if two updates happen quickly one after another.
    record: (level: Level, isCorrect: boolean) => setProgress((old) => recordAnswer(old, level, isCorrect)),
    reset: () => setProgress(emptyProgress()),
  }
}
