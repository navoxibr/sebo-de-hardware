import type { NextConfig } from "next";

function hostImagem(valor: string): { protocol: "http" | "https"; hostname: string; port: string; pathname: string } | null {
  try {
    const url = new URL(valor.includes("://") ? valor : `https://${valor}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return {
      protocol: url.protocol.slice(0, -1) as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    };
  } catch {
    return null;
  }
}

const imageHosts = [
  process.env.SEBO_API_URL,
  ...(process.env.SEBO_API_IMAGE_HOSTS ?? "").split(",").map((host) => host.trim()).filter(Boolean),
].filter((host): host is string => !!host);
const remotePatterns = [...new Map(
  imageHosts.map(hostImagem).filter((host): host is NonNullable<typeof host> => !!host)
    .map((host) => [`${host.protocol}://${host.hostname}:${host.port}`, host]),
).values()];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: { remotePatterns },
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
