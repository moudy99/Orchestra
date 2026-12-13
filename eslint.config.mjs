import js from "@eslint/js";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "third_party/**",
      ".specify/**",
      ".agents/**",
      ".claude/**",
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  {
    plugins: { sonarjs },
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        URL: "readonly",
        Response: "readonly",
        fetch: "readonly",
        setTimeout: "readonly",
        structuredClone: "readonly",
        Buffer: "readonly",
        TextDecoder: "readonly",
      },
    },
    rules: {
      "no-nested-ternary": "error",
      "no-else-return": ["error", { allowElseIf: false }],
      "no-lonely-if": "error",
      "no-unneeded-ternary": "error",
      "no-useless-return": "error",
      "prefer-const": "error",
      "object-shorthand": "error",
      eqeqeq: "error",
      "max-depth": ["error", 3],
      "max-params": ["error", 5],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
      "sonarjs/cognitive-complexity": ["error", 15],
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { ignoreRestSiblings: true, argsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: [".github/review/policy.mjs"],
    rules: { "no-control-regex": "off" },
  },
  {
    files: [".github/review/run.mjs"],
    rules: { "preserve-caught-error": "off" },
  },
  {
    files: ["tests/**", ".github/review/*.test.mjs"],
    rules: {
      "max-lines-per-function": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
);
