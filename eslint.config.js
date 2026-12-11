// Lint rules (developer tool only; run: npx eslint js apps-script). The app files are plain browser scripts.
// Thresholds follow the "agent-strict" idea for AI-written code (small functions, low branching), using only
// ESLint's own rules and SonarSource's sonarjs plugin, which are mature. Newer "AI lint" plugins were looked at
// (Dec 2026) but left out: young, self-described as early, still fixing false alarms.
const globals = require("globals");
const sonarjs = require("eslint-plugin-sonarjs");
module.exports = [
  { ignores: ["vendor/**", "node_modules/**", "tests/look/**", ".claude/**", "data/**"] },
  {
    files: ["js/**/*.js", "sw.js"],
    languageOptions: { ecmaVersion: 2020, sourceType: "script", globals: { ...globals.browser, ...globals.node } },
    plugins: { sonarjs },
    rules: {
      "no-undef": "off", // files share globals through script tags (U, Data, App...); the type checker covers this
      "no-unused-vars": ["error", { vars: "local", args: "none", caughtErrors: "none" }],
      "eqeqeq": ["error", "smart"],
      "no-implicit-coercion": "off",
      "no-shadow": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-prototype-builtins": "error",
      "complexity": ["warn", 10],
      "max-depth": ["warn", 3],
      "max-params": ["warn", 4],
      "max-lines-per-function": ["warn", { max: 40, skipBlankLines: true, skipComments: true }],
      "sonarjs/cognitive-complexity": ["warn", 15],
      "sonarjs/no-identical-functions": "error",
      "sonarjs/no-collapsible-if": "error",
      "sonarjs/no-redundant-boolean": "error",
      "sonarjs/no-all-duplicated-branches": "error",
      "sonarjs/no-identical-conditions": "error",
      "sonarjs/no-inverted-boolean-check": "error",
    },
  },
];
