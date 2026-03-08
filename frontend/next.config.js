/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      // Force IPv4; avoids localhost->::1 issues on some setups
      { source: '/api/:path*', destination: 'http://127.0.0.1:8000/:path*' },
    ];
  },
};

module.exports = nextConfig;
