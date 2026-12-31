import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"], // The same files as nextVitals
    rules: {
      // New in eslint-config-next 16; existing effects still rely on this pattern
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([
    ".next/**",
    ".next-test/**",
    "tests/results/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);
