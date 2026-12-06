// ipv4-split.ts: dividing one IPv4 network into smaller subnets.
//
// Two methods:
//
// 1. EQUAL SPLIT ("split 192.168.1.0/24 into 5 subnets")
//    Borrow b host bits so that 2^b >= the number of subnets needed.
//    5 subnets -> b = 3 (2^3 = 8 >= 5) -> new prefix /24 + 3 = /27.
//    Every subnet has the same size: 2^(32-27) = 32 addresses.
//
// 2. VLSM, Variable Length Subnet Masking ("one LAN with 100 hosts,
//    one with 50, and a link with 2")
//    Each subnet gets just the size it needs, so less space is wasted.
//    Algorithm:
//      a) sort the requests from the most hosts to the fewest
//      b) for each one, pick the smallest block where block - 2 >= hosts
//      c) place the blocks one after another from the start of the network
//    Sorting largest-first guarantees every block starts on a multiple of
//    its own size (blocks are powers of two), which is required for a
//    valid subnet.

import { SubnetError } from './errors'
import { broadcastAddress, describeIPv4, networkAddress, validatePrefix, type IPv4SubnetInfo } from './ipv4'

/** Upper limit so a typo like "split into 99999999" can't freeze the browser. */
export const MAX_SUBNETS = 65536

// ---------------------------------------------------------------------------
// Equal split
// ---------------------------------------------------------------------------

export interface EqualSplitResult {
  network: number // the parent network address
  prefix: number // the parent prefix
  requested: number // how many subnets were asked for
  borrowedBits: number // host bits turned into subnet bits
  newPrefix: number // prefix of every new subnet
  subnets: IPv4SubnetInfo[] // all 2^borrowedBits subnets (can be more than requested)
}

/** How many bits must be borrowed to make at least `count` subnets: smallest b with 2^b >= count. */
export function bitsNeededFor(count: number): number {
  let bits = 0
  while (2 ** bits < count) bits++
  return bits
}

/**
 * Splits `address/prefix` into at least `count` equal subnets.
 * Any address inside the network is accepted; we start from its network address.
 */
export function splitEqual(address: number, prefix: number, count: number): EqualSplitResult {
  validatePrefix(prefix)
  if (!Number.isInteger(count) || count < 1 || count > MAX_SUBNETS) {
    throw new SubnetError('invalidCount', `The number of subnets must be between 1 and ${MAX_SUBNETS}`)
  }

  const borrowedBits = bitsNeededFor(count)
  const newPrefix = prefix + borrowedBits
  if (newPrefix > 32) {
    throw new SubnetError(
      'tooManySubnets',
      `/${prefix} has only ${32 - prefix} host bits, but ${count} subnets need ${borrowedBits}`,
    )
  }

  const network = networkAddress(address, prefix)
  const subnetSize = 2 ** (32 - newPrefix) // addresses per subnet
  const subnets: IPv4SubnetInfo[] = []
  for (let i = 0; i < 2 ** borrowedBits; i++) {
    // Subnet i starts i blocks after the beginning of the network.
    subnets.push(describeIPv4(network + i * subnetSize, newPrefix))
  }

  return { network, prefix, requested: count, borrowedBits, newPrefix, subnets }
}

// ---------------------------------------------------------------------------
// VLSM
// ---------------------------------------------------------------------------

export interface VlsmRequest {
  name: string // e.g. "Sales LAN"
  hosts: number // how many devices need an address
}

export interface VlsmAllocation extends IPv4SubnetInfo {
  name: string
  hostsNeeded: number
  unusedHosts: number // usable addresses left over in this subnet
}

export interface VlsmResult {
  network: number
  prefix: number
  allocations: VlsmAllocation[] // in allocation order (largest first)
  freeAddresses: number // addresses of the parent network left unassigned
}

/**
 * Smallest prefix whose subnet has at least `hosts` usable addresses.
 * We use the classic rule (block - 2 >= hosts) for every subnet, so even
 * a 2-host link gets a /30. That's what most courses and exams expect.
 */
export function prefixForHosts(hosts: number): number {
  if (!Number.isInteger(hosts) || hosts < 1) {
    throw new SubnetError('invalidHosts', `${hosts} is not a valid number of hosts`)
  }
  let hostBits = 2 // the smallest normal subnet is a /30: 4 addresses, 2 usable
  while (2 ** hostBits - 2 < hosts) hostBits++
  if (hostBits > 32) {
    throw new SubnetError('notEnoughSpace', `${hosts} hosts don't fit into any IPv4 subnet`)
  }
  return 32 - hostBits
}

/** Assigns a right-sized subnet to every request, inside `address/prefix`. */
export function vlsm(address: number, prefix: number, requests: VlsmRequest[]): VlsmResult {
  validatePrefix(prefix)
  const network = networkAddress(address, prefix)
  const lastAddress = broadcastAddress(address, prefix)

  // Step a) largest first. We copy with [...requests] so the caller's array
  // isn't reordered. sort() keeps equal elements in their original order.
  const sorted = [...requests].sort((a, b) => b.hosts - a.hosts)

  const allocations: VlsmAllocation[] = []
  let next = network // where the next subnet will start

  for (const request of sorted) {
    const subnetPrefix = prefixForHosts(request.hosts) // step b)
    const size = 2 ** (32 - subnetPrefix)

    // Step c) does the block still fit before the end of the parent network?
    if (subnetPrefix < prefix || next + size - 1 > lastAddress) {
      throw new SubnetError(
        'notEnoughSpace',
        `"${request.name}" (${request.hosts} hosts) does not fit in the remaining space`,
      )
    }

    const info = describeIPv4(next, subnetPrefix)
    allocations.push({
      ...info,
      name: request.name,
      hostsNeeded: request.hosts,
      unusedHosts: info.usableHosts - request.hosts,
    })
    next += size
  }

  return {
    network,
    prefix,
    allocations,
    freeAddresses: lastAddress - next + 1,
  }
}
