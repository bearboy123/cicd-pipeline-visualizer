import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // Linting runs through `npm run lint` (flat ESLint config), not during `next build`.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
