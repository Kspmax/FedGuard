/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    '/api/**/*': ['./data/cardiac/**/*'],
  },
};

export default nextConfig;
