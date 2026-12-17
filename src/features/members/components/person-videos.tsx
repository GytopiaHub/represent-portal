"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDuration } from "@/lib/channel-stats";
import { compareRoles } from "@/lib/credits";
import { cn } from "@/lib/utils";
import type { CrewRow, MembersData } from "@/server/members/queries";

const PAGE = 12;

type Videos = MembersData["videos"];

// Option B in docs/ui/credits.html: role counts that filter the list. Extras
// stay out of the counts, so a cover and its side cam aren't counted twice.
export function PersonVideos({ person, videos }: { person: CrewRow; videos: Videos }) {
  const [role, setRole] = useState<string | null>(null);

  const covers = person.videos.filter((v) => videos[v.id].isCover);
  const extras = person.videos.filter((v) => !videos[v.id].isCover);
  const counts = new Map<string, number>();
  for (const v of covers) {
    for (const r of new Set(v.credits.map((c) => c.role))) counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  const roles = [...counts.keys()].sort(compareRoles);
  // A merge or a sync can take away the role that was picked.
  const picked = role !== null && counts.has(role) ? role : null;
  const inRole = (list: CrewRow["videos"]) =>
    picked === null ? list : list.filter((v) => v.credits.some((c) => c.role === picked));

  return (
    <section aria-label={`Videos with ${person.name}`} className="flex flex-col gap-3 border-t border-border pt-4">
      {person.videos.length === 0 ? (
        <p className="text-sm text-muted-foreground">No video credits yet.</p>
      ) : (
        <>
          {roles.length > 0 && (
            <div role="group" aria-label="Role" className="flex flex-wrap gap-1.5">
              <RoleChip label="All" count={covers.length} pressed={picked === null} onClick={() => setRole(null)} />
              {roles.map((r) => (
                <RoleChip
                  key={r}
                  label={r}
                  count={counts.get(r) ?? 0}
                  pressed={picked === r}
                  onClick={() => setRole(r)}
                />
              ))}
            </div>
          )}
          {/* Keyed so each filter starts from the top of its list. */}
          <VideoRows key={`covers-${picked}`} title="Covers" list={inRole(covers)} videos={videos} />
          <VideoRows key={`extras-${picked}`} title="Extras" list={inRole(extras)} videos={videos} />
        </>
      )}
    </section>
  );
}

function RoleChip({
  label,
  count,
  pressed,
  onClick,
}: {
  label: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-11 cursor-pointer rounded-4xl border border-input bg-white px-3.5 text-sm font-bold outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring",
        pressed && "border-primary bg-primary text-primary-foreground hover:bg-primary",
      )}
    >
      {label} {count}
    </button>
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
