import { Skeleton } from "@/components/ui/skeleton";

export function ProfileSkeleton() {
  return (
    <div
      className="flex flex-wrap items-center gap-4 rounded-2xl px-5 py-6 ring-1 ring-white/20"
      aria-busy="true"
      aria-label="Loading"
    >
      <Skeleton className="size-14 rounded-full" />
      <div className="flex flex-1 basis-48 flex-col gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
      <Skeleton className="h-11 w-28 rounded-4xl" />
    </div>
  );
}
