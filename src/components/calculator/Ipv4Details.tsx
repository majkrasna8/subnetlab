// Ipv4Details.tsx: every result for one IPv4 subnet, then the same
// results calculated in binary, then the "split this network" tool.

import { ipv4BinaryLines } from '../../calculator/calculate'
import { useI18n } from '../../i18n/context'
import { formatIPv4, type IPv4SubnetInfo } from '../../lib/ipv4'
import { BinaryLines } from '../BinaryLines'
import { Card, Note } from './Card'
import { Ipv4Splitter } from './Ipv4Splitter'
import { ResultList } from './ResultList'

export function Ipv4Details({ info }: { info: IPv4SubnetInfo }) {
  const { t, formatNumber } = useI18n()
  const hostBits = 32 - info.prefix
  const binary = ipv4BinaryLines(info)

  const rows = [
    { label: t('calc.address'), value: formatIPv4(info.address) },
    {
      label: t('calc.prefix'),
      value: `/${info.prefix}`,
      note: t('calc.bits', { network: info.prefix, host: hostBits }),
    },
    { label: t('calc.mask'), value: formatIPv4(info.mask) },
    { label: t('calc.wildcard'), value: formatIPv4(info.wildcard) },
    { label: t('calc.network'), value: formatIPv4(info.network) },
    { label: t('calc.broadcast'), value: formatIPv4(info.broadcast) },
    { label: t('calc.firstHost'), value: formatIPv4(info.firstHost) },
    { label: t('calc.lastHost'), value: formatIPv4(info.lastHost) },
    {
      label: t('calc.totalAddresses'),
      value: formatNumber(info.totalAddresses),
      note: t('calc.power', { exp: hostBits, value: info.totalAddresses }),
    },
    { label: t('calc.usableHosts'), value: formatNumber(info.usableHosts) },
  ]

  return (
    <>
      <Card title={t('calc.results')}>
        <ResultList rows={rows} />
        {info.prefix === 31 && <Note>{t('calc.note31')}</Note>}
        {info.prefix === 32 && <Note>{t('calc.note32')}</Note>}
      </Card>

      <Card title={t('calc.binary')}>
        <h3 className="text-sm font-medium text-slate-600">{t('calc.binaryNetwork')}</h3>
        <BinaryLines lines={binary.network} legend={false} />
        <h3 className="mt-5 text-sm font-medium text-slate-600">{t('calc.binaryBroadcast')}</h3>
        <BinaryLines lines={binary.broadcast} legend={false} />
        <h3 className="mt-5 text-sm font-medium text-slate-600">{t('calc.binaryHosts')}</h3>
        <BinaryLines lines={binary.hosts} />
      </Card>

      <Card title={t('calc.split')}>
        {/* key: when the network changes, start the splitter fresh. */}
        <Ipv4Splitter key={`${info.network}/${info.prefix}`} info={info} />
      </Card>
    </>
  )
}
