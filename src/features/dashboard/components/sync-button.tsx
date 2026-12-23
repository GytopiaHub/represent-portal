"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { syncNow } from "@/server/youtube/actions";

const FAILED = "The sync didn't finish. Check your connection and try again.";

// What an admin should know about the groups after a sync, or null.
function groupNotice({ unmatched, wikiReachable }: { unmatched: string[]; wikiReachable: boolean }) {
  const notes = [];
  if (!wikiReachable) notes.push("The K-pop Wiki couldn't be reached, so line-ups weren't updated.");
  if (unmatched.length > 0) notes.push(`No group found for: ${unmatched.join("; ")}.`);
  return notes.join(" ") || null;
}

export function SyncButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const sync = () =>
    startTransition(async () => {
      setError(null);
      setNotice(null);
      try {
        const result = await syncNow();
        if (result.ok) setNotice(groupNotice(result));
        else setError(result.message);
      } catch {
        setError(FAILED);
      }
    });

  return (
    <>
      <Button variant="outline" className="h-11 px-4 font-bold" disabled={pending} onClick={sync}>
        {pending ? "Syncing..." : "Sync now"}
      </Button>
      {error && (
        <p role="alert" className="basis-full text-sm font-semibold">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="basis-full text-sm">
          Synced. {notice}
        </p>
      )}
    </>
  );
}
