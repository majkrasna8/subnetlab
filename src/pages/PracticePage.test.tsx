// @vitest-environment jsdom
// Component tests: render the page and use it the way a student would.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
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
