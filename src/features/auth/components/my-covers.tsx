import { CreditedVideoList } from "@/components/common/credited-video-list";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyCovers } from "@/server/youtube/queries";

function Tile({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <Card size="sm" className="gap-1 px-4">
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="text-3xl font-extrabold tracking-tight">{value.toLocaleString("en")}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}

// Option D in docs/ui/profile-v2.html, with two tiles. Nothing shows for an
// account that isn't on the crew list.
export async function MyCovers() {
  const data = await getMyCovers();
  if (!data) return null;
  if (!data.ok) {
    return (
      <Card className="px-6" role="alert">
        <p className="text-sm">{data.message}</p>
      </Card>
    );
  }
  const { covers, year, thisYear } = data;
  return (
    <>
      <section aria-label="Your cover totals" className="grid grid-cols-2 gap-3">
        <Tile label="Covers" value={covers.length} hint="all time" />
        <Tile label="This year" value={thisYear} hint={`in ${year}`} />
      </section>
      <Card className="gap-3 px-5">
        <h2 className="font-hand text-3xl leading-none">Your covers</h2>
        {covers.length === 0 ? (
          <p className="text-sm text-muted-foreground">You&apos;re not listed as a dancer in any cover yet.</p>
        ) : (
          <CreditedVideoList items={covers} />
        )}
      </Card>
    </>
  );
}

export function MyCoversSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your covers">
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}
