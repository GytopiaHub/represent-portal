import { CreditedVideoList } from "@/components/common/credited-video-list";
import { Card } from "@/components/ui/card";
import { yearOf } from "@/lib/channel-stats";
import type { MyCover } from "@/server/youtube/queries";
import { StatTile } from "./stat-tile";

// Option C in docs/ui/home-v3.html: two tiles, then the covers under each
// year (Asia/Singapore), newest first.
export function MyCovers({ covers, nowIso }: { covers: MyCover[]; nowIso: string }) {
  const year = yearOf(nowIso);
  const years = new Map<number, MyCover[]>();
  for (const v of covers) {
    const y = yearOf(v.publishedAt);
    years.set(y, [...(years.get(y) ?? []), v]);
  }
  const thisYear = years.get(year)?.length ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Covers" value={covers.length.toLocaleString("en")} hint="all time" />
        <StatTile label="This year" value={thisYear.toLocaleString("en")} hint={`in ${year}`} />
      </div>
      <Card className="gap-4 px-5">
        {covers.length === 0 ? (
          <p className="text-sm text-muted-foreground">You&apos;re not listed as a dancer in any cover yet.</p>
        ) : (
          [...years].map(([y, list]) => (
            <section key={y} aria-labelledby={`my-covers-${y}`}>
              <div className="flex items-baseline gap-2.5">
                <h2 id={`my-covers-${y}`} className="font-hand text-3xl leading-none">
                  {y}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {list.length} cover{list.length === 1 ? "" : "s"}
                </span>
              </div>
              <CreditedVideoList items={list} paged={false} />
            </section>
          ))
        )}
      </Card>
    </div>
  );
}
