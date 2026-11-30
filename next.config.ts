import type { NextConfig } from "next";
import { productSecurityHeaders } from "./src/server/http/security-headers";

const nextConfig: NextConfig = {
  devIndicators: false,
  async headers() { return productSecurityHeaders(); },
  /* config options here */
  cacheComponents: false,
  partialPrefetching: false,
};

export default nextConfig;
