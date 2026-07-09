import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function ApartmentDetailsLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16">
      <Skeleton className="mb-6 h-5 w-32" />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Skeleton className="aspect-[16/10] rounded-2xl" />
        <Card className="space-y-4 p-6">
          <div className="flex justify-between">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-16 w-full" />
        </Card>
      </div>
    </div>
  );
}
