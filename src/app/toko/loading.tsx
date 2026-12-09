import { CardSkeletonGrid } from '@/components/ui/CardSkeleton';

export default function TokoLoading() {
  return (
    <div className="kss-container py-8" aria-busy="true">
      <p className="sr-only">Memuat toko</p>
      <CardSkeletonGrid />
    </div>
  );
}
