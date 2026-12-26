import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/blog/*": ["./content/blog/*.md"],
  },
  turbopack: {
    root: path.resolve("."),
  },
  async redirects() {
    return [{ source: '/:path*', has: [{ type: 'host', value: 'www\\.webuntukusaha\\.com' }],
      destination: 'https://webuntukusaha.com/:path*', permanent: true },
      { source: "/tur", destination: "/properti-3d/katalog", permanent: true },
      // Keep already shared tour links and printed QR codes usable.
      { source: "/tur/rumah-aksara/72-120", destination: "/tur/rumah/72-120", permanent: true },
      { source: "/tur/rumah-nara/dua-lantai", destination: "/tur/rumah/72", permanent: true },
      { source: "/tur/rumah-sela/36-72", destination: "/tur/rumah/36-72", permanent: true },
      { source: "/tur/rumah-sela/30-60", destination: "/tur/rumah/30-60", permanent: true },
    ];
  },
  devIndicators: {
    position: "bottom-right",
  },
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;

