import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const PRICE_LEAK_MESSAGE =
  "Jangan impor data mentah/harga dari modul server. Gunakan DTO publik dari Server Component.";

const serverOnlyPaths = [
  {
    name: "@/lib/mock-data",
    message: PRICE_LEAK_MESSAGE,
  },
  {
    name: "@/lib/server-catalog",
    message: PRICE_LEAK_MESSAGE,
  },
  {
    name: "@/lib/server-pricing",
    message: PRICE_LEAK_MESSAGE,
  },
];

const serverOnlyPatterns = [
  {
    group: ["@/lib/data", "@/lib/data/**", "@/lib/dal/**", "@/lib/payments/**"],
    message: "Lapisan data dan DAL hanya untuk server.",
  },
  {
    group: ["**/mock-data", "**/server-catalog", "**/server-pricing"],
    message: PRICE_LEAK_MESSAGE,
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [serverOnlyPaths[0]],
          patterns: [
            { group: ["**/mock-data"], message: PRICE_LEAK_MESSAGE },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/**/*Client.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: serverOnlyPaths,
          patterns: serverOnlyPatterns,
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/store/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: serverOnlyPaths,
          patterns: serverOnlyPatterns,
        },
      ],
    },
  },
  {
    files: ["src/app/admin/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    // Worktree agen lain.
    ".claude/**",
    "next-env.d.ts",
    // Profil Chrome dan hasil scraper (lokal, tidak di-commit).
    "tools/**/.profile/**",
    "tools/**/out/**",
  ]),
]);

export default eslintConfig;
