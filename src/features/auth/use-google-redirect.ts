"use client";

import { useEffect, useState } from "react";

const TIMEOUT_MS = 15_000;

export const GOOGLE_REDIRECT_ERROR = "Couldn't open Google. Check your connection and try again.";

type Request = (fetchOptions: { timeout: number }) => Promise<{ error: unknown }>;

// State for a button that asks Better Auth for a Google link and then leaves
// the page. On success it stays pending until the browser has left.
export function useGoogleRedirect(request: Request) {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  // Pressing Back from Google can restore this page exactly as it was left,
  // with the button still disabled.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setState("idle");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const start = async () => {
    setState("pending");
    try {
      const { error } = await request({ timeout: TIMEOUT_MS });
      if (error) setState("failed");
    } catch {
      // The client throws when the request times out or never reaches the server.
      setState("failed");
    }
  };

  return { pending: state === "pending", failed: state === "failed", start };
}
