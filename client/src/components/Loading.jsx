import { Skeleton } from '@/components/ui/skeleton';

// Placeholder rows shown while a list is loading
export default function Loading({ rows = 3 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
