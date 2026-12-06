// @vitest-environment jsdom
// Component tests: render the page and use it the way a student would.
import { describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { generateTask } from '../practice/generate'
import { seededRng } from '../practice/random'
import { PracticePage } from './PracticePage'

const SEED = 42

/** The task the page will show first: the same seed gives the same task. */
const firstTask = () => generateTask('easy', seededRng(SEED))

function setup() {
  const user = userEvent.setup()
  render(<PracticePage rng={seededRng(SEED)} />)
  return { user, input: screen.getByRole('textbox', { name: 'Your answer' }) }
}

describe('PracticePage', () => {
  it('accepts the right answer', async () => {
    const { user, input } = setup()
    await user.type(input, `${firstTask().answer}{Enter}`)

    expect(screen.getByText('Correct!')).toBeInTheDocument()
    expect(input).toBeDisabled()
    // The solution is available but closed.
    expect(screen.getByRole('button', { name: 'Show the solution' })).toBeInTheDocument()
    expect(screen.queryByText('Step by step')).not.toBeInTheDocument()
  })

  it('explains a wrong answer straight away', async () => {
    const { user, input } = setup()
    await user.type(input, '0.0.0.0{Enter}') // never right: first octets are 1-223

    expect(screen.getByText('Not quite.')).toBeInTheDocument()
    expect(screen.getByText(`The correct answer is ${firstTask().answer}.`)).toBeInTheDocument()
    expect(screen.getByText('Step by step')).toBeInTheDocument()
    expect(screen.getByText(`Answer: ${firstTask().answer}`)).toBeInTheDocument()
  })

  it('lets you retry after an unreadable answer', async () => {
    const { user, input } = setup()
    await user.type(input, 'hello{Enter}')

    expect(screen.getByText(/couldn't read that answer/)).toBeInTheDocument()
    expect(input).toBeEnabled()

    await user.clear(input)
    await user.type(input, `${firstTask().answer}{Enter}`)
    expect(screen.getByText('Correct!')).toBeInTheDocument()
  })

  it('moves on to a fresh task with "Next task"', async () => {
    const { user, input } = setup()
    await user.type(input, '0.0.0.0{Enter}')
    await user.click(screen.getByRole('button', { name: 'Next task' }))

    const newInput = screen.getByRole('textbox', { name: 'Your answer' })
    expect(newInput).toBeEnabled()
    expect(newInput).toHaveValue('')
    expect(screen.queryByText('Not quite.')).not.toBeInTheDocument()
  })

  it('switches difficulty', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Hard' }))
    expect(screen.getByRole('button', { name: 'Hard' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Easy' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('PracticePage score and streak', () => {
  /** The number shown under a stat label, e.g. stat('Score'). */
  function stat(label: string): string {
    const progress = screen.getByRole('region', { name: 'Your progress' })
    return within(progress).getByText(label).nextElementSibling!.textContent!
  }

  /** Answers the current task correctly and moves on. */
  async function answerRight(user: ReturnType<typeof userEvent.setup>, rngForAnswers: () => number) {
    const task = generateTask('easy', rngForAnswers)
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), `${task.answer}{Enter}`)
    await user.click(screen.getByRole('button', { name: 'Next task' }))
  }

  it('starts at zero', () => {
    setup()
    expect(stat('Score')).toBe('0')
    expect(stat('Streak')).toBe('0')
    expect(stat('Accuracy')).toBe('–')
  })

  it('adds points and builds a streak, then a wrong answer ends it', async () => {
    const { user } = setup()
    // The page and this copy use identical seeded generators, so they
    // produce the same tasks in the same order: we always know the answer.
    const twin = seededRng(SEED)
    await answerRight(user, twin)
    await answerRight(user, twin)
    expect(stat('Score')).toBe('2')
    expect(stat('Streak')).toBe('2')

    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), '0.0.0.0{Enter}')
    expect(stat('Streak')).toBe('0')
    expect(stat('Best streak')).toBe('2')
    expect(stat('Accuracy')).toBe('67 %')
    expect(screen.getByText('Your streak ended at 2.')).toBeInTheDocument()
  })

  it('does not count unreadable answers', async () => {
    const { user, input } = setup()
    await user.type(input, 'oops{Enter}')
    expect(stat('Accuracy')).toBe('–')

    await user.clear(input)
    await user.type(input, '0.0.0.0{Enter}')
    expect(screen.getByText('0 of 1 correct')).toBeInTheDocument()
  })

  it('a second Enter after answering goes to the next task without counting again', async () => {
    const { user, input } = setup()
    await user.type(input, '0.0.0.0{Enter}')
    // Focus is now on "Next task", so Enter starts a new task.
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('')
    expect(screen.getByText('0 of 1 correct')).toBeInTheDocument()
  })

  it('saves progress in localStorage and loads it again', async () => {
    const first = setup()
    await first.user.type(first.input, `${firstTask().answer}{Enter}`)
    expect(stat('Score')).toBe('1')
    cleanup() // remove the page, as if the browser tab was closed

    setup() // "reopen" the app
    expect(stat('Score')).toBe('1')
    expect(stat('Streak')).toBe('1')
  })

  it('resets after confirming', async () => {
    const { user, input } = setup()
    await user.type(input, `${firstTask().answer}{Enter}`)

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false) // Cancel
    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    expect(stat('Score')).toBe('1')

    vi.spyOn(window, 'confirm').mockReturnValueOnce(true) // OK
    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    expect(stat('Score')).toBe('0')
  })
})
