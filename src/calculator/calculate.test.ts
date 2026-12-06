import { describe, expect, it } from 'vitest'
import { SubnetError } from '../lib/errors'
import { formatIPv4 } from '../lib/ipv4'
import { compressIPv6 } from '../lib/ipv6'
import { analyze, attempt, ipv4BinaryLines, ipv6GroupLines, parseVlsmList } from './calculate'

describe('analyze', () => {
  it('reads IPv4 with a prefix, a mask after a slash, or a mask after a space', () => {
    for (const input of [
      '192.168.10.77/26',
      ' 192.168.10.77 / 26 ',
      '192.168.10.77/255.255.255.192',
      '192.168.10.77 255.255.255.192',
    ]) {
      const result = analyze(input)
      expect(result.kind, input).toBe('ipv4')
      if (result.kind === 'ipv4') {
        expect(result.info.prefix).toBe(26)
        expect(formatIPv4(result.info.network)).toBe('192.168.10.64')
      }
    }
  })

  it('reads IPv6 when the input contains a colon', () => {
    const result = analyze('2001:db8:abcd:12::1/48')
    expect(result.kind).toBe('ipv6')
    if (result.kind === 'ipv6') {
      expect(compressIPv6(result.info.network)).toBe('2001:db8:abcd::')
    }
  })

  it.each([
    ['192.168.1.1', 'invalidPrefix'],
    ['192.168.1/24', 'invalidAddress'],
    ['192.168.1.1/33', 'invalidPrefix'],
    ['192.168.1.1 255.0.255.0', 'invalidMask'],
    ['2001:db8::1', 'invalidPrefix'],
    ['2001:db8:::1/64', 'invalidAddress'],
    ['', 'invalidPrefix'], // no "/" at all, so the prefix is reported first
  ])('reports "%s" as %s', (input, code) => {
    expect(analyze(input)).toEqual({ kind: 'error', code })
  })
})

describe('attempt', () => {
  it('turns a SubnetError into an error code', () => {
    expect(attempt(() => 42)).toEqual({ value: 42 })
    expect(
      attempt(() => {
        throw new SubnetError('invalidMask', 'bad')
      }),
    ).toEqual({ error: 'invalidMask' })
  })

  it('re-throws other errors, because those are real bugs', () => {
    expect(() =>
      attempt(() => {
        throw new TypeError('oops')
      }),
    ).toThrow(TypeError)
  })
})

describe('ipv4BinaryLines', () => {
  it('builds the AND, OR and host-range calculations', () => {
    const result = analyze('192.168.10.77/26')
    if (result.kind !== 'ipv4') throw new Error('expected IPv4')
    const lines = ipv4BinaryLines(result.info)

    expect(lines.network.map((l) => l.value)).toEqual(['192.168.10.77', '255.255.255.192', '192.168.10.64'])
    expect(lines.network[1].op).toBe('AND')
    expect(lines.broadcast.map((l) => l.value)).toEqual(['192.168.10.64', '0.0.0.63', '192.168.10.127'])
    expect(lines.broadcast[1].op).toBe('OR')
    expect(lines.hosts.map((l) => l.value)).toEqual(['192.168.10.65', '192.168.10.126'])
    expect(lines.hosts.every((l) => l.prefix === 26)).toBe(true)
  })
})

describe('ipv6GroupLines', () => {
  it('highlights exactly `prefix` bits across the 8 groups', () => {
    const result = analyze('2001:db8:abcd:1234::1/52')
    if (result.kind !== 'ipv6') throw new Error('expected IPv6')
    const lines = ipv6GroupLines(result.info)

    expect(lines).toHaveLength(8)
    expect(lines.map((l) => l.prefix)).toEqual([16, 16, 16, 4, 0, 0, 0, 0])
    expect(lines[3]).toMatchObject({ label: 'group', labelParams: { n: 4 }, value: '1234', bits: '0001001000110100' })
  })
})

describe('parseVlsmList', () => {
  it('names unnamed entries A, B, C...', () => {
    expect(parseVlsmList('50, 100, 20')).toEqual([
      { name: 'A', hosts: 50 },
      { name: 'B', hosts: 100 },
      { name: 'C', hosts: 20 },
    ])
  })

  it('accepts names with = or :, and commas, semicolons or new lines', () => {
    expect(parseVlsmList('Sales=50; IT: 20\nGuest Wi-Fi = 120,')).toEqual([
      { name: 'Sales', hosts: 50 },
      { name: 'IT', hosts: 20 },
      { name: 'Guest Wi-Fi', hosts: 120 },
    ])
  })

  it('returns an empty list for empty input', () => {
    expect(parseVlsmList('  ,  ')).toEqual([])
  })

  it.each(['abc', '50, x', '0', '-5', '2.5', 'Sales='])('rejects "%s"', (text) => {
    expect(() => parseVlsmList(text)).toThrow(SubnetError)
  })
})
