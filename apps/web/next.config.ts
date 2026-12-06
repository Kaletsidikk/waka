import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@eotc/shared-types', '@eotc/validation'],
  async rewrites() {
    const target =
      process.env.API_PROXY_TARGET ||
      (process.env.NODE_ENV === 'production'
        ? 'https://waka-api-d579.onrender.com'
        : 'http://localhost:3001');

    return [
      {
        source: '/api/:path*',
        destination: `${target}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
