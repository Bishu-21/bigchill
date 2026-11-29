import next from "eslint-config-next/core-web-vitals";
const config = [
  ...next,
  {
    files: ["app/**/*.ts", "app/**/*.tsx", "src/**/*.ts", "src/**/*.tsx"],
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "max-lines": [
        "error",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
    },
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
