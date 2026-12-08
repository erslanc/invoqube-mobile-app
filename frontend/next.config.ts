import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  experimental: {
    serverActions: {
      bodySizeLimit: '5mb',
    }
  },
 output: "standalone",
 images: {
    unoptimized: true,
 },
};

export default nextConfig;
