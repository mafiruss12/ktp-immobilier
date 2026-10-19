import type {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true }, NextConfig } from "next";

const nextConfig: import("next").NextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "unpkg.com" },
      { protocol: "https", hostname: "*.tile.openstreetmap.org" },
    ],
  },
};

export default nextConfig;
