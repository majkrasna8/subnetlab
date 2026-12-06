import { describe, expect, it } from 'vitest'
import {
  compressIPv6,
  describeIPv6,
  expandIPv6,
  ipv6LastAddress,
  ipv6Mask,
  ipv6Network,
  ipv6ToBinary,
  parseIPv6,
  parseIPv6Cidr,
  splitIPv6,
} from './ipv6'
import { expectSubnetError } from './test-helpers'

const ip6 = parseIPv6
const short = compressIPv6

describe('parseIPv6', () => {
  it('reads full, compressed and mixed-case forms', () => {
    const expected = 0x20010db8000000000000000000000001n
    expect(ip6('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe(expected)
    expect(ip6('2001:db8:0:0:0:0:0:1')).toBe(expected)
    expect(ip6('2001:db8::1')).toBe(expected)
    expect(ip6('2001:DB8::1')).toBe(expected)
    expect(ip6('  2001:db8::1 ')).toBe(expected)
  })

  it('handles :: at the start, end, and alone', () => {
    expect(ip6('::')).toBe(0n)
    expect(ip6('::1')).toBe(1n)
    expect(ip6('1::')).toBe(1n << 112n)
    expect(ip6('1:2:3:4:5:6:7::')).toBe(ip6('1:2:3:4:5:6:7:0'))
    expect(ip6('::2:3:4:5:6:7:8')).toBe(ip6('0:2:3:4:5:6:7:8'))
  })

  it.each([
    '',
    ':',
    ':::',
    '1:::2',
    '1::2::3', // two "::"
    '12345::', // group too long
    'g::1', // not hex
    '1:2:3:4:5:6:7', // only 7 groups
    '1:2:3:4:5:6:7:8:9', // 9 groups
    '::1:2:3:4:5:6:7:8', // "::" must hide at least one group
    ':1::',
    '1:2:3:4:5:6:7:',
    '192.168.1.1', // IPv4 is not IPv6
  ])('rejects "%s"', (text) => {
    expectSubnetError(() => ip6(text), 'invalidAddress')
  })
})

describe('expandIPv6', () => {
  it('writes all 8 groups with 4 digits', () => {
    expect(expandIPv6(ip6('2001:db8::1'))).toBe('2001:0db8:0000:0000:0000:0000:0000:0001')
    expect(expandIPv6(ip6('::'))).toBe('0000:0000:0000:0000:0000:0000:0000:0000')
    expect(expandIPv6(ip6('fe80::1:2'))).toBe('fe80:0000:0000:0000:0000:0000:0001:0002')
  })
})

describe('compressIPv6 (RFC 5952)', () => {
  it.each([
    ['2001:0db8:0000:0000:0000:ff00:0042:8329', '2001:db8::ff00:42:8329'],
    ['FE80:0000:0000:0000:0202:B3FF:FE1E:8329', 'fe80::202:b3ff:fe1e:8329'], // lowercase
    ['2001:db8:0:1:1:1:1:1', '2001:db8:0:1:1:1:1:1'], // a single 0 group stays
    ['2001:0:0:1:0:0:0:1', '2001:0:0:1::1'], // the longest run wins
    ['2001:db8:0:0:1:0:0:1', '2001:db8::1:0:0:1'], // a tie: the first run wins
    ['0:0:0:0:0:0:0:0', '::'],
    ['0:0:0:0:0:0:0:1', '::1'],
    ['1:0:0:0:0:0:0:0', '1::'],
    ['1:2:3:4:5:6:7:8', '1:2:3:4:5:6:7:8'],
  ])('%s -> %s', (input, expected) => {
    expect(short(ip6(input))).toBe(expected)
  })

  it('gives the same result when compressing twice', () => {
    for (const text of ['2001:db8::1', '::', 'fe80::202:b3ff:fe1e:8329', '1:0:0:2::3']) {
      const once = short(ip6(text))
      expect(short(ip6(once))).toBe(once)
    }
  })
})

describe('ipv6ToBinary', () => {
  it('shows 128 bits in 8 groups of 16', () => {
    const bits = ipv6ToBinary(ip6('2001:db8::1'))
    const groups = bits.split(':')
    expect(groups).toHaveLength(8)
    expect(groups[0]).toBe('0010000000000001') // 2001
    expect(groups[1]).toBe('0000110110111000') // 0db8
    expect(groups[7]).toBe('0000000000000001')
  })
})

describe('prefix math', () => {
  it('builds masks', () => {
    expect(ipv6Mask(0)).toBe(0n)
    expect(short(ipv6Mask(64))).toBe('ffff:ffff:ffff:ffff::')
    expect(short(ipv6Mask(48))).toBe('ffff:ffff:ffff::')
    expect(expandIPv6(ipv6Mask(128))).toBe('ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff')
  })

  it('finds the network and last address of a /48', () => {
    const address = ip6('2001:db8:abcd:12:3456::1')
    expect(short(ipv6Network(address, 48))).toBe('2001:db8:abcd::')
    expect(short(ipv6LastAddress(address, 48))).toBe('2001:db8:abcd:ffff:ffff:ffff:ffff:ffff')
  })

  it('handles a prefix in the middle of a group (/52)', () => {
    // 0x1234 = 0001 0010 0011 0100; keep the first 4 bits of the 4th group -> 0x1000
    const address = ip6('2001:db8:abcd:1234::1')
    expect(short(ipv6Network(address, 52))).toBe('2001:db8:abcd:1000::')
    expect(short(ipv6LastAddress(address, 52))).toBe('2001:db8:abcd:1fff:ffff:ffff:ffff:ffff')
  })

  it('describes a subnet', () => {
    const info = describeIPv6(ip6('2001:db8::5'), 64)
    expect(short(info.network)).toBe('2001:db8::')
    expect(short(info.lastAddress)).toBe('2001:db8::ffff:ffff:ffff:ffff')
    expect(info.totalAddresses).toBe(2n ** 64n)
  })

  it('handles /128 and /0', () => {
    const address = ip6('2001:db8::5')
    expect(ipv6Network(address, 128)).toBe(address)
    expect(ipv6LastAddress(address, 128)).toBe(address)
    expect(ipv6Network(address, 0)).toBe(0n)
    expect(describeIPv6(address, 0).totalAddresses).toBe(2n ** 128n)
  })

  it.each([-1, 129, 6.5])('rejects prefix %s', (prefix) => {
    expectSubnetError(() => ipv6Mask(prefix), 'invalidPrefix')
  })
})

describe('parseIPv6Cidr', () => {
  it('reads address/prefix', () => {
    expect(parseIPv6Cidr('2001:db8::/32')).toEqual({ address: ip6('2001:db8::'), prefix: 32 })
  })

  it.each(['2001:db8::', '2001:db8::/129', '2001:db8::/x', '2001:db8::/64/64'])('rejects "%s"', (text) => {
    expectSubnetError(() => parseIPv6Cidr(text), 'invalidPrefix')
  })

  it('rejects a bad address part', () => {
    expectSubnetError(() => parseIPv6Cidr('2001:zz8::/32'), 'invalidAddress')
  })
})

describe('splitIPv6', () => {
  it('splits a /48 into /64s, listing the first 16', () => {
    const result = splitIPv6(ip6('2001:db8:abcd::'), 48)
    expect(result.newPrefix).toBe(64)
    expect(result.total).toBe(65536n) // 2^(64-48)
    expect(result.subnets).toHaveLength(16)
    expect(short(result.subnets[0])).toBe('2001:db8:abcd::')
    expect(short(result.subnets[1])).toBe('2001:db8:abcd:1::')
    expect(short(result.subnets[15])).toBe('2001:db8:abcd:f::')
  })

  it('starts from the network even if a host address is given', () => {
    const result = splitIPv6(ip6('2001:db8:abcd:12::5'), 48, 64, 2)
    expect(short(result.network)).toBe('2001:db8:abcd::')
    expect(result.subnets.map(short)).toEqual(['2001:db8:abcd::', '2001:db8:abcd:1::'])
  })

  it('handles huge counts without listing them all', () => {
    const result = splitIPv6(ip6('2001:db8::'), 32, 64, 3)
    expect(result.total).toBe(2n ** 32n)
    expect(result.subnets.map(short)).toEqual(['2001:db8::', '2001:db8:0:1::', '2001:db8:0:2::'])
  })

  it('supports other sizes, e.g. a /56 into /60s', () => {
    const result = splitIPv6(ip6('2001:db8:0:ab00::'), 56, 60)
    expect(result.total).toBe(16n)
    expect(short(result.subnets[1])).toBe('2001:db8:0:ab10::')
  })

  it('a /64 contains exactly one /64', () => {
    expect(splitIPv6(ip6('2001:db8::'), 64).total).toBe(1n)
  })

  it('rejects a new prefix shorter than the network', () => {
    expectSubnetError(() => splitIPv6(ip6('2001:db8::'), 64, 48), 'invalidPrefix')
  })
})
