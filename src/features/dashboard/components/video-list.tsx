"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { Cover, Video } from "@/server/youtube/queries";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatCompact, formatDate, formatDuration } from "@/lib/channel-stats";
import { CoverCredits } from "./cover-credits";

const SORTS = {
  newest: { label: "Newest first", fn: (a: Video, b: Video) => b.publishedAt.localeCompare(a.publishedAt) },
  oldest: { label: "Oldest first", fn: (a: Video, b: Video) => a.publishedAt.localeCompare(b.publishedAt) },
  views: { label: "Most viewed", fn: (a: Video, b: Video) => b.views - a.views },
  likes: { label: "Most liked", fn: (a: Video, b: Video) => b.likes - a.likes },
} as const;
type SortKey = keyof typeof SORTS;
const SORT_ITEMS = (Object.keys(SORTS) as SortKey[]).map((value) => ({ value, label: SORTS[value].label }));

// The list sits under the stats on the home page, so it starts short.
const PAGE = 24;
// The LCP thumbnail is somewhere in the first row, which is up to 4 wide at xl.
const FIRST_ROW = 4;

export function VideoList({ videos }: { videos: Cover[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [limit, setLimit] = useState(PAGE);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? videos.filter((v) => v.title.toLowerCase().includes(q)) : [...videos];
    return list.sort(SORTS[sort].fn);
  }, [videos, query, sort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Input
          type="search"
          placeholder="Search covers"
          aria-label="Search covers"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          className="h-10 min-w-40 flex-1"
        />
        <Select aria-label="Sort covers" value={sort} onValueChange={setSort} items={SORT_ITEMS} align="end" />
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {shown.length === videos.length ? `${videos.length} covers` : `${shown.length} of ${videos.length} covers`}
      </p>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No covers match &quot;{query}&quot;.</p>
      ) : (
        <ul className="grid items-start gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.slice(0, limit).map((v, i) => (
            <li key={v.id} className="flex min-w-0 flex-col gap-2">
              <a
                href={`https://www.youtube.com/watch?v=${v.id}`}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                  {v.thumbnail && (
                    <Image
                      src={v.thumbnail}
                      alt=""
                      fill
                      loading={i < FIRST_ROW ? "eager" : "lazy"}
                      sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  )}
                  <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 text-[11px] font-semibold text-white">
                    {formatDuration(v.durationSeconds)}
                  </span>
                </div>
                <p className="line-clamp-2 text-sm font-bold group-hover:underline">{v.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(v.publishedAt)} · {formatCompact(v.views)} views · {formatCompact(v.likes)} likes
                </p>
              </a>
              {v.people.length > 0 && <CoverCredits title={v.title} people={v.people} />}
            </li>
          ))}
        </ul>
      )}
      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="h-11 self-center rounded-4xl bg-accent px-5 text-sm font-extrabold text-accent-foreground outline-none hover:bg-accent/85 focus-visible:ring-3 focus-visible:ring-ring"
        >
          Show more ({shown.length - limit} left)
        </button>
      )}
    </div>
  );
}
