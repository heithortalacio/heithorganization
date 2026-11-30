import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    // Fixed time zone so date boundaries in tests are deterministic.
    env: { TZ: "America/Sao_Paulo" },
  },
});
