"use client";

import { CreditedVideoList } from "@/components/common/credited-video-list";
import type { CrewRow, MembersData } from "@/server/members/queries";

// Based on option B in docs/ui/credits.html, without its role filter.
export function PersonVideos({ person, videos }: { person: CrewRow; videos: MembersData["videos"] }) {
  return (
    <section aria-label={`Videos with ${person.name}`} className="flex flex-col gap-3 border-t border-border pt-4">
      {person.videos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Not listed as a dancer in any cover yet.</p>
      ) : (
        <div>
          <h3 className="text-sm font-bold">Covers ({person.videos.length})</h3>
          <CreditedVideoList items={person.videos.map(({ id, credits }) => ({ id, ...videos[id], credits }))} />
        </div>
      )}
    </section>
  );
}
