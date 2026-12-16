import rules from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const config = [
  ...rules,
  ...ts,
  {
    ignores: [
      ".next/**",
      "public/**",
      "extension/**",
      "next-env.d.ts",
      "playwright-report/**",
    ],
  },
  {
    rules: {
      "@next/next/no-img-element": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
    },
  },
];
export default config;
