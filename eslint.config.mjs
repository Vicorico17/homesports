import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  { rules: { "@next/next/no-img-element": "off", "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^roundIndex$" }] } },
  globalIgnores([".open-next/**", ".wrangler/**", ".next/**", "node_modules/**", "projects/preselect-twitch-extension/**", "next-env.d.ts"]),
]);

