import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths: the same build works in any subdirectory (a fork's GitHub
  // Pages, a custom domain or, later on, an extension) without configuring
  // the repository name.
  base: './',
  // The preset compiles JSX for Preact and aliases react → preact/compat, so
  // libraries built for React (like dnd-kit) work unchanged.
  plugins: [preact(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
