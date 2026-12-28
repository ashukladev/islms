import type { NextConfig } from "next";

const apiUrl = (process.env.API_PROXY_URL ?? "http://127.0.0.1:3001").replace(
  /\/$/,
  "",
);

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@incepto/ui", "@incepto/contracts"],
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  async rewrites() {
    return [
      {
        source: "/api/app/:path*",
        destination: `${apiUrl}/:path*`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${apiUrl}/api/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
