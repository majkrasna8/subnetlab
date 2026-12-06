// ProgressBar.tsx: score, streaks, accuracy, and a reset button.

import { useI18n } from '../i18n/context'
import type { Level } from '../practice/types'
import { accuracy, type Progress } from '../progress/progress'

const LEVELS: Level[] = ['easy', 'medium', 'hard']

interface Props {
  progress: Progress
  onReset: () => void
}

export function ProgressBar({ progress, onReset }: Props) {
  const { t, formatNumber } = useI18n()
  const total = accuracy(progress)

  function handleReset() {
    // window.confirm shows the browser's own OK/Cancel dialog and returns true for OK.
    if (window.confirm(t('progress.resetConfirm'))) onReset()
  }

  return (
    <section aria-label={t('progress.title')} className="rounded-lg border border-slate-200 bg-white px-6 py-4 shadow-sm">
      <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
        <Stat label={t('progress.score')} value={formatNumber(progress.score)} />
        <Stat
          label={t('progress.streak')}
          value={formatNumber(progress.streak)}
          // Highlight a streak of 3 or more, a small reward for consistency.
          highlight={progress.streak >= 3}
        />
        <Stat label={t('progress.best')} value={formatNumber(progress.bestStreak)} />
        <Stat
          label={t('progress.accuracy')}
          // English writes "80%", Slovenian "80 %", so even this comes from the dictionary.
          value={total === null ? '–' : t('progress.percent', { value: total })}
          detail={t('progress.accuracyDetail', { correct: progress.correct, attempts: progress.attempts })}
        />
        <button
          type="button"
          onClick={handleReset}
          disabled={progress.attempts === 0}
          className="ml-auto self-center text-sm text-slate-500 underline hover:text-slate-800 disabled:invisible"
        >
          {t('progress.reset')}
        </button>
      </div>

      {progress.attempts > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          {LEVELS.map((level) => {
            const stats = progress.byLevel[level]
            return (
              <span key={level} className="mr-4 inline-block">
                {t(`level.${level}`)}: {stats.correct}/{stats.attempts}
              </span>
            )
          })}
        </p>
      )}
    </section>
  )
}

function Stat(props: { label: string; value: string; detail?: string; highlight?: boolean }) {
  return (
    <div>
      <div className="text-xs tracking-wide text-slate-500 uppercase">{props.label}</div>
      <div
        className={`text-2xl font-semibold tabular-nums ${props.highlight ? 'text-orange-600' : 'text-slate-900'}`}
        // aria-live: screen readers announce the new value when it changes
        aria-live="polite"
      >
        {props.value}
      </div>
      {props.detail && <div className="text-xs text-slate-500">{props.detail}</div>}
    </div>
  )
}
