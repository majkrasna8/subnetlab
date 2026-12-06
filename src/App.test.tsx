// @vitest-environment jsdom
// A "smoke test": it only checks that the app renders and the tabs switch.
// It proves the test setup (Vitest + jsdom + Testing Library) works.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

describe('App', () => {
  it('shows the title and starts on the Practice tab', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'SubnetLab' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Practice' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches to the Calculator tab when clicked', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Calculator' }))
    expect(screen.getByRole('button', { name: 'Calculator' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('IPv4 or IPv6 address with prefix')).toBeVisible()
    // { hidden: true } also finds elements that are hidden; without it getByRole skips them.
    expect(screen.getByRole('textbox', { name: 'Your answer', hidden: true })).not.toBeVisible()
  })

  it('keeps the current practice task when switching tabs and back', async () => {
    const user = userEvent.setup()
    render(<App />)
    const question = screen.getByRole('textbox').closest('section')!.querySelector('p')!.textContent
    await user.click(screen.getByRole('button', { name: 'Calculator' }))
    await user.click(screen.getByRole('button', { name: 'Practice' }))
    expect(screen.getByRole('textbox').closest('section')!.querySelector('p')!.textContent).toBe(question)
  })
})
