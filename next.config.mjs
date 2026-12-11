/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: [
      '@prisma/client',
      'bcryptjs',
      'jspdf',
      'jspdf-autotable',
    ],
  },
};

export default nextConfig;
