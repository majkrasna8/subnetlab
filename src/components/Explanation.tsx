// Explanation.tsx: shows a worked solution as a numbered list of steps.
// Each step's text comes from the dictionary ('step.<key>'), filled in
// with that step's values. Steps with binary lines also get a BinaryLines table.

import { t } from '../i18n/t'
import type { Step } from '../practice/types'
import { BinaryLines } from './BinaryLines'

export function Explanation({ steps }: { steps: Step[] }) {
  return (
    <ol className="list-decimal space-y-3 pl-5">
      {steps.map((step, i) => (
        <li key={i} className={step.key === 'answer' ? 'font-semibold' : ''}>
          {/* break-words: long IPv6 addresses may wrap instead of overflowing */}
          <p className="break-words">{t(`step.${step.key}`, step.params)}</p>
          {step.lines && <BinaryLines lines={step.lines} />}
        </li>
      ))}
    </ol>
  )
}
