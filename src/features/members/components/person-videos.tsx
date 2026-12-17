"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDuration } from "@/lib/channel-stats";
import type { CrewRow, MembersData } from "@/server/members/queries";

const PAGE = 12;

type Videos = MembersData["videos"];

// Based on option B in docs/ui/credits.html, without its role filter.
export function PersonVideos({ person, videos }: { person: CrewRow; videos: Videos }) {
  return (
    <section aria-label={`Videos with ${person.name}`} className="flex flex-col gap-3 border-t border-border pt-4">
      {person.videos.length === 0 && (
        <p className="text-sm text-muted-foreground">Not listed as a dancer in any video yet.</p>
      )}
      <VideoRows title="Covers" list={person.videos.filter((v) => videos[v.id].isCover)} videos={videos} />
      <VideoRows title="Extras" list={person.videos.filter((v) => !videos[v.id].isCover)} videos={videos} />
    </section>
  );
}

function VideoRows({ title, list, videos }: { title: string; list: CrewRow["videos"]; videos: Videos }) {
  const [limit, setLimit] = useState(PAGE);
  if (list.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-bold">
        {title} ({list.length})
      </h3>
      <ul>
        {list.slice(0, limit).map(({ id, credits }) => {
          const video = videos[id];
          return (
            <li key={id} className="border-b border-border last:border-b-0">
              <a
                href={`https://www.youtube.com/watch?v=${id}`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-3 rounded-lg py-2.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <div className="relative aspect-video w-26 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {video.thumbnail && (
                    <Image src={video.thumbnail} alt="" fill sizes="104px" className="object-cover" />
                  )}
                  <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[11px] font-semibold text-white">
                    {formatDuration(video.durationSeconds)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-bold group-hover:underline">{video.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(video.publishedAt)}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {credits.map((c) => (
                      <Badge key={`${c.role}-${c.character}`} className="bg-accent font-extrabold text-accent-foreground">
                        {c.character ? `as ${c.character}` : c.role}
                      </Badge>
                    ))}
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
      {list.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="min-h-11 cursor-pointer text-sm font-bold underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Show more ({list.length - limit} left)
        </button>
      )}
    </div>
  );
}
