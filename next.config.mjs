/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone is for Docker; Vercel uses its own Next.js output.
  ...(process.env.DOCKER ? { output: "standalone" } : {}),
  experimental: {
    serverComponentsExternalPackages: ["ioredis"],
  },
};

export default nextConfig;
