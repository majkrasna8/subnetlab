// check.ts: decides whether a student's answer is right.
//
// We don't compare text, because "192.168.1.0" and " 192.168.1.0 " (or
// "2001:DB8::1" and "2001:db8:0::1") are the same answer. Instead we parse
// the answer with the library and compare the values.
//
// Three possible outcomes:
//   correct    - well done
//   wrong      - a valid answer, but not the right one (counts as a mistake)
//   unreadable - we couldn't understand the input (e.g. a typo like 192.168.1);
//                the student may try again, and it doesn't count

import { parseIPv4, parseIPv4Cidr } from '../lib/ipv4'
import { parseIPv6, parseIPv6Cidr } from '../lib/ipv6'
import type { Task } from './types'

export interface CheckResult {
  status: 'correct' | 'wrong' | 'unreadable'
  /** Extra feedback for IPv6 notation: the right address, written the wrong way. */
  hint?: 'notShortest' | 'notFull'
}

/** Runs `parse` and returns undefined instead of throwing when the input is invalid. */
function tryParse<T>(parse: () => T): T | undefined {
  try {
    return parse()
  } catch {
    return undefined
  }
}

export function checkAnswer(task: Task, rawInput: string): CheckResult {
  const input = rawInput.trim()
  if (input === '') return { status: 'unreadable' }

  // A small helper: turn a true/false comparison into a result.
  const verdict = (isRight: boolean): CheckResult => ({ status: isRight ? 'correct' : 'wrong' })

  switch (task.answerKind) {
    case 'ipv4': {
      const value = tryParse(() => parseIPv4(input))
      if (value === undefined) return { status: 'unreadable' }
      return verdict(value === parseIPv4(task.answer))
    }

    case 'number': {
      const digits = input.replace(/\s/g, '') // allow "4 094"
      if (!/^\d+$/.test(digits)) return { status: 'unreadable' }
      return verdict(Number(digits) === Number(task.answer))
    }

    case 'ipv4Cidr': {
      const given = tryParse(() => parseIPv4Cidr(input))
      if (given === undefined) return { status: 'unreadable' }
      const expected = parseIPv4Cidr(task.answer)
      return verdict(given.address === expected.address && given.prefix === expected.prefix)
    }

    case 'ipv6Network': {
      // The prefix may be left out ("2001:db8:abcd::"); if written, it must be right.
      const expected = parseIPv6Cidr(task.answer)
      if (input.includes('/')) {
        const given = tryParse(() => parseIPv6Cidr(input))
        if (given === undefined) return { status: 'unreadable' }
        return verdict(given.address === expected.address && given.prefix === expected.prefix)
      }
      const address = tryParse(() => parseIPv6(input))
      if (address === undefined) return { status: 'unreadable' }
      return verdict(address === expected.address)
    }

    case 'ipv6Compressed':
    case 'ipv6Full': {
      // Here the notation IS the question, so the text must match exactly
      // (ignoring upper/lower case and surrounding spaces).
      if (input.toLowerCase() === task.answer) return { status: 'correct' }
      const value = tryParse(() => parseIPv6(input))
      if (value === undefined) return { status: 'unreadable' }
      if (value === parseIPv6(task.answer)) {
        // Right address, wrong way of writing it: tell the student.
        return { status: 'wrong', hint: task.answerKind === 'ipv6Full' ? 'notFull' : 'notShortest' }
      }
      return { status: 'wrong' }
    }
  }
}
