import solid from "vite-plugin-solid"
import { defineConfig } from "vitest/config"

// Tests run in Node unless a file asks for jsdom with a `@vitest-environment jsdom` comment.
export default defineConfig({
  plugins: [solid()],
  test: { include: ["tests/**/*.test.{ts,tsx,mjs}"], environment: "node", css: true },
})
