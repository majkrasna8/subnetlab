import { describe, expect, it } from 'vitest'
import { checkAnswer } from './check'
import type { AnswerKind, Task } from './types'

/** A hand-made task: only the answer fields matter for checking. */
function task(answerKind: AnswerKind, answer: string): Task {
  return { id: 0, level: 'easy', kind: 'network', question: {}, answerKind, answer, steps: [] }
}

/** checkAnswer, but returning just the status (plus the hint, if any). */
function check(answerKind: AnswerKind, answer: string, input: string): string {
  const result = checkAnswer(task(answerKind, answer), input)
  return result.hint ? `${result.status}:${result.hint}` : result.status
}

describe('checkAnswer', () => {
  it('treats empty input as unreadable', () => {
    expect(check('ipv4', '10.0.0.0', '')).toBe('unreadable')
    expect(check('number', '62', '   ')).toBe('unreadable')
  })

  it('compares IPv4 addresses as values', () => {
    expect(check('ipv4', '192.168.10.64', '192.168.10.64')).toBe('correct')
    expect(check('ipv4', '192.168.10.64', '  192.168.10.64 ')).toBe('correct')
    expect(check('ipv4', '192.168.10.64', '192.168.10.65')).toBe('wrong')
    expect(check('ipv4', '192.168.10.64', '192.168.10')).toBe('unreadable')
    expect(check('ipv4', '192.168.10.64', '192.168.10.64/26')).toBe('unreadable')
  })

  it('compares whole numbers', () => {
    expect(check('number', '62', '62')).toBe('correct')
    expect(check('number', '4094', '4 094')).toBe('correct')
    expect(check('number', '62', '64')).toBe('wrong')
    expect(check('number', '62', 'sixty-two')).toBe('unreadable')
    expect(check('number', '62', '-62')).toBe('unreadable')
    expect(check('number', '62', '62.5')).toBe('unreadable')
  })

  it('needs both address and prefix to match in CIDR answers', () => {
    expect(check('ipv4Cidr', '192.168.1.64/27', '192.168.1.64/27')).toBe('correct')
    expect(check('ipv4Cidr', '192.168.1.64/27', '192.168.1.64/255.255.255.224')).toBe('correct')
    expect(check('ipv4Cidr', '192.168.1.64/27', '192.168.1.64/26')).toBe('wrong')
    expect(check('ipv4Cidr', '192.168.1.64/27', '192.168.1.96/27')).toBe('wrong')
    expect(check('ipv4Cidr', '192.168.1.64/27', '192.168.1.64')).toBe('unreadable')
  })

  it('accepts an IPv6 network in any notation, with or without the prefix', () => {
    const answer = '2001:db8:abcd:1000::/52'
    expect(check('ipv6Network', answer, '2001:db8:abcd:1000::')).toBe('correct')
    expect(check('ipv6Network', answer, '2001:DB8:ABCD:1000::/52')).toBe('correct')
    expect(check('ipv6Network', answer, '2001:0db8:abcd:1000:0:0:0:0/52')).toBe('correct')
    expect(check('ipv6Network', answer, '2001:db8:abcd:1000::/48')).toBe('wrong')
    expect(check('ipv6Network', answer, '2001:db8:abcd::')).toBe('wrong')
    expect(check('ipv6Network', answer, 'not an address')).toBe('unreadable')
    expect(check('ipv6Network', answer, '2001:db8::/abc')).toBe('unreadable')
  })

  it('wants exactly the shortest form for compress tasks', () => {
    const answer = '2001:db8::ff00:42:8329'
    expect(check('ipv6Compressed', answer, '2001:db8::ff00:42:8329')).toBe('correct')
    expect(check('ipv6Compressed', answer, '2001:DB8::FF00:42:8329')).toBe('correct')
    expect(check('ipv6Compressed', answer, '2001:db8:0:0:0:ff00:42:8329')).toBe('wrong:notShortest')
    expect(check('ipv6Compressed', answer, '2001:0db8::ff00:0042:8329')).toBe('wrong:notShortest')
    expect(check('ipv6Compressed', answer, '2001:db8::ff00:42:8328')).toBe('wrong')
    expect(check('ipv6Compressed', answer, 'hello')).toBe('unreadable')
  })

  it('wants exactly the full form for expand tasks', () => {
    const answer = '2001:0db8:0000:0000:0000:0000:0000:0001'
    expect(check('ipv6Full', answer, answer)).toBe('correct')
    expect(check('ipv6Full', answer, answer.toUpperCase())).toBe('correct')
    expect(check('ipv6Full', answer, '2001:db8::1')).toBe('wrong:notFull')
    expect(check('ipv6Full', answer, '2001:0db8:0000:0000:0000:0000:0000:0002')).toBe('wrong')
  })
})
