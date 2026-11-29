import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "tests/**",
    "vitest.config.ts",
    "playwright.config.ts",
    "vitest.setup.ts",
    "demo/**",
  ]),
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": "warn",
      "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }],
      "complexity": ["error", 10],
      "max-lines": ["error", { max: 250, skipBlankLines: true, skipComments: true }],
    },
  },
]);

export default eslintConfig;
