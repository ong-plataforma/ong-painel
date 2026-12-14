import type { NextConfig } from "next";
import { buildCsp } from "./lib/csp";

// Sem `script-src`: o Next injeta scripts embutidos e exigiria nonce por requisição.
const csp = buildCsp(
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  process.env.NEXT_PUBLIC_PHOTOS_ORIGIN,
);

// Na Vercel o navegador só fala com o painel: sem o proxy o cookie de sessão não vale (ADR-0012).
const apiOrigin = process.env.API_ORIGIN;

const nextConfig: NextConfig = {
  // As instruções do repo são escritas à mão: o next dev não acrescenta as dele.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  async rewrites() {
    if (!apiOrigin) return [];
    return [
      { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
      { source: "/sanctum/:path*", destination: `${apiOrigin}/sanctum/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
