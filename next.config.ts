import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera um servidor enxuto para rodar em contêiner (Google Cloud Run).
  output: "standalone",
  /* config options here */
  // As páginas por loja saíram do site em 27/12/2026: os anúncios ficam todos misturados.
  async redirects() {
    return [
      { source: "/lojas", destination: "/", permanent: true },
      { source: "/loja/:slug", destination: "/", permanent: true },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
