// Configuração do ESLint (flat config, ESLint 9) para o código em TypeScript.
// typescript-eslint cuida da análise de .ts/.tsx; os plugins de React Hooks e
// React Refresh garantem boas práticas em hooks e no HMR do Vite.
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // Não lintar a pasta de build.
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      // Habilita globals do browser (window, document, etc.) + constantes do Vite sem warnings.
      globals: {
        ...globals.browser,
        __APP_VERSION__: "readonly",
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Permite exports adicionais junto de componentes (utilitários, constantes).
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      // Variáveis não usadas: aviso (o tsc já é estrito); prefixo "_" silencia.
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["public/sw.js"],
    languageOptions: {
      globals: globals.serviceworker,
    },
  },
  {
    files: ["vite.config.ts", "postcss.config.js", "tailwind.config.js"],
    languageOptions: {
      globals: globals.node,
    },
  },
);
