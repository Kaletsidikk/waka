import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@eotc/shared-types', '@eotc/validation'],
};

export default nextConfig;
