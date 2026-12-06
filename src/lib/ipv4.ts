// ipv4.ts: IPv4 addresses and the math of a single subnet.
//
// THE BIG IDEA
// An IPv4 address is just a 32-bit number. "192.168.10.77" is only a
// human-friendly way to write it: four 8-bit pieces (octets) in decimal.
//
//   192      .168      .10       .77
//   11000000 .10101000 .00001010 .01001101   <- the same 32 bits
//
// So we store every address as a plain JavaScript number and do the
// subnetting with bitwise operators, exactly like you would on paper:
//
//   network   = address AND mask
//   broadcast = network OR wildcard     (wildcard = NOT mask)
//
// ONE JAVASCRIPT GOTCHA
// JavaScript's bitwise operators (&, |, ~, <<) treat numbers as *signed*
// 32-bit integers. Anything with the top bit set (>= 128.0.0.0) comes out
// negative: (0xC0A80A4D & 0xFFFFFF00) is -1062729216, not 3232238080.
// Writing `>>> 0` (unsigned shift right by zero) converts the result back
// to an unsigned number between 0 and 4294967295. That's why you'll see
// `>>> 0` after almost every bitwise operation in this file.

import { SubnetError } from './errors'

/** Everything you can know about one IPv4 subnet. Addresses are 32-bit numbers. */
export interface IPv4SubnetInfo {
  address: number // the address the user typed (may be any address inside the subnet)
  prefix: number // prefix length, 0-32
  mask: number // subnet mask, e.g. 255.255.255.192
  wildcard: number // inverted mask, e.g. 0.0.0.63 (used in Cisco ACLs and OSPF)
  network: number // first address of the subnet
  broadcast: number // last address of the subnet
  firstHost: number // first address a device can use
  lastHost: number // last address a device can use
  totalAddresses: number // 2^(host bits)
  usableHosts: number // addresses a device can actually use
}

// ---------------------------------------------------------------------------
// Parsing and formatting
// ---------------------------------------------------------------------------

/**
 * Turns "192.168.10.77" into the number 3232238157.
 * Throws a SubnetError('invalidAddress') for anything that isn't exactly
 * four decimal octets 0-255. Leading zeros ("010") are rejected because
 * some tools read them as octal, which makes them ambiguous.
 */
export function parseIPv4(text: string): number {
  const parts = text.trim().split('.')
  if (parts.length !== 4) {
    throw new SubnetError('invalidAddress', `"${text}" must have 4 octets separated by dots`)
  }

  let result = 0
  for (const part of parts) {
    // ^\d{1,3}$ = one to three digits and nothing else
    if (!/^\d{1,3}$/.test(part) || (part.length > 1 && part.startsWith('0'))) {
      throw new SubnetError('invalidAddress', `"${part}" is not a valid octet in "${text}"`)
    }
    const octet = Number(part)
    if (octet > 255) {
      throw new SubnetError('invalidAddress', `${octet} is larger than 255 in "${text}"`)
    }
    // Shift what we have 8 bits to the left and put the new octet at the end.
    // We multiply by 256 instead of using << 8 to avoid the signed-number gotcha.
    result = result * 256 + octet
  }
  return result
}

/** Turns the number 3232238157 back into "192.168.10.77". */
export function formatIPv4(value: number): string {
  // Take each octet out with a shift, then keep only its 8 bits with "& 255".
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.')
}

/**
 * Shows the 32 bits of an address, grouped per octet:
 * 192.168.10.77 -> "11000000.10101000.00001010.01001101"
 */
export function toBinary(value: number): string {
  return [24, 16, 8, 0]
    .map((shift) => ((value >>> shift) & 255).toString(2).padStart(8, '0'))
    .join('.')
}

/** Checks that a prefix is a whole number from 0 to 32. */
export function validatePrefix(prefix: number): void {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new SubnetError('invalidPrefix', `/${prefix} is not a valid IPv4 prefix (0-32)`)
  }
}

/**
 * Reads CIDR notation: "192.168.10.77/26" -> { address, prefix: 26 }.
 * The part after the slash can also be a dotted mask: "192.168.10.77/255.255.255.192".
 */
export function parseIPv4Cidr(text: string): { address: number; prefix: number } {
  const [addressPart, prefixPart, ...extra] = text.trim().split('/')
  if (prefixPart === undefined || extra.length > 0) {
    throw new SubnetError('invalidPrefix', `"${text}" must look like 192.168.1.0/24`)
  }

  const address = parseIPv4(addressPart)
  const prefixText = prefixPart.trim()

  // A dotted mask after the slash? Convert it to a prefix length.
  if (prefixText.includes('.')) {
    return { address, prefix: parseMask(prefixText) }
  }

  if (!/^\d{1,2}$/.test(prefixText)) {
    throw new SubnetError('invalidPrefix', `"/${prefixText}" is not a valid prefix`)
  }
  const prefix = Number(prefixText)
  validatePrefix(prefix)
  return { address, prefix }
}

// ---------------------------------------------------------------------------
// Masks
// ---------------------------------------------------------------------------

/**
 * /26 -> 255.255.255.192: `prefix` ones followed by zeros.
 *
 *   11111111.11111111.11111111.11000000
 *   \_________ 26 ones _________/\ 6 /
 */
export function prefixToMask(prefix: number): number {
  validatePrefix(prefix)
  // Special case: JavaScript only uses the lowest 5 bits of a shift amount,
  // so "x << 32" is the same as "x << 0". A /0 mask is simply all zeros.
  if (prefix === 0) return 0
  // Start with 32 ones and push zeros in from the right.
  return (0xffffffff << (32 - prefix)) >>> 0
}

/** The wildcard mask is the mask with every bit flipped: 255.255.255.192 -> 0.0.0.63. */
export function wildcardOf(mask: number): number {
  return ~mask >>> 0
}

/**
 * 255.255.255.192 (as a number) -> 26.
 * Throws 'invalidMask' if the ones aren't contiguous, like 255.0.255.0.
 */
export function maskToPrefix(mask: number): number {
  const wildcard = wildcardOf(mask)
  // A valid wildcard looks like 000...0111...1. Adding 1 to it gives
  // 000...1000...0, which shares no bits with it, so their AND is 0.
  // Any "hole" in the mask breaks that rule.
  if ((wildcard & (wildcard + 1)) !== 0) {
    throw new SubnetError('invalidMask', `${formatIPv4(mask)} is not a valid subnet mask`)
  }
  // Math.clz32 counts leading zero bits. The wildcard has exactly
  // `prefix` leading zeros (because the mask has `prefix` leading ones).
  return Math.clz32(wildcard)
}

/** "255.255.255.192" -> 26 */
export function parseMask(text: string): number {
  try {
    return maskToPrefix(parseIPv4(text))
  } catch {
    throw new SubnetError('invalidMask', `"${text}" is not a valid subnet mask`)
  }
}

// ---------------------------------------------------------------------------
// Subnet math
// ---------------------------------------------------------------------------

/** Network address = address AND mask (keeps the network bits, clears the host bits). */
export function networkAddress(address: number, prefix: number): number {
  return (address & prefixToMask(prefix)) >>> 0
}

/** Broadcast address = network OR wildcard (sets all host bits to 1). */
export function broadcastAddress(address: number, prefix: number): number {
  return (networkAddress(address, prefix) | wildcardOf(prefixToMask(prefix))) >>> 0
}

/** Total addresses in the subnet = 2^(host bits). /26 -> 2^6 = 64. */
export function totalAddresses(prefix: number): number {
  validatePrefix(prefix)
  return 2 ** (32 - prefix)
}

/**
 * Addresses a device can use.
 * Normally 2^(host bits) - 2, because the network and broadcast addresses
 * are reserved. Two exceptions:
 *   /31 -> 2 (point-to-point links have no need for those two, see RFC 3021)
 *   /32 -> 1 (a single host, e.g. a loopback or a host route)
 */
export function usableHosts(prefix: number): number {
  if (prefix === 32) return 1
  if (prefix === 31) return 2
  return totalAddresses(prefix) - 2
}

/** First usable address: network + 1 (or the network itself for /31 and /32). */
export function firstHost(address: number, prefix: number): number {
  const network = networkAddress(address, prefix)
  return prefix >= 31 ? network : network + 1
}

/** Last usable address: broadcast - 1 (or the broadcast itself for /31 and /32). */
export function lastHost(address: number, prefix: number): number {
  const broadcast = broadcastAddress(address, prefix)
  return prefix >= 31 ? broadcast : broadcast - 1
}

/** Calculates everything about the subnet that `address/prefix` belongs to. */
export function describeIPv4(address: number, prefix: number): IPv4SubnetInfo {
  const mask = prefixToMask(prefix) // also validates the prefix
  return {
    address,
    prefix,
    mask,
    wildcard: wildcardOf(mask),
    network: networkAddress(address, prefix),
    broadcast: broadcastAddress(address, prefix),
    firstHost: firstHost(address, prefix),
    lastHost: lastHost(address, prefix),
    totalAddresses: totalAddresses(prefix),
    usableHosts: usableHosts(prefix),
  }
}
