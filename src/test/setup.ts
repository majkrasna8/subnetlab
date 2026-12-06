// Runs once before each test file (see `setupFiles` in vite.config.ts).
//
// jest-dom adds readable assertions for the DOM, for example:
//   expect(screen.getByText('SubnetLab')).toBeInTheDocument()
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Remove whatever a test rendered so the next test starts with an empty page.
afterEach(() => {
  cleanup()
})
