export default function TokoLoading() {
  return (
    <div className="kss-container py-8" aria-busy="true">
      <p className="sr-only">Memuat toko</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, index) => (
          <li key={index} className="min-w-0 p-3">
            <div className="aspect-square rounded-md bg-zinc-100 motion-safe:animate-pulse" />
            <div className="mt-2 h-10 rounded-sm bg-zinc-100 motion-safe:animate-pulse" />
            <div className="mt-2 h-5 w-2/3 rounded-sm bg-zinc-100 motion-safe:animate-pulse" />
            <div className="mt-3 h-11 rounded-full bg-zinc-100 motion-safe:animate-pulse" />
          </li>
        ))}
      </ul>
    </div>
  );
}
