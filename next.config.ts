import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Anthropic SDK stays on the server; never bundle it for the browser.
  serverExternalPackages: ["@anthropic-ai/sdk"],
};

export default nextConfig;
