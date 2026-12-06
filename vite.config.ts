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
    // Most tests are pure logic and run in plain Node, which starts fast.
    // Component tests need a fake browser and ask for it with a comment on
    // their first line: // @vitest-environment jsdom
    // (jsdom is a browser written in JavaScript: React can render into it.)
    environment: 'node',
    // Runs before every test file (adds matchers like toBeInTheDocument).
    setupFiles: ['./src/test/setup.ts'],
  },
})
