// PracticePage.tsx: one random task at a time.
//
// The flow:
//   1. pick a difficulty  ->  a new task is generated
//   2. type an answer and press Check (or Enter)
//   3. correct: a short "Correct!", and the solution can be opened
//      wrong:   the correct answer and the full solution are shown
//      unreadable: a hint about the expected format; try again
//   4. "Next task" generates a new task at the same level
//
// Every readable answer is recorded once in the score and streak (Step 5).

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Explanation } from '../components/Explanation'
import { ProgressBar } from '../components/ProgressBar'
import { useI18n } from '../i18n/context'
import { checkAnswer, type CheckResult } from '../practice/check'
import { generateTask } from '../practice/generate'
import type { Rng } from '../practice/random'
import type { Level, Task } from '../practice/types'
import { POINTS } from '../progress/progress'
import type { SimpleStorage } from '../progress/storage'
import { useProgress } from '../progress/useProgress'

const LEVELS: Level[] = ['easy', 'medium', 'hard']

interface Props {
  /** Random number source. Tests pass a seeded one; the app uses Math.random. */
  rng?: Rng
  /** Where progress is saved. Defaults to the browser's localStorage. */
  storage?: SimpleStorage | null
}

export function PracticePage({ rng = Math.random, storage }: Props) {
  const { t } = useI18n()
  const { progress, record, reset } = useProgress(storage)
  const [level, setLevel] = useState<Level>('easy')
  // Passing a function to useState means it runs only on the first render,
  // not every time the page re-renders.
  const [task, setTask] = useState<Task>(() => generateTask('easy', rng))
  const [input, setInput] = useState('')
  const [result, setResult] = useState<CheckResult | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  // The streak that a wrong answer just ended (0 = nothing to mention).
  const [lostStreak, setLostStreak] = useState(0)

  // The task is "answered" once we got a readable answer (right or wrong).
  const answered = result !== null && result.status !== 'unreadable'

  // A ref gives us the real DOM element of the "Next task" button.
  const nextButton = useRef<HTMLButtonElement>(null)
  // After answering, the input is disabled and the browser drops the focus.
  // Move it to "Next task", so pressing Enter again continues.
  // (autoFocus doesn't work here: React reuses the same <button> element that
  // was the Check button, and autoFocus only runs when an element is created.)
  useEffect(() => {
    if (answered) nextButton.current?.focus()
  }, [answered])

  function startTask(newLevel: Level) {
    setLevel(newLevel)
    setTask(generateTask(newLevel, rng))
    setInput('')
    setResult(null)
    setShowSolution(false)
    setLostStreak(0)
  }

  function handleSubmit(event: FormEvent) {
    // Without preventDefault the browser would reload the page on submit.
    event.preventDefault()
    if (answered) return // already scored: one task counts only once
    const outcome = checkAnswer(task, input)
    setResult(outcome)
    if (outcome.status === 'unreadable') return // a typo doesn't count

    const isCorrect = outcome.status === 'correct'
    // Remember the old streak before recording, to tell the student what they lost.
    setLostStreak(isCorrect ? 0 : progress.streak)
    record(task.level, isCorrect)
    if (!isCorrect) setShowSolution(true) // explain mistakes right away
  }

  return (
    <div className="space-y-6">
      <ProgressBar progress={progress} onReset={reset} />

      {/* Difficulty picker */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-600">{t('practice.level')}:</span>
        <div className="flex gap-1" role="group" aria-label={t('practice.level')}>
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={level === l}
              onClick={() => startTask(l)}
              className={`rounded-md border px-3 py-1 text-sm ${
                level === l ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'
              }`}
            >
              {t(`level.${l}`)}
            </button>
          ))}
        </div>
      </div>

      {/* The task card */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-lg break-words">{t(`q.${task.kind}`, task.question)}</p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="answer" className="sr-only">
            {t('practice.answerLabel')}
          </label>
          <input
            id="answer"
            // A new `key` gives a fresh input for every task, and autoFocus puts the cursor in it.
            key={task.id}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={input}
            disabled={answered}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t(`format.${task.answerKind}`)}
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono disabled:bg-slate-100"
          />
          {answered ? (
            <button
              type="button"
              ref={nextButton} // focused by the useEffect above
              onClick={() => startTask(level)}
              className="rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
            >
              {t('practice.next')}
            </button>
          ) : (
            <button type="submit" className="rounded-md bg-sky-700 px-4 py-2 text-white hover:bg-sky-600">
              {t('practice.check')}
            </button>
          )}
        </form>

        {/* Feedback. role="status" makes screen readers announce it. */}
        <div role="status" className="mt-4">
          {result?.status === 'correct' && (
            <p className="font-semibold text-green-700">
              {t('practice.correct')}{' '}
              <span className="ml-1 rounded bg-green-100 px-1.5 py-0.5 text-sm">
                {t('practice.points', { points: POINTS[task.level] })}
              </span>
            </p>
          )}
          {result?.status === 'wrong' && (
            <div className="text-red-700">
              <p className="font-semibold">{t('practice.wrong')}</p>
              {result.hint && <p>{t(`practice.hint.${result.hint}`)}</p>}
              <p>{t('practice.correctAnswerIs', { answer: task.answer })}</p>
              {/* Only worth mentioning if there was a real streak to lose. */}
              {lostStreak >= 2 && <p className="text-sm">{t('practice.streakLost', { streak: lostStreak })}</p>}
            </div>
          )}
          {result?.status === 'unreadable' && (
            <p className="text-amber-700">{t('practice.unreadable', { format: t(`format.${task.answerKind}`) })}</p>
          )}
        </div>

        {answered && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowSolution(!showSolution)}
              aria-expanded={showSolution}
              className="text-sm text-sky-700 underline hover:text-sky-900"
            >
              {showSolution ? t('practice.hideExplanation') : t('practice.showExplanation')}
            </button>
            {showSolution && (
              <div className="mt-3 rounded-md bg-slate-50 p-4">
                <h2 className="mb-3 font-semibold">{t('practice.explanation')}</h2>
                <Explanation steps={task.steps} />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
