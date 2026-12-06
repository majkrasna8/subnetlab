// PracticePage.tsx: one random task at a time.
//
// The flow:
//   1. pick a difficulty  ->  a new task is generated
//   2. type an answer and press Check (or Enter)
//   3. correct: a short "Correct!", and the solution can be opened
//      wrong:   the correct answer and the full solution are shown
//      unreadable: a hint about the expected format; try again
//   4. "Next task" generates a new task at the same level

import { useState, type FormEvent } from 'react'
import { Explanation } from '../components/Explanation'
import { t } from '../i18n/t'
import { checkAnswer, type CheckResult } from '../practice/check'
import { generateTask } from '../practice/generate'
import type { Rng } from '../practice/random'
import type { Level, Task } from '../practice/types'

const LEVELS: Level[] = ['easy', 'medium', 'hard']

interface Props {
  /** Random number source. Tests pass a seeded one; the app uses Math.random. */
  rng?: Rng
}

export function PracticePage({ rng = Math.random }: Props) {
  const [level, setLevel] = useState<Level>('easy')
  // Passing a function to useState means it runs only on the first render,
  // not every time the page re-renders.
  const [task, setTask] = useState<Task>(() => generateTask('easy', rng))
  const [input, setInput] = useState('')
  const [result, setResult] = useState<CheckResult | null>(null)
  const [showSolution, setShowSolution] = useState(false)

  // The task is "answered" once we got a readable answer (right or wrong).
  const answered = result !== null && result.status !== 'unreadable'

  function startTask(newLevel: Level) {
    setLevel(newLevel)
    setTask(generateTask(newLevel, rng))
    setInput('')
    setResult(null)
    setShowSolution(false)
  }

  function handleSubmit(event: FormEvent) {
    // Without preventDefault the browser would reload the page on submit.
    event.preventDefault()
    if (answered) return
    const outcome = checkAnswer(task, input)
    setResult(outcome)
    if (outcome.status === 'wrong') setShowSolution(true) // explain mistakes right away
  }

  return (
    <div className="space-y-6">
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
              autoFocus // so pressing Enter goes to the next task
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
          {result?.status === 'correct' && <p className="font-semibold text-green-700">{t('practice.correct')}</p>}
          {result?.status === 'wrong' && (
            <div className="text-red-700">
              <p className="font-semibold">{t('practice.wrong')}</p>
              {result.hint && <p>{t(`practice.hint.${result.hint}`)}</p>}
              <p>
                {t('practice.correctAnswerIs', { answer: task.answer })}
              </p>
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
