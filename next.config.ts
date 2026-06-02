// /** @type {import('next').NextConfig} */
// const path = require("path");

// const nextConfig = {
//   reactStrictMode: true,
//   output: "standalone",
//   outputFileTracingRoot: path.join(__dirname),

//   images: {
//     unoptimized: true,
//     remotePatterns: [
//       // ── Public image host ──
//       { protocol: "https", hostname: "nerrkhin.com", pathname: "/**" },

//       // ── S3 / CDN hosts kept for older absolute URLs ──
//       { protocol: "https", hostname: "cdn.nerrkhin.com", pathname: "/**" },

//       // ── Common S3-compatible providers (covers ArvanCloud, AWS S3, etc.) ──
//       // If your bucket is on a different host, just add it here.
//       { protocol: "https", hostname: "nerrkhin-qzrpk.hs3.ir", pathname: "/**" },
//       { protocol: "https", hostname: "*.nerrkhin-qzrpk.hs3.ir", pathname: "/**" },
//       { protocol: "http", hostname: "localhost", port: "8080", pathname: "/uploads/**" },

//       // ── Other third-party allowed hosts ──
//       { protocol: "https", hostname: "logo.samandehi.ir", pathname: "/**" },
//     ],
//   },
// };

// module.exports = nextConfig;


/** @type {import('next').NextConfig} */
const path = require("path");

const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname),

  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "nerkhin.ir",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "nerrkhin.ir",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "nerkhin.com",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.nerkhin.ir",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.nerrkhin.ir",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.nerkhin.com",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.nerrkhin.com",
          },
        ],
        destination: "https://nerrkhin.com/:path*",
        permanent: true,
      },
    ];
  },

  images: {
    unoptimized: true,
    remotePatterns: [
      // ── Public image host ──
      { protocol: "https", hostname: "nerrkhin.com", pathname: "/**" },

      // ── S3 / CDN hosts kept for older absolute URLs ──
      { protocol: "https", hostname: "cdn.nerrkhin.com", pathname: "/**" },

      // ── Common S3-compatible providers (covers ArvanCloud, AWS S3, etc.) ──
      { protocol: "https", hostname: "nerrkhin-qzrpk.hs3.ir", pathname: "/**" },
      { protocol: "https", hostname: "*.nerrkhin-qzrpk.hs3.ir", pathname: "/**" },
      { protocol: "http", hostname: "localhost", port: "8080", pathname: "/uploads/**" },

      // ── Other third-party allowed hosts ──
      { protocol: "https", hostname: "logo.samandehi.ir", pathname: "/**" },
    ],
  },
};

module.exports = nextConfig;