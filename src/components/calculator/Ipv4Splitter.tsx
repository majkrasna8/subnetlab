// Ipv4Splitter.tsx: split the current network into equal subnets or with VLSM.
//
// Note that the results are NOT stored in state. We only store what the user
// typed, and calculate the results again on every render. The calculation is
// fast, and it means the table can never be out of date with the input.

import { useState } from 'react'
import { attempt, parseVlsmList } from '../../calculator/calculate'
import { useI18n } from '../../i18n/context'
import { formatIPv4, type IPv4SubnetInfo } from '../../lib/ipv4'
import { MAX_SUBNETS, splitEqual, vlsm } from '../../lib/ipv4-split'
import { ErrorText } from './Card'

/** More rows than this would make the page slow and unreadable. */
const MAX_ROWS = 256

type Mode = 'equal' | 'vlsm'

export function Ipv4Splitter({ info }: { info: IPv4SubnetInfo }) {
  const { t } = useI18n()
  const [mode, setMode] = useState<Mode>('equal')
  const [countText, setCountText] = useState('4')
  // Small enough to fit the example network (192.168.10.77/26) on the first visit.
  const [vlsmText, setVlsmText] = useState('20, 10, 2')

  return (
    <div>
      <div className="mb-4 flex gap-1" role="group" aria-label={t('calc.split')}>
        {(['equal', 'vlsm'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-md border px-3 py-1 text-sm ${
              mode === m ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'
            }`}
          >
            {t(`calc.mode.${m}`)}
          </button>
        ))}
      </div>

      {mode === 'equal' ? (
        <EqualSplit info={info} countText={countText} onChange={setCountText} />
      ) : (
        <VlsmSplit info={info} text={vlsmText} onChange={setVlsmText} />
      )}
    </div>
  )
}

function EqualSplit(props: { info: IPv4SubnetInfo; countText: string; onChange: (text: string) => void }) {
  const { t } = useI18n()
  const result = attempt(() => splitEqual(props.info.network, props.info.prefix, Number(props.countText)))

  return (
    <div>
      <label className="block text-sm text-slate-600">
        {t('calc.count')}
        <input
          inputMode="numeric" // shows a number keyboard on phones
          value={props.countText}
          onChange={(e) => props.onChange(e.target.value)}
          className="mt-1 block w-32 rounded-md border border-slate-300 px-3 py-1.5 font-mono"
        />
      </label>

      {'error' in result ? (
        <ErrorText>{t(`error.${result.error}`, { max: MAX_SUBNETS })}</ErrorText>
      ) : (
        <>
          <p className="mt-4">
            {t('calc.splitSummary', {
              bits: result.value.borrowedBits,
              count: result.value.subnets.length,
              prefix: result.value.newPrefix,
              size: result.value.subnets[0].totalAddresses,
              usable: result.value.subnets[0].usableHosts,
            })}
          </p>
          <SubnetTable
            rows={result.value.subnets.slice(0, MAX_ROWS).map((s, i) => ({
              key: String(i),
              first: String(i + 1),
              subnet: s,
            }))}
            firstHeader={t('calc.col.n')}
          />
          {result.value.subnets.length > MAX_ROWS && (
            <p className="mt-2 text-sm text-slate-500">
              {t('calc.tableLimited', { shown: MAX_ROWS, total: result.value.subnets.length })}
            </p>
          )}
        </>
      )}
    </div>
  )
}

function VlsmSplit(props: { info: IPv4SubnetInfo; text: string; onChange: (text: string) => void }) {
  const { t } = useI18n()
  const result = attempt(() => vlsm(props.info.network, props.info.prefix, parseVlsmList(props.text)))

  return (
    <div>
      <label className="block text-sm text-slate-600">
        {t('calc.vlsmInput')}
        <input
          value={props.text}
          onChange={(e) => props.onChange(e.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono"
        />
      </label>

      {'error' in result ? (
        <ErrorText>{t(`error.${result.error}`, { max: MAX_SUBNETS })}</ErrorText>
      ) : (
        <>
          <SubnetTable
            rows={result.value.allocations.map((a) => ({
              key: a.name,
              first: a.name,
              subnet: a,
              hostsNeeded: a.hostsNeeded,
              unused: a.unusedHosts,
            }))}
            firstHeader={t('calc.col.name')}
            vlsmColumns
          />
          <p className="mt-2 text-sm text-slate-600">
            {t('calc.vlsmFree', { free: result.value.freeAddresses })}
          </p>
        </>
      )}
    </div>
  )
}

interface SubnetRow {
  key: string
  first: string // "#" number or the VLSM name
  subnet: IPv4SubnetInfo
  hostsNeeded?: number
  unused?: number
}

/** The table used by both modes. VLSM adds "hosts needed" and "unused" columns. */
function SubnetTable({ rows, firstHeader, vlsmColumns = false }: { rows: SubnetRow[]; firstHeader: string; vlsmColumns?: boolean }) {
  const { t, formatNumber } = useI18n()
  const th = 'px-3 py-2 text-left font-medium text-slate-600'
  const td = 'px-3 py-1.5 whitespace-nowrap'
  return (
    <div className="mt-4 max-h-[32rem] overflow-auto rounded-md border border-slate-200">
      {/* aria-label names the table for screen readers (and for our tests). */}
      <table className="w-full text-sm" aria-label={t('calc.split')}>
        <thead className="sticky top-0 bg-slate-100">
          <tr>
            <th className={th}>{firstHeader}</th>
            {vlsmColumns && <th className={th}>{t('calc.col.hostsNeeded')}</th>}
            <th className={th}>{t('calc.col.subnet')}</th>
            <th className={th}>{t('calc.col.range')}</th>
            <th className={th}>{t('calc.col.broadcast')}</th>
            <th className={th}>{t('calc.col.usable')}</th>
            {vlsmColumns && <th className={th}>{t('calc.col.unused')}</th>}
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-slate-100 even:bg-slate-50">
              <td className={`${td} font-sans`}>{row.first}</td>
              {vlsmColumns && <td className={td}>{row.hostsNeeded}</td>}
              <td className={td}>
                {formatIPv4(row.subnet.network)}/{row.subnet.prefix}
              </td>
              <td className={td}>
                {formatIPv4(row.subnet.firstHost)} – {formatIPv4(row.subnet.lastHost)}
              </td>
              <td className={td}>{formatIPv4(row.subnet.broadcast)}</td>
              <td className={td}>{formatNumber(row.subnet.usableHosts)}</td>
              {vlsmColumns && <td className={td}>{row.unused}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
