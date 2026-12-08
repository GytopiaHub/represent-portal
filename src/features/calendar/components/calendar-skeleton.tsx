import { Skeleton } from "@/components/ui/skeleton";

export function CalendarSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start" aria-busy="true" aria-label="Loading calendar">
      <div className="surface rounded-2xl bg-card p-3 shadow-[0_6px_0_var(--card-shadow)] md:p-4">
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-8 w-16 rounded-4xl" />
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-8 w-16 rounded-4xl" />
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl lg:h-25" />
          ))}
        </div>
      </div>
      <div className="surface rounded-2xl bg-card p-4 shadow-[0_6px_0_var(--card-shadow)]">
        <Skeleton className="mb-3 h-6 w-24" />
        <Skeleton className="mb-2 h-12" />
        <Skeleton className="h-12" />
      </div>
    </div>
  );
}
