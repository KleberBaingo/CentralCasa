import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A tela de Ajuda lê docs/GUIA.md em tempo de execução: garante que o arquivo vai junto na Vercel.
  outputFileTracingIncludes: {
    "/ajuda": ["./docs/GUIA.md"],
  },
};

export default nextConfig;
