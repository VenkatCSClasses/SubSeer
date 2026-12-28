import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "cloudflare:workers": "./tests/node-cloudflare-workers.ts",
    },
  },
  test: {
    environment: "node",
    include: ["tests/homepage_test.ts"],
    fileParallelism: false,
  },
});