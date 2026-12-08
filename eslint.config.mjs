import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Mono section labels are catalog chrome; product pages and UI primitives never
// render them. Product-facing code may not use `font-mono` / `uppercase`
// classes or import the catalog-only label components. Catalog and docs code
// (`src/app/(catalog)`, `src/app/components`, `src/app/showroom`,
// `src/components/{catalog,showroom,docs}`) is outside this glob on purpose.
const monoLabelMessage =
  "Mono/uppercase section labels are catalog chrome. Product pages and UI primitives use sans text from components/ui/typography (see README: Design language).";
const productFacingFiles = [
  "src/app/*.{ts,tsx}",
  "src/app/overview/**/*.{ts,tsx}",
  "src/app/examples/**/*.{ts,tsx}",
  "src/components/ui/**/*.{ts,tsx}",
  "src/components/layout/**/*.{ts,tsx}",
  "src/components/marketing/**/*.{ts,tsx}",
  "src/components/examples/**/*.{ts,tsx}",
  "src/components/providers/**/*.{ts,tsx}",
  "src/components/living-background/**/*.{ts,tsx}",
  "src/features/**/*.{ts,tsx}",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: productFacingFiles,
    // A terminal renders log output, which is legitimately monospace.
    ignores: ["src/components/ui/live-training-terminal.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/components/catalog/*", "**/components/catalog/*"], message: monoLabelMessage },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: "Literal[value=/(^|\\s)(font-mono|uppercase)(\\s|$)/]", message: monoLabelMessage },
        { selector: "TemplateElement[value.raw=/(^|\\s)(font-mono|uppercase)(\\s|$)/]", message: monoLabelMessage },
        { selector: "Property[key.name='textTransform'][value.value='uppercase']", message: monoLabelMessage },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
