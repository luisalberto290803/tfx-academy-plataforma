import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Los PDF de los reportes y el material de estudio se suben desde el panel con acciones del servidor.
  // El Worker acepta hasta 100 MB por petición; cada acción revisa su propio límite.
  experimental: { serverActions: { bodySizeLimit: "95mb" } },
};

export default nextConfig;

initOpenNextCloudflareForDev();
