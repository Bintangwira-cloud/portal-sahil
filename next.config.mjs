/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ["node-edge-tts", "ws"],
    optimizePackageImports: ["lucide-react", "recharts"],
  },
};

export default nextConfig;
