/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Disables type checking on Vercel builds for instant deployment
    ignoreBuildErrors: true,
  },
  eslint: {
    // Disables ESLint during production builds
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;