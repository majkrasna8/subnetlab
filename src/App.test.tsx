// @vitest-environment jsdom
// Tests for the app shell: navigation between pages, the 404 page,
// and the language switch.
import { describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from './App'

/**
 * Renders the app as if the browser had opened `url`.
 * MemoryRouter is a router without a real address bar, so every test can
 * start at its own URL and tests don't affect each other's history.
 */
function renderApp(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  )
}

/** The text of the current practice question. */
function currentQuestion() {
  return screen.getByRole('textbox', { name: 'Your answer' }).closest('section')!.querySelector('p')!.textContent
}

describe('navigation', () => {
  it('opens Practice for "/" and marks its link as the current page', () => {
    renderApp('/')
    expect(screen.getByRole('heading', { name: 'SubnetLab' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Practice' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeVisible()
    expect(document.title).toBe('Practice · SubnetLab')
  })

  it('opens the Calculator directly from its URL', () => {
    renderApp('/calculator')
    expect(screen.getByRole('link', { name: 'Calculator' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByLabelText('IPv4 or IPv6 address with prefix')).toBeVisible()
    expect(document.title).toBe('Calculator · SubnetLab')
  })

  it('switches pages with the links', async () => {
    const user = userEvent.setup()
    renderApp('/practice')
    await user.click(screen.getByRole('link', { name: 'Calculator' }))

    expect(screen.getByRole('link', { name: 'Calculator' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Practice' })).not.toHaveAttribute('aria-current')
    expect(screen.getByLabelText('IPv4 or IPv6 address with prefix')).toBeVisible()
    // { hidden: true } also finds elements that are hidden; without it getByRole skips them.
    expect(screen.getByRole('textbox', { name: 'Your answer', hidden: true })).not.toBeVisible()
  })

  it('keeps the current practice task when switching pages and back', async () => {
    const user = userEvent.setup()
    renderApp('/practice')
    const question = currentQuestion()
    await user.click(screen.getByRole('link', { name: 'Calculator' }))
    await user.click(screen.getByRole('link', { name: 'Practice' }))
    expect(currentQuestion()).toBe(question)
  })

  it('shows a "not found" page for an unknown URL, with a way back', async () => {
    const user = userEvent.setup()
    renderApp('/practise') // a typo
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(document.title).toBe('Page not found · SubnetLab')
    // Neither page is visible.
    expect(screen.getByRole('textbox', { name: 'Your answer', hidden: true })).not.toBeVisible()

    await user.click(screen.getByRole('link', { name: 'Go to Practice' }))
    expect(screen.queryByRole('heading', { name: 'Page not found' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeVisible()
  })

  it('goes home when the title is clicked', async () => {
    const user = userEvent.setup()
    renderApp('/calculator')
    await user.click(screen.getByRole('link', { name: 'SubnetLab' }))
    expect(screen.getByRole('link', { name: 'Practice' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('language switch', () => {
  it('starts in English (the test browser reports en-US) and switches to Slovenian', async () => {
    const user = userEvent.setup()
    renderApp()
    expect(screen.getByRole('link', { name: 'Practice' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Slovenščina' }))
    expect(screen.getByRole('link', { name: 'Vaje' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kalkulator' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Slovenščina' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('sl')
    expect(document.title).toBe('Vaje · SubnetLab')
  })

  it('remembers the choice after a reload', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Slovenščina' }))
    cleanup() // "close the tab"

    renderApp() // "open it again"
    expect(screen.getByRole('link', { name: 'Vaje' })).toBeInTheDocument()
  })

  it('translates the open solution and the calculator straight away', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), '0.0.0.0{Enter}')
    expect(screen.getByText('Step by step')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Slovenščina' }))
    expect(screen.getByText('Po korakih')).toBeInTheDocument()
    expect(screen.getByText('Ni čisto prav.')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Kalkulator' }))
    expect(screen.getByText('Naslov omrežja')).toBeVisible()
    expect(screen.getByText('26 omrežnih bitov + 6 gostiteljskih bitov')).toBeVisible()
  })
})
