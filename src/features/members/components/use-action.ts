import { useState, useTransition } from "react";
import type { ActionResult } from "@/server/members/actions";

// Runs a server action and keeps its error next to the person it's about.
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (result.ok) onDone?.();
      else setError(result.message);
    });
  return { pending, error, run };
}
