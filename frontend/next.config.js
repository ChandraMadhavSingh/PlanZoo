/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'assets.mixkit.co',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/events',
        destination: '/explore',
        permanent: true,
      },
      {
        source: '/dashboard',
        destination: '/explore',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
