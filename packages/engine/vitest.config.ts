import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // The exhaustive suites run tens of thousands of cases.
    testTimeout: 60_000,
  },
});
