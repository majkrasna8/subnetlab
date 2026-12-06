import { describe, expect, it } from 'vitest'
import { parseIPv4 } from '../lib/ipv4'
import { splitEqual, vlsm } from '../lib/ipv4-split'
import { parseIPv6 } from '../lib/ipv6'
import { explainSplit, explainSubnet, explainV6Compress, explainV6Expand, explainV6Network, explainVlsm } from './explain'
import type { Step } from './types'

const ip = parseIPv4
const keys = (steps: Step[]) => steps.map((s) => s.key)
const last = (steps: Step[]) => steps[steps.length - 1]

describe('explainSubnet', () => {
  it('explains a network address with AND and the block-size shortcut', () => {
    const steps = explainSubnet('network', ip('192.168.10.77'), 26)
    expect(keys(steps)).toEqual(['prefixSplit', 'andMask', 'blockShortcut', 'answer'])
    expect(steps[0].params).toEqual({ prefix: 26, hostBits: 6 })

    const [address, mask, network] = steps[1].lines!
    expect(address.bits).toBe('11000000.10101000.00001010.01001101')
    expect(mask.op).toBe('AND')
    expect(mask.bits).toBe('11111111.11111111.11111111.11000000')
    expect(network.result).toBe(true)
    expect(network.bits).toBe('11000000.10101000.00001010.01000000')
    expect(network.value).toBe('192.168.10.64')

    expect(steps[2].params).toEqual({ octet: 4, maskOctet: 192, block: 64, value: 77, start: 64, end: 127 })
    expect(last(steps).params).toEqual({ answer: '192.168.10.64' })
  })

  it('uses the whole-octet shortcut for /8, /16, /24', () => {
    const steps = explainSubnet('broadcast', ip('172.20.5.9'), 16)
    expect(keys(steps)).toEqual(['prefixSplit', 'andMask', 'orWildcard', 'octetBoundary', 'answer'])
    expect(steps[3].params).toEqual({ prefix: 16, keep: 2 })
    expect(steps[2].lines![1]).toMatchObject({ op: 'OR', label: 'wildcard', value: '0.0.255.255' })
    expect(last(steps).params).toEqual({ answer: '172.20.255.255' })
  })

  it('finds the shortcut octet when the prefix ends in the third octet', () => {
    const steps = explainSubnet('firstHost', ip('200.100.50.25'), 20)
    expect(steps.find((s) => s.key === 'blockShortcut')!.params).toEqual({
      octet: 3,
      maskOctet: 240,
      block: 16,
      value: 50,
      start: 48,
      end: 63,
    })
    expect(steps.find((s) => s.key === 'plusOne')!.params).toEqual({
      network: '200.100.48.0',
      result: '200.100.48.1',
    })
    expect(last(steps).params).toEqual({ answer: '200.100.48.1' })
  })

  it('explains the last host as broadcast - 1', () => {
    const steps = explainSubnet('lastHost', ip('200.100.50.25'), 20)
    expect(steps.find((s) => s.key === 'minusOne')!.params).toEqual({
      broadcast: '200.100.63.255',
      result: '200.100.63.254',
    })
  })

  it('explains the host count', () => {
    const steps = explainSubnet('usableHosts', ip('10.0.0.1'), 26)
    expect(steps[1].params).toEqual({ hostBits: 6, total: 64, usable: 62 })
    expect(last(steps).params).toEqual({ answer: '62' })
  })

  it('explains the mask and wildcard', () => {
    const mask = explainSubnet('mask', ip('10.0.0.1'), 26)
    expect(mask[1].lines![0].value).toBe('255.255.255.192')

    const wildcard = explainSubnet('wildcard', ip('10.0.0.1'), 26)
    expect(keys(wildcard)).toEqual(['prefixSplit', 'maskFromPrefix', 'invertMask', 'answer'])
    expect(wildcard[2].lines![1]).toMatchObject({ label: 'wildcard', value: '0.0.0.63', result: true })
  })

  it('refuses task kinds it cannot explain', () => {
    expect(() => explainSubnet('split', ip('10.0.0.1'), 8)).toThrow()
  })
})

describe('explainSplit', () => {
  it('explains subnet #3 of a /24 split into 5', () => {
    const steps = explainSplit(splitEqual(ip('192.168.1.0'), 24, 5), 3)
    expect(keys(steps)).toEqual(['borrowBits', 'newPrefix', 'blockSize', 'nthSubnet', 'answer'])
    expect(steps[0].params).toEqual({ count: 5, bits: 3, power: 8 })
    expect(steps[1].params).toEqual({ old: 24, bits: 3, new: 27 })
    expect(steps[2].params).toEqual({ hostBits: 5, size: 32 })
    expect(steps[3].params).toMatchObject({ n: 3, before: 2, offset: 64, subnet: '192.168.1.64' })
    expect(last(steps).params).toEqual({ answer: '192.168.1.64/27' })
  })
})

describe('explainVlsm', () => {
  it('places subnets largest first and stops at the target', () => {
    const result = vlsm(ip('192.168.1.0'), 24, [
      { name: 'A', hosts: 50 },
      { name: 'B', hosts: 100 },
      { name: 'C', hosts: 20 },
      { name: 'D', hosts: 2 },
    ])
    const steps = explainVlsm(result, 'C')
    expect(keys(steps)).toEqual(['vlsmSort', 'vlsmPlace', 'vlsmPlace', 'vlsmPlace', 'answer'])
    expect(steps[0].params).toEqual({ order: 'B (100), A (50), C (20), D (2)' })
    expect(steps[3].params).toEqual({ name: 'C', hosts: 20, size: 32, prefix: 27, network: '192.168.1.192' })
    expect(last(steps).params).toEqual({ answer: '192.168.1.192/27' })
  })
})

describe('IPv6 explanations', () => {
  it('shows the binary of the group where the prefix ends', () => {
    const steps = explainV6Network(parseIPv6('2001:db8:abcd:1234::1'), 52)
    expect(keys(steps)).toEqual(['v6Expand', 'v6PrefixInGroup', 'answer'])
    expect(steps[1].params).toEqual({ prefix: 52, whole: 3, group: 4, keep: 4, before: '1234', after: '1000' })
    expect(steps[1].lines![0].bits).toBe('0001001000110100')
    expect(steps[1].lines![1].bits).toBe('0001000000000000')
    expect(last(steps).params).toEqual({ answer: '2001:db8:abcd:1000::/52' })
  })

  it('uses whole groups when the prefix is a multiple of 16', () => {
    const steps = explainV6Network(parseIPv6('2001:db8:abcd:1234::1'), 48)
    expect(steps[1]).toEqual({ key: 'v6PrefixWhole', params: { prefix: 48, groups: 3 } })
    expect(last(steps).params).toEqual({ answer: '2001:db8:abcd::/48' })
  })

  it('explains compression in two steps', () => {
    const steps = explainV6Compress(parseIPv6('2001:0db8:0000:0000:0000:ff00:0042:8329'))
    expect(steps[0].params).toEqual({ result: '2001:db8:0:0:0:ff00:42:8329' })
    expect(steps[1]).toEqual({
      key: 'v6DoubleColon',
      params: { length: 3, from: 3, to: 5, result: '2001:db8::ff00:42:8329' },
    })
  })

  it('says when there is nothing to compress with ::', () => {
    const steps = explainV6Compress(parseIPv6('2001:db8:0:1:1:1:1:1'))
    expect(keys(steps)).toEqual(['v6DropZeros', 'v6NoDoubleColon', 'answer'])
  })

  it('explains expansion by counting the written groups', () => {
    const steps = explainV6Expand(parseIPv6('2001:db8::1'), '2001:db8::1')
    expect(steps[0].params).toEqual({ written: 3, missing: 5, result: '2001:db8:0:0:0:0:0:1' })
    expect(last(steps).params).toEqual({ answer: '2001:0db8:0000:0000:0000:0000:0000:0001' })

    expect(explainV6Expand(0n, '::')[0].params).toMatchObject({ written: 0, missing: 8 })
  })
})
