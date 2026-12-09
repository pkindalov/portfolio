import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...pluginVue.configs["flat/essential"],
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
      curly: ["error", "multi-line"],
      "nonblock-statement-body-position": ["error", "beside"],
      "no-else-return": ["error", { allowElseIf: false }],
      "no-lonely-if": "error",
      "no-var": "error",
      "no-extra-boolean-cast": "error",
      "no-implicit-coercion": ["error", { boolean: true, number: false, string: false }],
    },
  },
  {
    files: ["src/__tests__/**"],
    languageOptions: { globals: { ...globals.vitest } },
  },
];
