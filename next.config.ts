import withBundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';

const baseConfig: NextConfig = {
  devIndicators: {
    position: 'bottom-right',
  },
  poweredByHeader: false,
  reactStrictMode: true,
  reactCompiler: process.env.NODE_ENV === 'production',
  logging: {
    browserToTerminal: process.env.BROWSER_TO_TERMINAL_DISABLED !== 'true',
  },
};

const nextConfig = process.env.ANALYZE === 'true' ? withBundleAnalyzer()(baseConfig) : baseConfig;

export default nextConfig;
