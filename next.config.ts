import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Los PDF de los reportes se suben desde el panel (Publicar) con una acción del servidor.
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default nextConfig;

initOpenNextCloudflareForDev();
