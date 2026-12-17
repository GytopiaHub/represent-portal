"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { assignHandle } from "@/server/members/actions";
import type { CrewRow, MembersData, UnmatchedCredit } from "@/server/members/queries";
import { PersonSelect } from "./person-select";
import { useAction } from "./use-action";

type Props = Pick<MembersData, "unmatched" | "people" | "videos">;

export function UnmatchedCredits({ unmatched, people, videos }: Props) {
  return (
    <details className="group rounded-2xl bg-card text-sm text-card-foreground">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 [&::-webkit-details-marker]:hidden font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
        Unmatched credits ({unmatched.length})
        <svg
          viewBox="0 0 16 16"
          className="size-3.5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </summary>
      <div className="px-4 pb-3">
        <p className="text-muted-foreground">
          Video credits that match nobody on the list. Choose who each Instagram name belongs to and all its videos are
          linked. Add them first if they aren&apos;t on the list.
        </p>
        <ul className="mt-2">
          {unmatched.map((c) => (
            <li key={c.handle ?? c.name} className="flex flex-col gap-2 border-t border-border py-3">
              <div>
                <p className="font-bold wrap-anywhere">
                  {c.name}
                  {c.handle && <span className="font-normal text-muted-foreground"> @{c.handle}</span>}
                </p>
                <p className="text-muted-foreground">
                  <a
                    href={`https://www.youtube.com/watch?v=${c.videos[0]}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    {videos[c.videos[0]].title}
                  </a>
                  {c.videos.length > 1 && ` and ${c.videos.length - 1} more`}
                </p>
              </div>
              {c.handle ? (
                <Assign credit={c} handle={c.handle} people={people} />
              ) : (
                <p className="text-muted-foreground">
                  No Instagram name in the description, and the name doesn&apos;t match exactly one person. Add their
                  Instagram on YouTube to link it.
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function Assign({ credit, handle, people }: { credit: UnmatchedCredit; handle: string; people: CrewRow[] }) {
  const { pending, error, run } = useAction();
  const [id, setId] = useState<number | null>(null);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <PersonSelect
          aria-label={`Who is @${handle}?`}
          people={people}
          likelyName={credit.name}
          value={id}
          onChange={setId}
        />
        <Button
          className="h-11 px-4 font-bold"
          disabled={pending || id === null}
          onClick={() => id !== null && run(() => assignHandle(handle, id))}
        >
          Link
        </Button>
      </div>
      {error && (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
