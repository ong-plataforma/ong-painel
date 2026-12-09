import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...next,
  ...typescript,
  {
    ignores: [".next/**", "coverage/**", "playwright-report/**", "test-results/**", "design/**"],
  },
  {
    // As fotos vêm da API já redimensionadas; o otimizador do Next não é usado.
    rules: { "@next/next/no-img-element": "off" },
  },
];

export default config;
