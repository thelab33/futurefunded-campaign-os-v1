/**
 * FUTUREFUNDED — SIGNATURE V2
 * Framework Configuration
 *
 * Premium white-label fundraising platform.
 *
 * Configuration priorities:
 * - Secure framework defaults
 * - Predictable production builds
 * - Multi-tenant data isolation
 * - Stable application behavior
 * - Local and hosted deployment compatibility
 */

import type { NextConfig } from "next";

import {
  productSecurityHeaders,
} from "./src/server/http/security-headers";

const nextConfig: NextConfig = {
  // =========================================================
  // 01. FRAMEWORK SECURITY
  // =========================================================

  poweredByHeader: false,

  productionBrowserSourceMaps: false,

  // Preserve the centralized application security policy.
  async headers() {
    return productSecurityHeaders();
  },

  // =========================================================
  // 02. REACT & DEVELOPMENT
  // =========================================================

  reactStrictMode: true,

  devIndicators: false,

  // =========================================================
  // 03. PERFORMANCE
  // =========================================================

  compress: true,

  generateEtags: true,

  // =========================================================
  // 04. RENDERING & CACHE POLICY
  // =========================================================

  // Preserve the accepted rendering architecture.
  // Tenant-specific caching requires separate qualification.

  cacheComponents: false,

  partialPrefetching: false,

  // =========================================================
  // 05. TYPESCRIPT & BUILD INTEGRITY
  // =========================================================

  typescript: {
    ignoreBuildErrors: false,
  },

  // =========================================================
  // 06. DEPLOYMENT CONTRACT
  // =========================================================

  // Retain the standard Next.js server output.
  // Do not enable static export.
  //
  // Authentication, organizer operations, donations,
  // Webhooks and tenant resolution require server execution.
  //
  // Environment authorization remains controlled by
  // the application runtime and release controller.
};

export default nextConfig;
