// CalculatorPage.tsx: type an address with a prefix, see every result.
//
// The only state is the text in the input. Everything else is calculated from
// it on each render ("derived state"), so results update while you type.

import { useState } from 'react'
import { analyze } from '../calculator/calculate'
import { ErrorText } from '../components/calculator/Card'
import { Ipv4Details } from '../components/calculator/Ipv4Details'
import { Ipv6Details } from '../components/calculator/Ipv6Details'
import { useI18n } from '../i18n/context'
import { MAX_SUBNETS } from '../lib/ipv4-split'

export function CalculatorPage() {
  const { t } = useI18n()
  const [input, setInput] = useState('192.168.10.77/26')
  const analysis = analyze(input)

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <label htmlFor="calc-input" className="block font-medium">
          {t('calc.inputLabel')}
        </label>
        <input
          id="calc-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-describedby="calc-hint"
          className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-lg"
        />
        <p id="calc-hint" className="mt-1 text-sm text-slate-500">
          {t('calc.inputHint')}
        </p>
        {/* Don't complain about an empty box: the user simply hasn't typed yet. */}
        {analysis.kind === 'error' && input.trim() !== '' && <ErrorText>{t(`error.${analysis.code}`, { max: MAX_SUBNETS })}</ErrorText>}
      </section>

      {analysis.kind === 'ipv4' && <Ipv4Details info={analysis.info} />}
      {analysis.kind === 'ipv6' && <Ipv6Details info={analysis.info} />}
    </div>
  )
}
