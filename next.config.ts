import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NEXT_PUBLIC_DATABASE === "d1" ? "standalone" : undefined,
  devIndicators: false,
};

export default nextConfig;
