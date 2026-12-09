/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Bundle only the Mantine components a page uses instead of the whole
    // library (as Mantine recommends for the App Router): smaller pages that
    // compile faster in dev and load faster in production.
    optimizePackageImports: ["@mantine/core", "@mantine/hooks", "@mantine/dates"],
  },
};

export default nextConfig;
