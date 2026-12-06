// Ipv6Details.tsx: every result for one IPv6 prefix, the address in
// binary group by group, and the first /64 subnets.

import { ipv6GroupLines } from '../../calculator/calculate'
import { formatNumber, t } from '../../i18n/t'
import { compressIPv6, expandIPv6, splitIPv6, type IPv6SubnetInfo } from '../../lib/ipv6'
import { BinaryLines } from '../BinaryLines'
import { Card } from './Card'
import { ResultList, type ResultRow } from './ResultList'

/** How many /64 subnets to list. */
const SHOWN_64S = 8

export function Ipv6Details({ info }: { info: IPv6SubnetInfo }) {
  const hostBits = 128 - info.prefix

  const rows: ResultRow[] = [
    { label: t('calc.compressed'), value: compressIPv6(info.address) },
    { label: t('calc.expanded'), value: expandIPv6(info.address) },
    {
      label: t('calc.prefix'),
      value: `/${info.prefix}`,
      note: t('calc.bits', { network: info.prefix, host: hostBits }),
    },
    { label: t('calc.network'), value: `${compressIPv6(info.network)}/${info.prefix}` },
    { label: t('calc.firstAddress'), value: compressIPv6(info.network) },
    { label: t('calc.lastAddress'), value: compressIPv6(info.lastAddress) },
    {
      label: t('calc.totalAddresses'),
      value: `2^${hostBits}`,
      note: t('calc.power', { exp: hostBits, value: formatNumber(info.totalAddresses) }),
    },
  ]

  // A prefix of /64 or shorter can be divided into /64 LANs.
  const split = info.prefix <= 64 ? splitIPv6(info.address, info.prefix, 64, SHOWN_64S) : null
  if (split) {
    rows.push({
      label: t('calc.subnets64'),
      value: formatNumber(split.total),
      note: t('calc.power', { exp: 64 - info.prefix, value: formatNumber(split.total) }),
    })
  }

  return (
    <>
      <Card title={t('calc.results')}>
        <ResultList rows={rows} />
      </Card>

      <Card title={t('calc.binary')}>
        <p className="text-sm text-slate-600">{t('calc.v6BinaryHint')}</p>
        <BinaryLines lines={ipv6GroupLines(info)} />
      </Card>

      {split && split.total > 1n && (
        <Card title={t('calc.first64')}>
          <ol className="list-decimal space-y-1 pl-6 font-mono text-sm">
            {split.subnets.map((subnet) => (
              <li key={subnet.toString()}>{compressIPv6(subnet)}/64</li>
            ))}
          </ol>
          {split.total > BigInt(SHOWN_64S) && (
            <p className="mt-2 text-sm text-slate-500">
              {t('calc.tableLimited', { shown: SHOWN_64S, total: formatNumber(split.total) })}
            </p>
          )}
        </Card>
      )}
    </>
  )
}
