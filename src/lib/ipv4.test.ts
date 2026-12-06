import { describe, expect, it } from 'vitest'
import {
  broadcastAddress,
  describeIPv4,
  firstHost,
  formatIPv4,
  lastHost,
  maskToPrefix,
  networkAddress,
  parseIPv4,
  parseIPv4Cidr,
  parseMask,
  prefixToMask,
  toBinary,
  totalAddresses,
  usableHosts,
  wildcardOf,
} from './ipv4'
import { expectSubnetError } from './test-helpers'

// Short helpers so the tests read like the examples in a textbook.
const ip = parseIPv4
const fmt = formatIPv4

describe('parseIPv4 / formatIPv4', () => {
  it('converts dotted decimal to a 32-bit number', () => {
    expect(ip('0.0.0.0')).toBe(0)
    expect(ip('0.0.0.1')).toBe(1)
    expect(ip('0.0.1.0')).toBe(256)
    expect(ip('192.168.10.77')).toBe(3232238157)
    expect(ip('255.255.255.255')).toBe(4294967295) // 2^32 - 1
  })

  it('formats numbers back to dotted decimal', () => {
    expect(fmt(0)).toBe('0.0.0.0')
    expect(fmt(3232238157)).toBe('192.168.10.77')
    expect(fmt(4294967295)).toBe('255.255.255.255')
  })

  it('round-trips addresses unchanged', () => {
    for (const text of ['10.0.0.1', '172.16.254.3', '128.0.0.0', '1.2.3.4']) {
      expect(fmt(ip(text))).toBe(text)
    }
  })

  it('ignores surrounding spaces', () => {
    expect(ip('  10.0.0.1 ')).toBe(ip('10.0.0.1'))
  })

  it.each([
    '',
    '1.2.3',
    '1.2.3.4.5',
    '256.1.1.1',
    '1.2.3.999',
    '1.2.3.-4',
    'a.b.c.d',
    '1..3.4',
    '01.2.3.4', // leading zero: ambiguous (octal?)
    '1.2.3.4/24', // a CIDR is not a plain address
  ])('rejects "%s"', (text) => {
    expectSubnetError(() => ip(text), 'invalidAddress')
  })
})

describe('toBinary', () => {
  it('shows 32 bits grouped per octet', () => {
    expect(toBinary(ip('192.168.10.77'))).toBe('11000000.10101000.00001010.01001101')
    expect(toBinary(ip('0.0.0.0'))).toBe('00000000.00000000.00000000.00000000')
    expect(toBinary(ip('255.255.255.192'))).toBe('11111111.11111111.11111111.11000000')
  })
})

describe('masks', () => {
  it.each([
    [0, '0.0.0.0'],
    [1, '128.0.0.0'],
    [8, '255.0.0.0'],
    [16, '255.255.0.0'],
    [20, '255.255.240.0'],
    [24, '255.255.255.0'],
    [26, '255.255.255.192'],
    [30, '255.255.255.252'],
    [31, '255.255.255.254'],
    [32, '255.255.255.255'],
  ])('/%i -> %s', (prefix, mask) => {
    expect(fmt(prefixToMask(prefix))).toBe(mask)
    expect(maskToPrefix(ip(mask))).toBe(prefix) // and back again
  })

  it('computes the wildcard as the inverted mask', () => {
    expect(fmt(wildcardOf(prefixToMask(26)))).toBe('0.0.0.63')
    expect(fmt(wildcardOf(prefixToMask(20)))).toBe('0.0.15.255')
    expect(fmt(wildcardOf(prefixToMask(0)))).toBe('255.255.255.255')
    expect(fmt(wildcardOf(prefixToMask(32)))).toBe('0.0.0.0')
  })

  it('round-trips every prefix from 0 to 32', () => {
    for (let prefix = 0; prefix <= 32; prefix++) {
      expect(maskToPrefix(prefixToMask(prefix))).toBe(prefix)
    }
  })

  it.each([-1, 33, 1.5, Number.NaN])('rejects prefix %s', (prefix) => {
    expectSubnetError(() => prefixToMask(prefix), 'invalidPrefix')
  })

  it.each(['255.0.255.0', '255.255.255.1', '0.255.255.255', '255.255.254.255'])(
    'rejects non-contiguous mask %s',
    (mask) => {
      expectSubnetError(() => parseMask(mask), 'invalidMask')
    },
  )

  it('reports a badly written mask as invalidMask', () => {
    expectSubnetError(() => parseMask('255.255.255'), 'invalidMask')
  })
})

describe('parseIPv4Cidr', () => {
  it('reads address/prefix', () => {
    expect(parseIPv4Cidr('10.1.2.3/8')).toEqual({ address: ip('10.1.2.3'), prefix: 8 })
    expect(parseIPv4Cidr(' 192.168.0.0/24 ')).toEqual({ address: ip('192.168.0.0'), prefix: 24 })
  })

  it('reads address/mask too', () => {
    expect(parseIPv4Cidr('10.1.2.3/255.255.0.0')).toEqual({ address: ip('10.1.2.3'), prefix: 16 })
  })

  it.each(['10.0.0.1', '10.0.0.1/', '10.0.0.1/33', '10.0.0.1/8/8', '10.0.0.1/abc', '10.0.0.1/-1'])(
    'rejects "%s"',
    (text) => {
      expectSubnetError(() => parseIPv4Cidr(text), 'invalidPrefix')
    },
  )

  it('rejects a bad address part', () => {
    expectSubnetError(() => parseIPv4Cidr('300.0.0.1/8'), 'invalidAddress')
  })

  it('rejects a bad mask part', () => {
    expectSubnetError(() => parseIPv4Cidr('10.0.0.1/255.0.255.0'), 'invalidMask')
  })
})

describe('subnet math', () => {
  it('solves the classic 192.168.10.77/26 example', () => {
    const info = describeIPv4(ip('192.168.10.77'), 26)
    expect(fmt(info.mask)).toBe('255.255.255.192')
    expect(fmt(info.wildcard)).toBe('0.0.0.63')
    expect(fmt(info.network)).toBe('192.168.10.64')
    expect(fmt(info.broadcast)).toBe('192.168.10.127')
    expect(fmt(info.firstHost)).toBe('192.168.10.65')
    expect(fmt(info.lastHost)).toBe('192.168.10.126')
    expect(info.totalAddresses).toBe(64)
    expect(info.usableHosts).toBe(62)
  })

  it('handles a prefix that splits the third octet (/20)', () => {
    // 50 = 00110010, mask 240 = 11110000 -> 00110000 = 48
    const info = describeIPv4(ip('200.100.50.25'), 20)
    expect(fmt(info.network)).toBe('200.100.48.0')
    expect(fmt(info.broadcast)).toBe('200.100.63.255')
    expect(fmt(info.firstHost)).toBe('200.100.48.1')
    expect(fmt(info.lastHost)).toBe('200.100.63.254')
    expect(info.usableHosts).toBe(4094)
  })

  it('works for addresses with the top bit set (no negative numbers)', () => {
    expect(fmt(networkAddress(ip('255.255.255.255'), 24))).toBe('255.255.255.0')
    expect(networkAddress(ip('200.0.0.1'), 8)).toBeGreaterThan(0)
    expect(broadcastAddress(ip('192.168.1.1'), 24)).toBe(ip('192.168.1.255'))
  })

  it('treats /31 as a point-to-point link with 2 usable addresses (RFC 3021)', () => {
    const info = describeIPv4(ip('10.0.0.1'), 31)
    expect(fmt(info.network)).toBe('10.0.0.0')
    expect(fmt(info.broadcast)).toBe('10.0.0.1')
    expect(fmt(info.firstHost)).toBe('10.0.0.0')
    expect(fmt(info.lastHost)).toBe('10.0.0.1')
    expect(info.usableHosts).toBe(2)
  })

  it('treats /32 as a single host', () => {
    const address = ip('10.1.2.3')
    expect(networkAddress(address, 32)).toBe(address)
    expect(broadcastAddress(address, 32)).toBe(address)
    expect(firstHost(address, 32)).toBe(address)
    expect(lastHost(address, 32)).toBe(address)
    expect(usableHosts(32)).toBe(1)
  })

  it('handles /0, the whole IPv4 space', () => {
    const info = describeIPv4(ip('8.8.8.8'), 0)
    expect(fmt(info.network)).toBe('0.0.0.0')
    expect(fmt(info.broadcast)).toBe('255.255.255.255')
    expect(info.totalAddresses).toBe(2 ** 32)
    expect(info.usableHosts).toBe(2 ** 32 - 2)
  })

  it.each([
    [8, 16777216, 16777214],
    [16, 65536, 65534],
    [24, 256, 254],
    [30, 4, 2],
  ])('/%i has %i addresses and %i usable hosts', (prefix, total, usable) => {
    expect(totalAddresses(prefix)).toBe(total)
    expect(usableHosts(prefix)).toBe(usable)
  })

  it('keeps the basic rules true for many random addresses', () => {
    // A small "property test": whatever the input, these must always hold.
    for (let i = 0; i < 1000; i++) {
      const address = Math.floor(Math.random() * 2 ** 32)
      const prefix = Math.floor(Math.random() * 31) // 0-30
      const info = describeIPv4(address, prefix)
      expect(info.network).toBeLessThanOrEqual(address)
      expect(address).toBeLessThanOrEqual(info.broadcast)
      expect(info.broadcast - info.network + 1).toBe(info.totalAddresses)
      expect(info.network % info.totalAddresses).toBe(0) // subnets start on a block boundary
      expect(info.lastHost - info.firstHost + 1).toBe(info.usableHosts)
    }
  })
})
