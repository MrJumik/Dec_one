import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/candidates/recommendations",
        destination: "/applications",
        permanent: false,
      },
      {
        source: "/candidates/archived",
        destination: "/applications",
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
