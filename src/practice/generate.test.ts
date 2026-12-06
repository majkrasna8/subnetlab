import { describe, expect, it } from 'vitest'
import { LANGUAGES, translate } from '../i18n/translate'
import { checkAnswer } from './check'
import { KINDS_BY_LEVEL, generateTask } from './generate'
import { seededRng } from './random'
import type { Level, Task } from './types'

const LEVELS: Level[] = ['easy', 'medium', 'hard']

/** 300 tasks per level, each from a different seed, so the tests are repeatable. */
function sample(level: Level): Task[] {
  return Array.from({ length: 300 }, (_, seed) => generateTask(level, seededRng(seed)))
}

describe('generateTask', () => {
  it('gives the same task for the same seed', () => {
    const a = generateTask('hard', seededRng(7))
    const b = generateTask('hard', seededRng(7))
    expect(b.question).toEqual(a.question)
    expect(b.answer).toBe(a.answer)
    expect(b.id).not.toBe(a.id) // ids are always unique
  })

  describe.each(LEVELS)('level %s', (level) => {
    const tasks = sample(level)

    it('only uses the kinds of its level, and all of them', () => {
      const kinds = new Set(tasks.map((task) => task.kind))
      expect([...kinds].sort()).toEqual([...KINDS_BY_LEVEL[level]].sort())
    })

    it('accepts its own answer as correct', () => {
      for (const task of tasks) {
        expect(checkAnswer(task, task.answer), `${task.kind}: ${task.answer}`).toEqual({ status: 'correct' })
      }
    })

    it('ends every explanation with the same answer', () => {
      for (const task of tasks) {
        const lastStep = task.steps[task.steps.length - 1]
        expect(lastStep).toEqual({ key: 'answer', params: { answer: task.answer } })
      }
    })

    it.each(LANGUAGES)('fills in every placeholder in the question and the steps (%s)', (lang) => {
      for (const task of tasks) {
        const texts = [
          translate(lang, `q.${task.kind}`, task.question),
          ...task.steps.map((s) => translate(lang, `step.${s.key}`, s.params)),
        ]
        for (const text of texts) {
          // No "{name}" left over, and no unresolved plural like "{n|one:...}" or a stray "#".
          expect(text, text).not.toMatch(/\{\w+[|}]/)
          expect(text, text).not.toMatch(/(^|\s)#(\s|$)/)
        }
      }
    })
  })

  it('uses only /8, /16 and /24 on easy', () => {
    for (const task of sample('easy')) {
      expect([8, 16, 24]).toContain(task.question.prefix)
    }
  })

  it('uses prefixes /12 to /30 on medium', () => {
    for (const task of sample('medium')) {
      expect(task.question.prefix).toBeGreaterThanOrEqual(12)
      expect(task.question.prefix).toBeLessThanOrEqual(30)
    }
  })

  it('never asks for the network or broadcast address itself', () => {
    for (const task of [...sample('easy'), ...sample('medium')]) {
      if (task.kind === 'network') expect(task.answer).not.toBe(task.question.address)
      if (task.kind === 'broadcast') expect(task.answer).not.toBe(task.question.address)
    }
  })

  it('keeps hard IPv4 answers at /30 or larger and IPv6 expand tasks contain ::', () => {
    for (const task of sample('hard')) {
      if (task.kind === 'split' || task.kind === 'vlsm') {
        expect(Number(task.answer.split('/')[1])).toBeLessThanOrEqual(30)
      }
      if (task.kind === 'v6Expand') expect(String(task.question.address)).toContain('::')
      if (task.kind === 'v6Compress') expect(String(task.question.address)).toHaveLength(39) // full form
    }
  })
})
