import js from "@eslint/js";
import eslintPluginPrettier from "eslint-plugin-prettier/recommended";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

const serverOnlyImport = {
  name: "server-only",
  message:
    "TanStack Start does not use the Next.js `server-only` package. Rename the module to `*.server.ts` or mark it with `@tanstack/react-start/server-only`.",
};

// Frontière front / back (voir docs/ARCHITECTURE.md).
const frontImportsBack = {
  group: ["@/server/*", "**/server/*"],
  message:
    "Le front n'importe jamais le BFF. Passer par une route src/routes/api.* et l'appeler via @/lib/api-client.",
};
const backImportsFront = {
  group: [
    "@/domains/*",
    "@/components/*",
    "@/lo/*",
    "@/hooks/*",
    "@/lib/*",
    "@/mocks/*",
    "@/data/*",
    "@/routes/*",
    "react",
    "react-dom",
  ],
  message:
    "src/server/ (BFF) n'importe rien du front. Seuls les types du contrat BFF ↔ front (@/types/*) sont partagés.",
};

export default tseslint.config(
  { ignores: ["dist", ".output", ".vinxi", ".kilo", "src/server/shared/erp-types/ecommerce.ts"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        { paths: [serverOnlyImport], patterns: [frontImportsBack] },
      ],
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  {
    // Les routes API sont les seuls adaptateurs HTTP autorisés à appeler le BFF.
    files: ["src/routes/api.*.ts", "src/server/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: [serverOnlyImport] }],
    },
  },
  {
    files: ["src/server/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [serverOnlyImport], patterns: [backImportsFront] },
      ],
    },
  },
  eslintPluginPrettier,
);
