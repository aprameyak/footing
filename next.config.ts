import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'" },
      ],
    }];
  },
  output: process.env.NEXT_PUBLIC_DATABASE === "d1" ? "standalone" : undefined,
  devIndicators: false,
};

export default nextConfig;
