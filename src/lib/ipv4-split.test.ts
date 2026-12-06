import { describe, expect, it } from 'vitest'
import { formatIPv4, parseIPv4 } from './ipv4'
import { MAX_SUBNETS, bitsNeededFor, prefixForHosts, splitEqual, vlsm } from './ipv4-split'
import { expectSubnetError } from './test-helpers'

const ip = parseIPv4
const fmt = formatIPv4

describe('bitsNeededFor', () => {
  it.each([
    [1, 0],
    [2, 1],
    [3, 2],
    [4, 2],
    [5, 3],
    [8, 3],
    [9, 4],
    [256, 8],
  ])('%i subnets need %i borrowed bits', (count, bits) => {
    expect(bitsNeededFor(count)).toBe(bits)
  })
})

describe('splitEqual', () => {
  it('splits a /24 into 4 subnets of /26', () => {
    const result = splitEqual(ip('192.168.1.0'), 24, 4)
    expect(result.borrowedBits).toBe(2)
    expect(result.newPrefix).toBe(26)
    expect(result.subnets.map((s) => fmt(s.network))).toEqual([
      '192.168.1.0',
      '192.168.1.64',
      '192.168.1.128',
      '192.168.1.192',
    ])
    expect(result.subnets.map((s) => fmt(s.broadcast))).toEqual([
      '192.168.1.63',
      '192.168.1.127',
      '192.168.1.191',
      '192.168.1.255',
    ])
    expect(result.subnets.every((s) => s.usableHosts === 62)).toBe(true)
  })

  it('rounds up to a power of two: 5 subnets -> 8 subnets of /27', () => {
    const result = splitEqual(ip('192.168.1.0'), 24, 5)
    expect(result.requested).toBe(5)
    expect(result.newPrefix).toBe(27)
    expect(result.subnets).toHaveLength(8)
    expect(fmt(result.subnets[7].network)).toBe('192.168.1.224')
  })

  it('returns the network itself when asked for 1 subnet', () => {
    const result = splitEqual(ip('10.0.0.0'), 8, 1)
    expect(result.newPrefix).toBe(8)
    expect(result.subnets).toHaveLength(1)
    expect(fmt(result.subnets[0].network)).toBe('10.0.0.0')
  })

  it('starts from the network address even if a host address is given', () => {
    const result = splitEqual(ip('192.168.1.77'), 24, 2)
    expect(fmt(result.network)).toBe('192.168.1.0')
    expect(fmt(result.subnets[1].network)).toBe('192.168.1.128')
  })

  it('splits across octets: 10.0.0.0/8 into 256 subnets of /16', () => {
    const result = splitEqual(ip('10.0.0.0'), 8, 256)
    expect(result.newPrefix).toBe(16)
    expect(fmt(result.subnets[1].network)).toBe('10.1.0.0')
    expect(fmt(result.subnets[255].network)).toBe('10.255.0.0')
    expect(fmt(result.subnets[255].broadcast)).toBe('10.255.255.255')
  })

  it('can go all the way down to /32', () => {
    const result = splitEqual(ip('10.0.0.0'), 30, 4)
    expect(result.newPrefix).toBe(32)
    expect(result.subnets.map((s) => fmt(s.network))).toEqual(['10.0.0.0', '10.0.0.1', '10.0.0.2', '10.0.0.3'])
  })

  it('fails when there are not enough host bits', () => {
    expectSubnetError(() => splitEqual(ip('10.0.0.0'), 30, 5), 'tooManySubnets')
    expectSubnetError(() => splitEqual(ip('10.0.0.0'), 32, 2), 'tooManySubnets')
  })

  it.each([0, -3, 1.5, MAX_SUBNETS + 1])('rejects a count of %s', (count) => {
    expectSubnetError(() => splitEqual(ip('10.0.0.0'), 8, count), 'invalidCount')
  })

  it('rejects an invalid parent prefix', () => {
    expectSubnetError(() => splitEqual(ip('10.0.0.0'), 40, 2), 'invalidPrefix')
  })
})

describe('prefixForHosts', () => {
  it.each([
    [1, 30],
    [2, 30],
    [3, 29],
    [6, 29],
    [7, 28],
    [14, 28],
    [15, 27],
    [30, 27],
    [31, 26],
    [62, 26],
    [63, 25],
    [100, 25],
    [126, 25],
    [127, 24],
    [254, 24],
    [255, 23],
  ])('%i hosts -> /%i', (hosts, prefix) => {
    expect(prefixForHosts(hosts)).toBe(prefix)
  })

  it.each([0, -1, 2.5])('rejects %s hosts', (hosts) => {
    expectSubnetError(() => prefixForHosts(hosts), 'invalidHosts')
  })
})

describe('vlsm', () => {
  it('allocates the classic exercise largest-first', () => {
    const result = vlsm(ip('192.168.1.0'), 24, [
      { name: 'A', hosts: 50 },
      { name: 'B', hosts: 100 },
      { name: 'C', hosts: 20 },
      { name: 'D', hosts: 2 },
    ])

    const summary = result.allocations.map((a) => `${a.name} ${fmt(a.network)}/${a.prefix}-${fmt(a.broadcast)}`)
    expect(summary).toEqual([
      'B 192.168.1.0/25-192.168.1.127',
      'A 192.168.1.128/26-192.168.1.191',
      'C 192.168.1.192/27-192.168.1.223',
      'D 192.168.1.224/30-192.168.1.227',
    ])
    expect(result.allocations[0].unusedHosts).toBe(126 - 100)
    expect(result.allocations[3].unusedHosts).toBe(0)
    expect(result.freeAddresses).toBe(255 - 227) // .228 to .255
  })

  it('does not reorder the array that was passed in', () => {
    const requests = [
      { name: 'small', hosts: 5 },
      { name: 'big', hosts: 60 },
    ]
    vlsm(ip('10.0.0.0'), 24, requests)
    expect(requests[0].name).toBe('small')
  })

  it('keeps the original order for equal host counts', () => {
    const result = vlsm(ip('10.0.0.0'), 24, [
      { name: 'X', hosts: 50 },
      { name: 'Y', hosts: 50 },
    ])
    expect(result.allocations.map((a) => a.name)).toEqual(['X', 'Y'])
    expect(fmt(result.allocations[1].network)).toBe('10.0.0.64')
  })

  it('can fill the network exactly', () => {
    const hosts = [126, 62, 30, 14, 6, 2, 2] // 128+64+32+16+8+4+4 = 256 addresses
    const result = vlsm(
      ip('10.0.0.0'),
      24,
      hosts.map((h, i) => ({ name: `net${i}`, hosts: h })),
    )
    expect(result.freeAddresses).toBe(0)
    expect(fmt(result.allocations[6].broadcast)).toBe('10.0.0.255')
  })

  it('returns an empty plan for no requests', () => {
    const result = vlsm(ip('10.0.0.0'), 24, [])
    expect(result.allocations).toEqual([])
    expect(result.freeAddresses).toBe(256)
  })

  it('fails when the requests do not fit', () => {
    expectSubnetError(
      () =>
        vlsm(ip('10.0.0.0'), 24, [
          { name: 'big', hosts: 200 },
          { name: 'more', hosts: 100 },
        ]),
      'notEnoughSpace',
    )
  })

  it('fails when a single request is bigger than the whole network', () => {
    expectSubnetError(() => vlsm(ip('10.0.0.0'), 26, [{ name: 'big', hosts: 100 }]), 'notEnoughSpace')
  })

  it('every allocation is aligned and inside the parent network', () => {
    const result = vlsm(ip('172.16.0.0'), 16, [
      { name: 'a', hosts: 1000 },
      { name: 'b', hosts: 3 },
      { name: 'c', hosts: 500 },
      { name: 'd', hosts: 60 },
      { name: 'e', hosts: 2000 },
    ])
    for (const a of result.allocations) {
      expect(a.network % a.totalAddresses).toBe(0)
      expect(a.network).toBeGreaterThanOrEqual(ip('172.16.0.0'))
      expect(a.broadcast).toBeLessThanOrEqual(ip('172.16.255.255'))
      expect(a.usableHosts).toBeGreaterThanOrEqual(a.hostsNeeded)
    }
  })
})
