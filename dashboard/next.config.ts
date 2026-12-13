import type { NextConfig } from 'next';

// A private owners' dashboard: every page is built fresh for the signed-in owner, nothing is cached or pre-built.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Cache-Control', value: 'private, no-store' },
      ],
    }];
  },
};

export default nextConfig;
