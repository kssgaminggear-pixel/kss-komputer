/** Menggantikan skeleton katalog publik selama halaman admin dimuat. */
export default function AdminLoading() {
  return (
    <div role="status" aria-label="Memuat" className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <div className="h-9 w-48 animate-pulse rounded-full bg-paper-deep" />
      <div className="mt-5 h-64 animate-pulse rounded-lg bg-paper-deep" />
    </div>
  );
}
