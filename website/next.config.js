/** @type {import('next').NextConfig} */
const nextConfig = {
  // NOTE: Do not add `output: 'export'` here.
  // Vercel's Next.js framework preset requires `.next/routes-manifest.json`,
  // which a static export never generates (it writes `out/` instead) and the
  // build then fails with "routes-manifest.json couldn't be found".
  // All pages in this site are static anyway, so Vercel prerenders them
  // natively without needing export mode.
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
}

module.exports = nextConfig
