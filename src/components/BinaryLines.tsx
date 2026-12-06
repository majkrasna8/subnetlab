// BinaryLines.tsx: draws a small binary calculation, for example:
//
//          address  11000000.10101000.00001010.01|001101   192.168.10.77
//     AND  mask     11111111.11111111.11111111.11|000000   255.255.255.192
//     ───────────────────────────────────────────────────────────────────
//          network  11000000.10101000.00001010.01|000000   192.168.10.64
//
// Network bits are blue and host bits are orange, so you can see exactly
// where the prefix cuts the address. Also used on the Calculator page.

import { useI18n } from '../i18n/context'
import type { BinaryLine } from '../practice/types'

/** Colours each bit: the first `prefix` bits blue, the rest orange. Separators stay grey. */
function ColoredBits({ bits, prefix }: { bits: string; prefix?: number }) {
  let bitIndex = 0 // counts only real bits, not the '.' or ':' separators
  return (
    <>
      {[...bits].map((char, i) => {
        if (char !== '0' && char !== '1') {
          return (
            <span key={i} className="text-slate-400">
              {char}
            </span>
          )
        }
        const isNetworkBit = prefix !== undefined && bitIndex < prefix
        const isHostBit = prefix !== undefined && bitIndex >= prefix
        bitIndex++
        const color = isNetworkBit ? 'text-sky-700' : isHostBit ? 'text-amber-600' : ''
        return (
          <span key={i} className={color}>
            {char}
          </span>
        )
      })}
    </>
  )
}

/** Pass legend={false} when several tables are shown together and one legend is enough. */
export function BinaryLines({ lines, legend = true }: { lines: BinaryLine[]; legend?: boolean }) {
  const { t } = useI18n()
  const showLegend = legend && lines.some((line) => line.prefix !== undefined)
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="font-mono text-sm">
        <tbody>
          {lines.map((line, i) => (
            <tr key={i} className={line.result ? 'border-t-2 border-slate-400' : ''}>
              <td className="pr-2 text-right text-slate-500">{line.op ?? ''}</td>
              <td className="pr-3 whitespace-nowrap text-slate-600">{t(`bin.${line.label}`, line.labelParams)}</td>
              <td className="pr-4 whitespace-nowrap">
                <ColoredBits bits={line.bits} prefix={line.prefix} />
              </td>
              <td className={`whitespace-nowrap ${line.result ? 'font-semibold' : ''}`}>{line.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {showLegend && (
        <p className="mt-1 text-xs text-slate-500">
          <span className="text-sky-700">■</span> {t('bin.legendNetwork')}
          <span className="ml-4 text-amber-600">■</span> {t('bin.legendHost')}
        </p>
      )}
    </div>
  )
}
