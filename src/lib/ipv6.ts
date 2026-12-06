// ipv6.ts: IPv6 addresses, prefixes, and splitting into /64s.
//
// An IPv6 address is a 128-bit number, written as eight 16-bit groups
// ("hextets") in hexadecimal:
//
//   2001:0db8:0000:0000:0000:ff00:0042:8329
//
// 128 bits don't fit in a normal JavaScript number (only 53 bits are exact),
// so we use BigInt. BigInt literals end in "n": 16n, 0xffffn, 1n << 64n.
// BigInt supports the same bitwise operators (&, |, ~, <<, >>), and it has
// no signed-32-bit gotcha like the IPv4 code has.
//
// COMPRESSION RULES (RFC 5952, the "canonical" form)
//   1. Drop leading zeros in each group:     0db8 -> db8, 0000 -> 0
//   2. Replace the LONGEST run of two or more all-zero groups with "::".
//      If two runs are equally long, compress the first one.
//      "::" may appear only once, or nobody could tell how many zeros it hides.
//   3. Use lowercase letters.
//   2001:0db8:0000:0000:0000:ff00:0042:8329 -> 2001:db8::ff00:42:8329

import { SubnetError } from './errors'

/** All 128 bits set: used to flip bits without going past 128 bits. */
const ALL_ONES = (1n << 128n) - 1n

export interface IPv6SubnetInfo {
  address: bigint
  prefix: number // 0-128
  network: bigint // first address (all interface bits 0)
  lastAddress: bigint // last address (all interface bits 1). IPv6 has no broadcast.
  totalAddresses: bigint // 2^(128 - prefix)
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

/**
 * Reads any valid way of writing an IPv6 address ("2001:db8::1",
 * "2001:0DB8:0:0:0:0:0:1", "::") and returns it as a 128-bit BigInt.
 * (Embedded IPv4 forms like ::ffff:1.2.3.4 are not supported in this version.)
 */
export function parseIPv6(text: string): bigint {
  const input = text.trim().toLowerCase()
  const invalid = (reason: string) => new SubnetError('invalidAddress', `"${text}" ${reason}`)

  if (!/^[0-9a-f:]+$/.test(input)) throw invalid('may only contain hex digits and colons')

  // Split on "::" first. One piece means there was no "::", two means exactly one.
  const halves = input.split('::')
  if (halves.length > 2) throw invalid('may contain "::" only once')

  // "a:b::c" -> head ["a","b"], tail ["c"]. An empty half means no groups.
  const head = halves[0] === '' ? [] : halves[0].split(':')
  const tail = halves.length === 2 && halves[1] !== '' ? halves[1].split(':') : []

  for (const group of [...head, ...tail]) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) throw invalid(`has an invalid group "${group}"`)
  }

  let groups: string[]
  if (halves.length === 1) {
    if (head.length !== 8) throw invalid('must have 8 groups (or use "::")')
    groups = head
  } else {
    // "::" stands for as many zero groups as needed to reach 8, at least one.
    const missing = 8 - head.length - tail.length
    if (missing < 1) throw invalid('has too many groups')
    groups = [...head, ...Array<string>(missing).fill('0'), ...tail]
  }

  // Glue the eight 16-bit groups together: shift left 16 bits, add the next group.
  let value = 0n
  for (const group of groups) {
    value = (value << 16n) | BigInt(parseInt(group, 16))
  }
  return value
}

/** Reads "2001:db8::/32" -> { address, prefix: 32 }. */
export function parseIPv6Cidr(text: string): { address: bigint; prefix: number } {
  const [addressPart, prefixPart, ...extra] = text.trim().split('/')
  if (prefixPart === undefined || extra.length > 0 || !/^\d{1,3}$/.test(prefixPart.trim())) {
    throw new SubnetError('invalidPrefix', `"${text}" must look like 2001:db8::/32`)
  }
  const prefix = Number(prefixPart.trim())
  validatePrefix6(prefix)
  return { address: parseIPv6(addressPart), prefix }
}

/** Checks that a prefix is a whole number from 0 to 128. */
export function validatePrefix6(prefix: number): void {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) {
    throw new SubnetError('invalidPrefix', `/${prefix} is not a valid IPv6 prefix (0-128)`)
  }
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/** Splits a 128-bit value into its eight 16-bit groups, as numbers. */
export function groupsOf(value: bigint): number[] {
  const groups: number[] = []
  for (let i = 7; i >= 0; i--) {
    // Move group i to the bottom, then keep only its 16 bits.
    groups.push(Number((value >> BigInt(i * 16)) & 0xffffn))
  }
  return groups
}

/** Full form, every group with 4 digits: 2001:0db8:0000:0000:0000:0000:0000:0001 */
export function expandIPv6(value: bigint): string {
  return groupsOf(value)
    .map((g) => g.toString(16).padStart(4, '0'))
    .join(':')
}

/**
 * Finds the longest run of zero groups (compression rule 2).
 * Returns where it starts (index 0-7) and how many groups it covers.
 * On a tie the first run wins. { start: -1, length: 0 } means no zeros at all.
 */
export function longestZeroRun(groups: number[]): { start: number; length: number } {
  let best = { start: -1, length: 0 }
  let i = 0
  while (i < groups.length) {
    if (groups[i] !== 0) {
      i++
      continue
    }
    const start = i
    while (i < groups.length && groups[i] === 0) i++
    const length = i - start
    // strictly greater, so on a tie the first run wins
    if (length > best.length) best = { start, length }
  }
  return best
}

/** Shortest canonical form (RFC 5952): 2001:db8::1 */
export function compressIPv6(value: bigint): string {
  const groups = groupsOf(value)
  const run = longestZeroRun(groups)

  const hex = groups.map((g) => g.toString(16)) // toString(16) drops leading zeros (rule 1)
  if (run.length < 2) return hex.join(':') // a single 0 group is not compressed

  const before = hex.slice(0, run.start).join(':')
  const after = hex.slice(run.start + run.length).join(':')
  return `${before}::${after}`
}

/** All 128 bits, grouped per hextet: "0010000000000001:0000110110111000:..." */
export function ipv6ToBinary(value: bigint): string {
  return groupsOf(value)
    .map((g) => g.toString(2).padStart(16, '0'))
    .join(':')
}

// ---------------------------------------------------------------------------
// Prefix math: the same idea as IPv4, just with 128 bits
// ---------------------------------------------------------------------------

/** /48 -> 48 ones followed by 80 zeros. */
export function ipv6Mask(prefix: number): bigint {
  validatePrefix6(prefix)
  // (1 << prefix) - 1 gives `prefix` ones at the right; shift them to the left edge.
  return ((1n << BigInt(prefix)) - 1n) << BigInt(128 - prefix)
}

/** Network = address AND mask. */
export function ipv6Network(address: bigint, prefix: number): bigint {
  return address & ipv6Mask(prefix)
}

/** Last address = network OR (NOT mask). We AND with ALL_ONES because ~ on a BigInt makes it negative. */
export function ipv6LastAddress(address: bigint, prefix: number): bigint {
  return ipv6Network(address, prefix) | (~ipv6Mask(prefix) & ALL_ONES)
}

export function describeIPv6(address: bigint, prefix: number): IPv6SubnetInfo {
  return {
    address,
    prefix,
    network: ipv6Network(address, prefix),
    lastAddress: ipv6LastAddress(address, prefix),
    totalAddresses: 1n << BigInt(128 - prefix),
  }
}

// ---------------------------------------------------------------------------
// Splitting
// ---------------------------------------------------------------------------

export interface IPv6SplitResult {
  network: bigint
  prefix: number
  newPrefix: number
  total: bigint // how many subnets exist in total (can be astronomically large)
  subnets: bigint[] // network addresses of the first `limit` subnets
}

/**
 * Splits `address/prefix` into subnets of size /newPrefix (default /64,
 * the standard size for one LAN). There can be billions of them (a /32
 * holds 2^32 /64s), so only the first `limit` are listed.
 */
export function splitIPv6(address: bigint, prefix: number, newPrefix = 64, limit = 16): IPv6SplitResult {
  validatePrefix6(prefix)
  validatePrefix6(newPrefix)
  if (newPrefix < prefix) {
    throw new SubnetError('invalidPrefix', `/${newPrefix} is larger than the network /${prefix}`)
  }

  const network = ipv6Network(address, prefix)
  const total = 1n << BigInt(newPrefix - prefix) // 2^(bits borrowed)
  const step = 1n << BigInt(128 - newPrefix) // addresses per subnet

  const subnets: bigint[] = []
  for (let i = 0n; i < total && i < BigInt(limit); i++) {
    subnets.push(network + i * step)
  }
  return { network, prefix, newPrefix, total, subnets }
}
