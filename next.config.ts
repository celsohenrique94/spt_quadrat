import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Libera o acesso ao `next dev` pelo celular na rede local (IP deste computador).
  allowedDevOrigins: ["192.168.100.5"],
  experimental: {
    agentFeedback: true,
    // O padrão é 1 MB. As imagens do admin vão até 5 MB; o 1 MB a mais é a folga do envio.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  // Civil 3D e ClickUp eram páginas fixas do Manual de Desenho; agora cada software tem a sua em /softwares.
  // Não é permanente (307), para o navegador não guardar o desvio caso esses endereços voltem a ter página.
  async redirects() {
    return [
      { source: "/manual-desenho", destination: "/softwares/civil-3d", permanent: false },
      { source: "/manual-desenho/clickup", destination: "/softwares/clickup", permanent: false },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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
