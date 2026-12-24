import { CreditedVideoList } from "@/components/common/credited-video-list";
import { Card } from "@/components/ui/card";
import { yearOf } from "@/lib/channel-stats";
import type { GroupType } from "@/lib/groups";
import type { MyCover } from "@/server/youtube/queries";
import { StatTile } from "./stat-tile";

const coverCount = (n: number) => `${n.toLocaleString("en")} cover${n === 1 ? "" : "s"}`;

// Six covers of one group count as one group.
function countType(covers: MyCover[], type: GroupType) {
  const ofType = covers.filter((v) => v.group?.type === type);
  return { covers: ofType.length, groups: new Set(ofType.map((v) => v.group?.id)).size };
}

// Option C in docs/ui/home-v3.html: the tiles, then the covers under each
// year (Asia/Singapore), newest first.
export function MyCovers({ covers, nowIso }: { covers: MyCover[]; nowIso: string }) {
  const year = yearOf(nowIso);
  const years = new Map<number, MyCover[]>();
  for (const v of covers) {
    const y = yearOf(v.publishedAt);
    years.set(y, [...(years.get(y) ?? []), v]);
  }
  const thisYear = years.get(year)?.length ?? 0;
  const boy = countType(covers, "boy");
  const girl = countType(covers, "girl");
  // Types with no tile of their own, so the covers still add up to the total.
  const others = [
    { label: "genderless", ...countType(covers, "genderless") },
    { label: "co-ed", ...countType(covers, "coed") },
  ].flatMap((t) =>
    t.groups > 0 ? [`${t.groups} ${t.label} group${t.groups === 1 ? "" : "s"} (${coverCount(t.covers)})`] : [],
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Covers" value={covers.length.toLocaleString("en")} hint="all time" />
        <StatTile label="This year" value={thisYear.toLocaleString("en")} hint={`in ${year}`} />
        <StatTile label="Boy groups" value={boy.groups.toLocaleString("en")} hint={coverCount(boy.covers)} />
        <StatTile label="Girl groups" value={girl.groups.toLocaleString("en")} hint={coverCount(girl.covers)} />
      </div>
      {others.length > 0 && <p className="text-xs text-muted-foreground">Plus {others.join(" and ")}.</p>}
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
                <span className="text-sm text-muted-foreground">{coverCount(list.length)}</span>
              </div>
              <CreditedVideoList items={list} paged={false} />
            </section>
          ))
        )}
      </Card>
    </div>
  );
}
