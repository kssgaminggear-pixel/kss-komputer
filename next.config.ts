import type { NextConfig } from "next";

/** Header dasar untuk semua halaman. CSP sengaja hanya mengatur hal yang tidak memengaruhi skrip dan gambar. */
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PGlite (dev, tes, preview demo) dimuat lewat require Node; deploy produksi tidak membawanya.
  serverExternalPackages: ['@electric-sql/pglite'],
  outputFileTracingIncludes: { '/**': ['./drizzle/**/*'] },
  outputFileTracingExcludes:
    process.env.VERCEL_ENV === 'production' ? { '/**': ['./node_modules/@electric-sql/**/*'] } : {},
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // Tautan invoice memuat token: jangan diindeks, disimpan, atau ikut terkirim sebagai referrer.
      {
        source: '/invoice/:token',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      // Tautan penawaran memuat kode acak: sama seperti invoice.
      {
        source: '/penawaran/:code',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      // Service worker harus selalu diperiksa ulang agar pembaruan cepat sampai.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Wajib sejak Next 16; nilai di luar daftar dibulatkan ke yang terdekat.
    qualities: [60, 75, 85],
    localPatterns: [
      { pathname: '/images/**', search: '' },
      // Unggahan admin mode lokal/demo.
      { pathname: '/api/media/**', search: '' },
    ],
    // Unggahan admin di produksi (Vercel Blob).
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
    // 1 hari, bukan lebih lama: sinkron menimpa foto Toko dengan nama file yang sama.
    minimumCacheTTL: 86400,
  },
  async redirects() {
    return [
      // Alamat lama Vercel diarahkan ke domain resmi; /api dibiarkan agar pemanggil lama tidak putus.
      {
        source: '/:path((?!api/).*)',
        has: [{ type: 'host', value: 'kss-komputer-seven.vercel.app' }],
        destination: 'https://www.kssgo.com/:path',
        permanent: true,
      },
      // Slug lama tidak sama dengan slug Tokopedia, jadi diarahkan ke pencarian Toko.
      { source: '/komponen', destination: '/toko', permanent: true },
      { source: '/aksesoris', destination: '/toko', permanent: true },
      { source: '/komponen/:slug', destination: '/toko?q=:slug', permanent: true },
      { source: '/produk/:slug', destination: '/toko?q=:slug', permanent: true },
      { source: '/katalog', destination: '/toko', permanent: true },
      { source: '/simulasi', destination: '/paket-rakitan', permanent: true },
      // Halaman surat penawaran contoh sudah dihapus; /penawaran/[kode] kini penawaran sungguhan.
      { source: '/penawaran', destination: '/konsultasi', permanent: false },
      // Alat harga dan penawaran lokal (hanya tersimpan di browser) sudah dihapus dari admin.
      { source: '/admin/pricing', destination: '/admin', permanent: false },
      { source: '/admin/quotes', destination: '/admin/penawaran', permanent: false },
      // Paket contoh dan paket tanpa foto yang sudah diganti.
      {
        source:
          '/paket-rakitan/:lama(kss-office-cashier-hemat|kss-esports-champion-1080p|kss-apex-am5-gaming-1080p-ultra|kss-studio-pro-1440p-creator|kss-titan-ai-workstation-3d|kss-valhalla-ultimate-4k-sultan|kss-paket-gold|kss-paket-platinum)',
        destination: '/paket-rakitan',
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
