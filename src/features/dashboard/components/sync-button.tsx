"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { syncNow } from "@/server/youtube/actions";

const FAILED = "The sync didn't finish. Check your connection and try again.";

export function SyncButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const sync = () =>
    startTransition(async () => {
      setError(null);
      try {
        const result = await syncNow();
        if (!result.ok) setError(result.message);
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
    </>
  );
}
