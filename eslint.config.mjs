/**
 * FUTUREFUNDED — SIGNATURE V2
 * Commercial Engineering Standards
 *
 * Framework integrity
 * TypeScript reliability
 * React quality and accessibility
 * Maintainable application architecture
 * Protected engineering and testing workflows
 */

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  // =========================================================
  // 01. FRAMEWORK & TYPESCRIPT BASELINE
  // =========================================================

  ...nextVitals,
  ...nextTs,

  // =========================================================
  // 02. APPLICATION ENGINEERING STANDARDS
  // =========================================================

  {
    name: "futurefunded/application-quality",

    files: [
      "**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}",
    ],

    linterOptions: {
      reportUnusedDisableDirectives: "warn",
    },

    rules: {
      "no-debugger": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-unsafe-finally": "error",
      "no-sparse-arrays": "error",
      "no-constant-condition": "error",

      "no-duplicate-imports": [
        "warn",
        {
          allowSeparateTypeImports: true,
        },
      ],

      "prefer-const": "error",
      "no-var": "error",

      "eqeqeq": [
        "warn",
        "always",
        {
          null: "ignore",
        },
      ],

      "no-console": [
        "warn",
        {
          allow: ["warn", "error", "info"],
        },
      ],
    },
  },

  // =========================================================
  // 03. ENGINEERING & CLI TOOLS
  // =========================================================

  {
    name: "futurefunded/commonjs-tools",

    files: [
      "scripts/**/*.cjs",
      "tests/**/*.cjs",
    ],

    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },

  {
    name: "futurefunded/operator-diagnostics",

    files: [
      "scripts/**/*.{js,mjs,cjs,ts,mts}",
      "tests/**/*.{js,mjs,cjs,ts,tsx,mts}",
      "release/**/*.{js,mjs,cjs,ts,mts}",
    ],

    rules: {
      "no-console": "off",
    },
  },

  // =========================================================
  // 04. GENERATED ARTIFACT EXCLUSIONS
  // =========================================================

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",

    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".vercel/**",
  ]),
]);

export default eslintConfig;
