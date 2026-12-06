import { Skeleton } from '../../components/ui'

/* Shaped like the dashboard: a title, a row of summary cards and a grid of tiles. */
export function DashboardSkeleton() {
  return (
    <div className="w-full space-y-6 px-6 py-10" role="status" aria-label="Loading">
      <Skeleton className="h-10 w-80" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    </div>
  )
}

