/** @type {import('next').NextConfig} */
const nextConfig = {
  // ─── Security ───────────────────────────────────────────────────────────────
  poweredByHeader: false, // Remove X-Powered-By: Next.js header

  serverExternalPackages: ["@prisma/client"],

  experimental: {
    proxyClientMaxBodySize: "10gb",
  },

  // ─── Security Headers (fallback for static files not handled by middleware) ─
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'X-XSS-Protection', value: '0' },
        ],
      },
    ];
  },

  // ─── API Rewrites ───────────────────────────────────────────────────────────
  async rewrites() {
    const backendUrl = process.env.INTERNAL_BACKEND_URL || 'http://127.0.0.1:5000';
    return [
      {
        source: '/uploads/:path*',
        destination: `${backendUrl}/uploads/:path*`
      },
      {
        source: '/api/auth/:path*',
        destination: `${backendUrl}/api/auth/:path*`
      },
      {
        source: '/api/admin/:path*',
        destination: `${backendUrl}/api/admin/:path*`
      },
      {
        source: '/api/track',
        destination: `${backendUrl}/api/track`
      },
      {
        source: '/api/track/:path*',
        destination: `${backendUrl}/api/track/:path*`
      },
      {
        source: '/api/saved/:path*',
        destination: `${backendUrl}/api/saved/:path*`
      },
      {
        source: '/api/history/:path*',
        destination: `${backendUrl}/api/history/:path*`
      },
      {
        source: '/api/videos/:path*',
        destination: `${backendUrl}/api/videos/:path*`
      },
      {
        source: '/api/videos',
        destination: `${backendUrl}/api/videos`
      },
      {
        source: '/api/notifications/:path*',
        destination: `${backendUrl}/api/notifications/:path*`
      }
    ];
  }
};

export default nextConfig;
