"use client";

import { Button } from "@/components/ui/button";
import { CALENDAR_SCOPES } from "@/lib/calendar";
import { authClient } from "@/features/auth/auth-client";
import { GOOGLE_REDIRECT_ERROR, useGoogleRedirect } from "@/features/auth/use-google-redirect";

export function ConnectCalendarButton({ email, label }: { email: string; label: string }) {
  const { pending, failed, start } = useGoogleRedirect((fetchOptions) =>
    authClient.linkSocial({
      provider: "google",
      scopes: CALENDAR_SCOPES,
      callbackURL: "/calendar",
      errorCallbackURL: "/calendar?error=connect",
      // The member's own Google account, preselected, so they can't link a
      // different one by mistake (Better Auth refuses a different email).
      loginHint: email,
      // offline plus consent makes Google send a refresh token, so the
      // busy times keep loading after the first hour. Sign-in itself
      // doesn't ask for this.
      additionalParams: { access_type: "offline", prompt: "consent" },
      fetchOptions,
    }),
  );
  return (
    <div className="flex flex-col items-start gap-2">
      <Button className="h-11 px-5 font-bold" disabled={pending} onClick={start}>
        {pending ? "Opening Google..." : label}
      </Button>
      {failed && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {GOOGLE_REDIRECT_ERROR}
        </p>
      )}
    </div>
  );
}
