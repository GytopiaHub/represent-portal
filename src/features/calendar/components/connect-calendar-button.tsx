"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CALENDAR_SCOPE } from "@/lib/calendar";
import { authClient } from "@/features/auth/auth-client";

export function ConnectCalendarButton({ email, label }: { email: string; label: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      className="h-11 px-5 font-bold"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        // On success the browser leaves for Google, so only a failure lands here.
        const { error } = await authClient.linkSocial({
          provider: "google",
          scopes: [CALENDAR_SCOPE],
          callbackURL: "/calendar",
          errorCallbackURL: "/calendar?error=connect",
          // The member's own Google account, preselected, so they can't link a
          // different one by mistake (Better Auth refuses a different email).
          loginHint: email,
          // offline plus consent makes Google send a refresh token, so the
          // calendar keeps loading after the first hour. Sign-in itself
          // doesn't ask for this.
          additionalParams: { access_type: "offline", prompt: "consent" },
        });
        if (error) setPending(false);
      }}
    >
      {pending ? "Opening Google..." : label}
    </Button>
  );
}
