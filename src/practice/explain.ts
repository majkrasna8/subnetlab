// explain.ts: builds the step-by-step worked solution for each task.
//
// The functions here return DATA, not sentences: each step is a message key
// (like 'andMask'), the numbers that go into that message, and optionally some
// binary lines to draw. The Explanation component turns that into text in the
// user's language. That keeps this file free of any wording or UI code,
// and easy to test.

import { describeIPv4, formatIPv4, prefixToMask, toBinary, wildcardOf } from '../lib/ipv4'
import type { EqualSplitResult, VlsmResult } from '../lib/ipv4-split'
import { compressIPv6, expandIPv6, groupsOf, ipv6Network, longestZeroRun } from '../lib/ipv6'
import type { BinaryLine, Step, TaskKind } from './types'

/** Builds one binary line for an IPv4 value. */
function v4Line(label: BinaryLine['label'], value: number, prefix: number, extra: Partial<BinaryLine> = {}): BinaryLine {
  return { label, bits: toBinary(value), value: formatIPv4(value), prefix, ...extra }
}

function answerStep(answer: string): Step {
  return { key: 'answer', params: { answer } }
}

// ---------------------------------------------------------------------------
// One IPv4 subnet
// ---------------------------------------------------------------------------

/** "Network = address AND mask", shown in binary. */
function andMaskStep(address: number, prefix: number): Step {
  const info = describeIPv4(address, prefix)
  return {
    key: 'andMask',
    lines: [
      v4Line('address', address, prefix),
      v4Line('mask', info.mask, prefix, { op: 'AND' }),
      v4Line('network', info.network, prefix, { result: true }),
    ],
  }
}

/** "Broadcast = network OR wildcard", shown in binary. */
function orWildcardStep(address: number, prefix: number): Step {
  const info = describeIPv4(address, prefix)
  return {
    key: 'orWildcard',
    params: { wildcard: formatIPv4(info.wildcard) },
    lines: [
      v4Line('network', info.network, prefix),
      v4Line('wildcard', info.wildcard, prefix, { op: 'OR' }),
      v4Line('broadcast', info.broadcast, prefix, { result: true }),
    ],
  }
}

/**
 * The quick mental method, without binary.
 * - If the prefix is a multiple of 8, whole octets are copied or zeroed.
 * - Otherwise use the "block size" (also called the magic number) of the
 *   octet where the prefix ends: subnets start at multiples of it.
 */
function shortcutStep(address: number, prefix: number): Step {
  if (prefix % 8 === 0) {
    return { key: 'octetBoundary', params: { prefix, keep: prefix / 8 } }
  }
  const octetIndex = Math.floor(prefix / 8) // 0 = first octet ... 3 = last octet
  const shift = 24 - 8 * octetIndex // how far that octet is from the right edge
  const maskOctet = (prefixToMask(prefix) >>> shift) & 255
  const value = (address >>> shift) & 255
  const block = 256 - maskOctet
  const start = Math.floor(value / block) * block
  return {
    key: 'blockShortcut',
    params: { octet: octetIndex + 1, maskOctet, block, value, start, end: start + block - 1 },
  }
}

/** Worked solution for one of the single-subnet IPv4 questions. */
export function explainSubnet(kind: TaskKind, address: number, prefix: number): Step[] {
  const info = describeIPv4(address, prefix)
  const hostBits = 32 - prefix
  const steps: Step[] = [{ key: 'prefixSplit', params: { prefix, hostBits } }]

  switch (kind) {
    case 'network':
      steps.push(andMaskStep(address, prefix), shortcutStep(address, prefix), answerStep(formatIPv4(info.network)))
      break

    case 'broadcast':
      steps.push(
        andMaskStep(address, prefix),
        orWildcardStep(address, prefix),
        shortcutStep(address, prefix),
        answerStep(formatIPv4(info.broadcast)),
      )
      break

    case 'firstHost':
      steps.push(
        andMaskStep(address, prefix),
        shortcutStep(address, prefix),
        { key: 'plusOne', params: { network: formatIPv4(info.network), result: formatIPv4(info.firstHost) } },
        answerStep(formatIPv4(info.firstHost)),
      )
      break

    case 'lastHost':
      steps.push(
        andMaskStep(address, prefix),
        orWildcardStep(address, prefix),
        shortcutStep(address, prefix),
        { key: 'minusOne', params: { broadcast: formatIPv4(info.broadcast), result: formatIPv4(info.lastHost) } },
        answerStep(formatIPv4(info.lastHost)),
      )
      break

    case 'usableHosts':
      steps.push(
        { key: 'hostCount', params: { hostBits, total: info.totalAddresses, usable: info.usableHosts } },
        answerStep(String(info.usableHosts)),
      )
      break

    case 'mask':
      steps.push(
        { key: 'maskFromPrefix', params: { prefix, hostBits }, lines: [v4Line('mask', info.mask, prefix)] },
        answerStep(formatIPv4(info.mask)),
      )
      break

    case 'wildcard':
      steps.push(
        { key: 'maskFromPrefix', params: { prefix, hostBits }, lines: [v4Line('mask', info.mask, prefix)] },
        {
          key: 'invertMask',
          lines: [v4Line('mask', info.mask, prefix), v4Line('wildcard', wildcardOf(info.mask), prefix, { result: true })],
        },
        answerStep(formatIPv4(info.wildcard)),
      )
      break

    default:
      throw new Error(`explainSubnet cannot explain "${kind}"`)
  }
  return steps
}

// ---------------------------------------------------------------------------
// Splitting and VLSM
// ---------------------------------------------------------------------------

/** Worked solution for "what is subnet #n when splitting into `count`?" */
export function explainSplit(split: EqualSplitResult, n: number): Step[] {
  const { borrowedBits, newPrefix, prefix, network, requested } = split
  const size = 2 ** (32 - newPrefix)
  const subnet = split.subnets[n - 1].network
  const answer = `${formatIPv4(subnet)}/${newPrefix}`

  return [
    { key: 'borrowBits', params: { count: requested, bits: borrowedBits, power: 2 ** borrowedBits } },
    { key: 'newPrefix', params: { old: prefix, bits: borrowedBits, new: newPrefix } },
    { key: 'blockSize', params: { hostBits: 32 - newPrefix, size } },
    {
      key: 'nthSubnet',
      params: { n, before: n - 1, size, offset: (n - 1) * size, network: formatIPv4(network), subnet: formatIPv4(subnet) },
      lines: [v4Line('network', network, newPrefix), v4Line('subnet', subnet, newPrefix, { result: true })],
    },
    answerStep(answer),
  ]
}

/** Worked VLSM solution, up to and including the subnet that was asked about. */
export function explainVlsm(result: VlsmResult, target: string): Step[] {
  const order = result.allocations.map((a) => `${a.name} (${a.hostsNeeded})`).join(', ')
  const steps: Step[] = [{ key: 'vlsmSort', params: { order } }]

  for (const a of result.allocations) {
    steps.push({
      key: 'vlsmPlace',
      params: {
        name: a.name,
        hosts: a.hostsNeeded,
        size: a.totalAddresses,
        prefix: a.prefix,
        network: formatIPv4(a.network),
      },
    })
    if (a.name === target) {
      steps.push(answerStep(`${formatIPv4(a.network)}/${a.prefix}`))
      break
    }
  }
  return steps
}

// ---------------------------------------------------------------------------
// IPv6
// ---------------------------------------------------------------------------

const hex4 = (n: number) => n.toString(16).padStart(4, '0')

/** Worked solution for "what is the network of this IPv6 address/prefix?" */
export function explainV6Network(address: bigint, prefix: number): Step[] {
  const network = ipv6Network(address, prefix)
  const steps: Step[] = [{ key: 'v6Expand', params: { expanded: expandIPv6(address) } }]

  if (prefix % 16 === 0) {
    steps.push({ key: 'v6PrefixWhole', params: { prefix, groups: prefix / 16 } })
  } else {
    // The prefix ends inside a group: show that group in binary.
    const whole = Math.floor(prefix / 16) // complete groups that are kept
    const keep = prefix % 16 // bits kept from the next group
    const before = groupsOf(address)[whole]
    const after = groupsOf(network)[whole]
    steps.push({
      key: 'v6PrefixInGroup',
      params: { prefix, whole, group: whole + 1, keep, before: hex4(before), after: hex4(after) },
      lines: [
        { label: 'groupBefore', bits: before.toString(2).padStart(16, '0'), value: hex4(before), prefix: keep },
        { label: 'groupAfter', bits: after.toString(2).padStart(16, '0'), value: hex4(after), prefix: keep, result: true },
      ],
    })
  }

  steps.push(answerStep(`${compressIPv6(network)}/${prefix}`))
  return steps
}

/** Worked solution for "write this address in its shortest form". */
export function explainV6Compress(value: bigint): Step[] {
  const groups = groupsOf(value)
  const noLeadingZeros = groups.map((g) => g.toString(16)).join(':')
  const run = longestZeroRun(groups)
  const answer = compressIPv6(value)

  const steps: Step[] = [{ key: 'v6DropZeros', params: { result: noLeadingZeros } }]
  if (run.length >= 2) {
    steps.push({
      key: 'v6DoubleColon',
      params: { length: run.length, from: run.start + 1, to: run.start + run.length, result: answer },
    })
  } else {
    steps.push({ key: 'v6NoDoubleColon' })
  }
  steps.push(answerStep(answer))
  return steps
}

/** Worked solution for "write this address in full". `shown` is the text the student saw. */
export function explainV6Expand(value: bigint, shown: string): Step[] {
  // Count the groups that were actually written on both sides of "::".
  const written = shown
    .split('::')
    .flatMap((half) => (half === '' ? [] : half.split(':'))).length
  const withZeros = groupsOf(value)
    .map((g) => g.toString(16))
    .join(':')

  return [
    { key: 'v6CountGroups', params: { written, missing: 8 - written, result: withZeros } },
    { key: 'v6Pad', params: { result: expandIPv6(value) } },
    answerStep(expandIPv6(value)),
  ]
}
