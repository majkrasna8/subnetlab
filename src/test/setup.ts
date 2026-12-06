// Runs once before each test file (see `setupFiles` in vite.config.ts).
//
// jest-dom adds readable assertions for the DOM, for example:
//   expect(screen.getByText('SubnetLab')).toBeInTheDocument()
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Remove whatever a test rendered so the next test starts with an empty page,
// and forget saved progress so one test's score doesn't leak into the next.
afterEach(() => {
  cleanup()
  // Only in jsdom tests: plain Node has no window (and warns when localStorage is touched).
  if (typeof window !== 'undefined') window.localStorage.clear()
})
