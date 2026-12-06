// calculate.ts: the logic behind the Calculator page (no React here).
//
// analyze() reads whatever the user typed, decides whether it is IPv4 or
// IPv6, and returns everything the page needs to display. Errors come back
// as a value ({ kind: 'error', code }) instead of being thrown, because for
// the page a typo is a normal situation, not a crash.

import { SubnetError, type SubnetErrorCode } from '../lib/errors'
import { describeIPv4, parseIPv4Cidr, toBinary, formatIPv4, type IPv4SubnetInfo } from '../lib/ipv4'
import type { VlsmRequest } from '../lib/ipv4-split'
import { describeIPv6, groupsOf, parseIPv6Cidr, type IPv6SubnetInfo } from '../lib/ipv6'
import type { BinaryLine } from '../practice/types'

export type Analysis =
  | { kind: 'ipv4'; info: IPv4SubnetInfo }
  | { kind: 'ipv6'; info: IPv6SubnetInfo }
  | { kind: 'error'; code: SubnetErrorCode }

/** Runs `fn`. A SubnetError becomes { error: code }; any other error is a real bug and is re-thrown. */
export function attempt<T>(fn: () => T): { value: T } | { error: SubnetErrorCode } {
  try {
    return { value: fn() }
  } catch (error) {
    if (error instanceof SubnetError) return { error: error.code }
    throw error
  }
}

/**
 * Accepts:
 *   192.168.10.77/26
 *   192.168.10.77/255.255.255.192
 *   192.168.10.77 255.255.255.192   (address and mask separated by a space, as on Cisco devices)
 *   2001:db8::1/64
 */
export function analyze(input: string): Analysis {
  const text = input
    .trim()
    .replace(/\s*\/\s*/, '/') // "10.0.0.1 / 24" -> "10.0.0.1/24"
    .replace(/\s+/, '/') // "10.0.0.1 255.0.0.0" -> "10.0.0.1/255.0.0.0"

  // A colon can only appear in IPv6, so that's how we tell them apart.
  if (text.includes(':')) {
    const result = attempt(() => parseIPv6Cidr(text))
    if ('error' in result) return { kind: 'error', code: result.error }
    return { kind: 'ipv6', info: describeIPv6(result.value.address, result.value.prefix) }
  }

  const result = attempt(() => parseIPv4Cidr(text))
  if ('error' in result) return { kind: 'error', code: result.error }
  return { kind: 'ipv4', info: describeIPv4(result.value.address, result.value.prefix) }
}

// ---------------------------------------------------------------------------
// Binary breakdowns
// ---------------------------------------------------------------------------

function v4Line(label: BinaryLine['label'], value: number, prefix: number, extra: Partial<BinaryLine> = {}): BinaryLine {
  return { label, bits: toBinary(value), value: formatIPv4(value), prefix, ...extra }
}

/** Three small calculations: the network (AND), the broadcast (OR), and the host range. */
export function ipv4BinaryLines(info: IPv4SubnetInfo) {
  const p = info.prefix
  return {
    network: [
      v4Line('address', info.address, p),
      v4Line('mask', info.mask, p, { op: 'AND' }),
      v4Line('network', info.network, p, { result: true }),
    ],
    broadcast: [
      v4Line('network', info.network, p),
      v4Line('wildcard', info.wildcard, p, { op: 'OR' }),
      v4Line('broadcast', info.broadcast, p, { result: true }),
    ],
    hosts: [v4Line('firstHost', info.firstHost, p), v4Line('lastHost', info.lastHost, p)],
  }
}

/** One line per 16-bit group; the bits that belong to the prefix are highlighted. */
export function ipv6GroupLines(info: IPv6SubnetInfo): BinaryLine[] {
  return groupsOf(info.address).map((group, i) => ({
    label: 'group',
    labelParams: { n: i + 1 },
    bits: group.toString(2).padStart(16, '0'),
    value: group.toString(16).padStart(4, '0'),
    // How many bits of THIS group are prefix bits: between 0 and 16.
    prefix: Math.min(16, Math.max(0, info.prefix - 16 * i)),
  }))
}

// ---------------------------------------------------------------------------
// VLSM input
// ---------------------------------------------------------------------------

/**
 * Reads a list of host counts for VLSM, separated by commas, semicolons or
 * new lines. Each entry is a number ("50") or a name and a number
 * ("Sales=50" or "Sales: 50"). Unnamed entries are called A, B, C, ...
 */
export function parseVlsmList(text: string): VlsmRequest[] {
  const entries = text
    .split(/[,;\n]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '')

  return entries.map((entry, i) => {
    // (?:(.+?)\s*[=:]\s*)?  optional "name=" part, captured as match[1]
    // (\d+)                 the host count, captured as match[2]
    const match = /^(?:(.+?)\s*[=:]\s*)?(\d+)$/.exec(entry)
    if (!match || Number(match[2]) < 1) {
      throw new SubnetError('invalidHosts', `"${entry}" is not a valid host count`)
    }
    const defaultName = i < 26 ? String.fromCharCode(65 + i) : `N${i + 1}` // 65 is 'A'
    return { name: match[1] ?? defaultName, hosts: Number(match[2]) }
  })
}
