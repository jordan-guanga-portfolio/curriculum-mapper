import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Throwaway Schoology API spike scripts, kept for the record of what the
    // API can and cannot do. Plain CommonJS, never shipped, never imported by
    // the app -- linting them only produced 45 errors that made `npm run lint`
    // useless as a gate.
    "spike/**",
  ]),
]);

export default eslintConfig;
