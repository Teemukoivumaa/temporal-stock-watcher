/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prevent double rendering in dev mode if getting double workflows
  reactStrictMode: false,
  output: "standalone",
};

module.exports = nextConfig;
