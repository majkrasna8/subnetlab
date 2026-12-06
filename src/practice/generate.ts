// generate.ts: creates random practice tasks.
//
// Difficulty levels:
//   easy   /8, /16 or /24 only, so whole octets are kept or zeroed.
//          Questions: network, broadcast, first host, last host.
//   medium any prefix from /12 to /30, so the prefix can end inside an octet.
//          Adds: usable hosts, subnet mask, wildcard mask.
//   hard   equal splits, VLSM, and IPv6 (network, compress, expand).
//
// Each task already contains its correct answer and the worked solution,
// so the page only has to show it and compare the student's answer.

import { describeIPv4, formatIPv4, networkAddress } from '../lib/ipv4'
import { splitEqual, vlsm, type VlsmRequest } from '../lib/ipv4-split'
import { compressIPv6, expandIPv6, ipv6Network } from '../lib/ipv6'
import { explainSplit, explainSubnet, explainV6Compress, explainV6Expand, explainV6Network, explainVlsm } from './explain'
import { pick, randomInt, type Rng } from './random'
import type { Level, Task, TaskKind } from './types'

export const KINDS_BY_LEVEL: Record<Level, readonly TaskKind[]> = {
  easy: ['network', 'broadcast', 'firstHost', 'lastHost'],
  medium: ['network', 'broadcast', 'firstHost', 'lastHost', 'usableHosts', 'mask', 'wildcard'],
  hard: ['split', 'vlsm', 'v6Network', 'v6Compress', 'v6Expand'],
}

let nextId = 1

/** Creates one random task for the given level. Pass a seeded rng in tests. */
export function generateTask(level: Level, rng: Rng = Math.random): Task {
  const kind = pick(rng, KINDS_BY_LEVEL[level])
  // `Omit<Task, 'id' | 'level'>`: the builders fill in everything except these two.
  let task: Omit<Task, 'id' | 'level'>
  switch (kind) {
    case 'split':
      task = splitTask(rng)
      break
    case 'vlsm':
      task = vlsmTask(rng)
      break
    case 'v6Network':
      task = v6NetworkTask(rng)
      break
    case 'v6Compress':
      task = v6CompressTask(rng)
      break
    case 'v6Expand':
      task = v6ExpandTask(rng)
      break
    default:
      task = subnetTask(kind, level, rng)
  }
  return { id: nextId++, level, ...task }
}

// ---------------------------------------------------------------------------
// Random addresses
// ---------------------------------------------------------------------------

/** Builds an address from four octets: (10, 0, 0, 1) -> 10.0.0.1 as a number. */
function fromOctets(a: number, b: number, c: number, d: number): number {
  return ((a * 256 + b) * 256 + c) * 256 + d
}

/**
 * A random address that looks like a real host: the first octet is 1-223
 * (no multicast or reserved ranges) and not 127 (loopback), and it is
 * neither the network nor the broadcast address of its subnet, which
 * would make the question too easy.
 */
function randomHost(rng: Rng, prefix: number): number {
  for (;;) {
    let first = randomInt(rng, 1, 223)
    if (first === 127) first = 128
    const address = fromOctets(first, randomInt(rng, 0, 255), randomInt(rng, 0, 255), randomInt(rng, 0, 255))
    const info = describeIPv4(address, prefix)
    if (address !== info.network && address !== info.broadcast) return address
  }
}

/** A random private network (10.x, 172.16-31.x or 192.168.x) of the given prefix. */
function randomPrivateNetwork(rng: Rng, prefix: number): number {
  const r = () => randomInt(rng, 0, 255)
  const address = pick(rng, [
    () => fromOctets(10, r(), r(), r()),
    () => fromOctets(172, randomInt(rng, 16, 31), r(), r()),
    () => fromOctets(192, 168, r(), r()),
  ])()
  return networkAddress(address, prefix)
}

// ---------------------------------------------------------------------------
// IPv4 tasks
// ---------------------------------------------------------------------------

function subnetTask(kind: TaskKind, level: Level, rng: Rng): Omit<Task, 'id' | 'level'> {
  const prefix = level === 'easy' ? pick(rng, [8, 16, 24]) : randomInt(rng, 12, 30)
  const address = randomHost(rng, prefix)
  const info = describeIPv4(address, prefix)

  const answers: Partial<Record<TaskKind, string>> = {
    network: formatIPv4(info.network),
    broadcast: formatIPv4(info.broadcast),
    firstHost: formatIPv4(info.firstHost),
    lastHost: formatIPv4(info.lastHost),
    usableHosts: String(info.usableHosts),
    mask: formatIPv4(info.mask),
    wildcard: formatIPv4(info.wildcard),
  }

  return {
    kind,
    question: { address: formatIPv4(address), prefix },
    answerKind: kind === 'usableHosts' ? 'number' : 'ipv4',
    answer: answers[kind]!, // "!" tells TypeScript we know this kind has an entry
    steps: explainSubnet(kind, address, prefix),
  }
}

function splitTask(rng: Rng): Omit<Task, 'id' | 'level'> {
  const prefix = randomInt(rng, 16, 26)
  // Keep every new subnet at /30 or bigger: at most (30 - prefix) borrowed bits.
  const maxCount = Math.min(16, 2 ** (30 - prefix))
  const count = randomInt(rng, 3, maxCount)
  const network = randomPrivateNetwork(rng, prefix)
  const n = randomInt(rng, 2, count) // which subnet to ask about (#1 would be too easy)

  const split = splitEqual(network, prefix, count)
  return {
    kind: 'split',
    question: { network: formatIPv4(network), prefix, count, n },
    answerKind: 'ipv4Cidr',
    answer: `${formatIPv4(split.subnets[n - 1].network)}/${split.newPrefix}`,
    steps: explainSplit(split, n),
  }
}

function vlsmTask(rng: Rng): Omit<Task, 'id' | 'level'> {
  const network = randomPrivateNetwork(rng, 24)
  const names = ['A', 'B', 'C', 'D']

  // Pick random host counts until they fit into the /24.
  // Counts are all different, so "largest first" has exactly one order.
  for (;;) {
    const count = randomInt(rng, 3, 4)
    const hosts = new Set<number>()
    while (hosts.size < count) hosts.add(randomInt(rng, 2, 120))
    const requests: VlsmRequest[] = [...hosts].map((h, i) => ({ name: names[i], hosts: h }))

    try {
      const result = vlsm(network, 24, requests)
      const target = pick(rng, requests).name
      const allocation = result.allocations.find((a) => a.name === target)!
      return {
        kind: 'vlsm',
        question: {
          network: formatIPv4(network),
          prefix: 24,
          list: requests.map((r) => `${r.name} = ${r.hosts}`).join(', '),
          target,
        },
        answerKind: 'ipv4Cidr',
        answer: `${formatIPv4(allocation.network)}/${allocation.prefix}`,
        steps: explainVlsm(result, target),
      }
    } catch {
      // Didn't fit: try again with new numbers.
    }
  }
}

// ---------------------------------------------------------------------------
// IPv6 tasks
// ---------------------------------------------------------------------------

/** Glues eight 16-bit groups into one 128-bit value. */
function fromGroups(groups: number[]): bigint {
  return groups.reduce((value, g) => (value << 16n) | BigInt(g), 0n)
}

/**
 * A random 2001:db8:... address (2001:db8::/32 is reserved for documentation
 * and examples) with a run of 2-4 zero groups, and groups of different
 * lengths so the full form has leading zeros to remove.
 */
function randomCompressible(rng: Rng): bigint {
  const groups = [0x2001, 0x0db8]
  const runStart = randomInt(rng, 2, 6)
  const runLength = randomInt(rng, 2, 8 - runStart)
  for (let i = 2; i < 8; i++) {
    if (i >= runStart && i < runStart + runLength) {
      groups.push(0)
    } else if (rng() < 0.2) {
      groups.push(0) // a stray zero group, sometimes making a tie
    } else {
      const digits = randomInt(rng, 1, 4)
      groups.push(randomInt(rng, 1, 16 ** digits - 1))
    }
  }
  return fromGroups(groups)
}

function v6NetworkTask(rng: Rng): Omit<Task, 'id' | 'level'> {
  const groups = [0x2001, 0x0db8]
  for (let i = 2; i < 8; i++) groups.push(randomInt(rng, 1, 0xffff))
  const address = fromGroups(groups)
  const prefix = pick(rng, [36, 40, 44, 48, 52, 56, 60, 64])

  return {
    kind: 'v6Network',
    question: { address: compressIPv6(address), prefix },
    answerKind: 'ipv6Network',
    answer: `${compressIPv6(ipv6Network(address, prefix))}/${prefix}`,
    steps: explainV6Network(address, prefix),
  }
}

function v6CompressTask(rng: Rng): Omit<Task, 'id' | 'level'> {
  const value = randomCompressible(rng)
  return {
    kind: 'v6Compress',
    question: { address: expandIPv6(value) },
    answerKind: 'ipv6Compressed',
    answer: compressIPv6(value),
    steps: explainV6Compress(value),
  }
}

function v6ExpandTask(rng: Rng): Omit<Task, 'id' | 'level'> {
  const value = randomCompressible(rng)
  const shown = compressIPv6(value)
  return {
    kind: 'v6Expand',
    question: { address: shown },
    answerKind: 'ipv6Full',
    answer: expandIPv6(value),
    steps: explainV6Expand(value, shown),
  }
}
