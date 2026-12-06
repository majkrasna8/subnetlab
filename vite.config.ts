// Vite configuration: Vite is the tool that serves the app while you develop
// (`npm run dev`) and bundles it for production (`npm run build`).
//
// We import defineConfig from 'vitest/config' instead of 'vite' so that the
// `test` section below is type-checked too. Vitest reuses this same config,
// which means tests understand exactly the same imports as the app.
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(), // JSX + fast refresh (the page updates without reloading)
    tailwindcss(), // generates only the Tailwind classes we actually use
  ],
  test: {
    // 'jsdom' is a fake browser written in JavaScript, so React components
    // can be rendered inside tests without opening a real browser.
    environment: 'jsdom',
    // Runs before every test file (adds matchers like toBeInTheDocument).
    setupFiles: ['./src/test/setup.ts'],
  },
})
