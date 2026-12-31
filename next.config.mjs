// ==========================================
// STUDYMATE NEXT.JS CONFIGURATION
// Batch 21 - Phase 1
// ==========================================

const backend = process.env.BACKEND_URL
  ?.trim()
  .replace(/\/+$/, "");

/** @type {import('next').NextConfig} */

const nextConfig = {
  devIndicators: false,

  poweredByHeader: false,

  async rewrites() {
    // Local development

    if (!backend) {
      return [];
    }

    // Production API proxy

    return [
      {
        source: "/api/:path*",
        destination: `${backend}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;