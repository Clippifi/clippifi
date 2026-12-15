import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The shape rule (DESIGN.md → Shape): screens use HeroUI's radius scale (base 8px: xl 12, 2xl 16,
// 3xl 24, plus our names card / inner / thumb), never one-off values or steps past 3xl.
const OFF_RULE_RADIUS = /(?:^|[\s:])rounded(?:-[trblse]{1,2})?-(?:4xl|\[)/;
const shapePlugin = {
  rules: {
    "radius-tokens": {
      meta: { type: "problem", schema: [] },
      create(context) {
        const check = (node, text) => {
          if (OFF_RULE_RADIUS.test(text)) {
            context.report({ node, message: "Use HeroUI's radius scale (rounded-card / inner / thumb / media, xl, 2xl, 3xl), not one-off values (DESIGN.md → Shape)." });
          }
        };
        return {
          Literal: (node) => typeof node.value === "string" && check(node, node.value),
          TemplateElement: (node) => check(node, node.value.raw),
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**/*.tsx", "src/components/app/**/*.tsx", "src/components/landing/**/*.tsx"],
    plugins: { clippifi: shapePlugin },
    rules: { "clippifi/radius-tokens": "error" },
  },
  // Class merging must know our type and radius tokens, or `text-caption` is taken for a colour
  // and a component's own `text-sm` wins (and its colour is dropped). Components the shadcn CLI
  // adds import `cn` from the package directly: point them at @/lib/utils.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/utils.ts", "src/lib/utils.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "cn", message: 'Import { cn } from "@/lib/utils" (it knows our type and radius tokens).' }] },
      ],
    },
  },
  // GoodUI charts (copied in from its shadcn registry, src/components/goodui): library-style effects
  // and refs the React Compiler rules flag. Everything else in them is still linted.
  {
    files: ["src/components/goodui/**/*.tsx", "src/lib/goodui-*.{ts,tsx}"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored Animate UI internals (installed via the shadcn registry, not our code).
    // Our styled wrappers in src/components/animate-ui/components/ are still linted.
    "src/components/animate-ui/primitives/**",
    "src/hooks/use-auto-height.tsx",
    "src/hooks/use-controlled-state.tsx",
  ]),
]);

export default eslintConfig;
