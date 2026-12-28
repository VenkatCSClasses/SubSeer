import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {},
      },
    }),
  ],
  test: {
    include: ["tests/cryptography_test.ts", "tests/example.ts"],
    fileParallelism: false,
  },
});