"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatCompact, formatDate, formatDuration } from "@/lib/channel-stats";

const PAGE = 12;

export type CreditedVideoItem = {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  durationSeconds: number;
  // Shown after the date when given.
  views?: number;
  credits: { role: string; character: string | null }[];
};

// One person's covers with their character or role on each, on /members
// (option B in docs/ui/credits.html) and the dashboard's My covers tab. Shows
// 12, then more on request, unless paged is false.
export function CreditedVideoList({ items, paged = true }: { items: CreditedVideoItem[]; paged?: boolean }) {
  const [limit, setLimit] = useState(paged ? PAGE : Infinity);
  return (
    <div>
      <ul>
        {items.slice(0, limit).map((video) => (
          <li key={video.id} className="border-b border-border last:border-b-0">
            <a
              href={`https://www.youtube.com/watch?v=${video.id}`}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3 rounded-lg py-2.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <div className="relative aspect-video w-26 shrink-0 overflow-hidden rounded-lg bg-muted">
                {video.thumbnail && <Image src={video.thumbnail} alt="" fill sizes="104px" className="object-cover" />}
                <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[11px] font-semibold text-white">
                  {formatDuration(video.durationSeconds)}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold group-hover:underline">{video.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(video.publishedAt)}
                  {video.views !== undefined && ` · ${formatCompact(video.views)} views`}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {video.credits.map((c) => (
                    <Badge key={`${c.role}-${c.character}`} className="bg-accent font-extrabold text-accent-foreground">
                      {c.character ? `as ${c.character}` : c.role}
                    </Badge>
                  ))}
                </div>
              </div>
            </a>
          </li>
        ))}
      </ul>
      {items.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="min-h-11 cursor-pointer text-sm font-bold underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Show more ({items.length - limit} left)
        </button>
      )}
    </div>
  );
}
