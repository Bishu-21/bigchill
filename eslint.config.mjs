import next from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";

const typedFiles = [
  "app/**/*.ts",
  "app/**/*.tsx",
  "src/**/*.ts",
  "src/**/*.tsx",
];
const config = [
  ...next,
  ...tseslint.configs.recommendedTypeChecked.map((entry) => ({
    ...entry,
    files: typedFiles,
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    languageOptions: {
      ...entry.languageOptions,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  })),
  {
    files: typedFiles,
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "max-lines": [
        "error",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "tests/**/*.ts"],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    ignores: [
      ".next/**",
      "test-results/**",
      "playwright-report/**",
      "coverage/**",
    ],
  },
];
export default config;
