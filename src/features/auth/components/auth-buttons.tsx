"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { authClient } from "../auth-client";
import { GOOGLE_REDIRECT_ERROR, useGoogleRedirect } from "../use-google-redirect";

export function SignInButton({
  className,
  label = "Log in with Google",
  errorPath = "/",
}: {
  className?: string;
  label?: string;
  errorPath?: string;
}) {
  const { pending, failed, start } = useGoogleRedirect((fetchOptions) =>
    authClient.signIn.social({
      provider: "google",
      // Pending accounts are sent on from the dashboard to /profile.
      callbackURL: "/dashboard",
      errorCallbackURL: errorPath,
      fetchOptions,
    }),
  );
  return (
    <div className="flex flex-col gap-2">
      <Button className={cn("h-11 font-bold", className)} disabled={pending} onClick={start}>
        <GoogleMark />
        {pending ? "Opening Google..." : label}
      </Button>
      {failed && (
        <p role="alert" className="w-0 min-w-full text-sm font-semibold">
          {GOOGLE_REDIRECT_ERROR}
        </p>
      )}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="outline"
      className="h-11"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        router.replace("/");
      }}
    >
      {pending ? "Signing out..." : "Sign out"}
    </Button>
  );
}

function GoogleMark() {
  return (
    <span
      aria-hidden="true"
      className="flex size-4.5 items-center justify-center rounded-full border-2 border-current text-[10px] font-bold"
    >
      G
    </span>
  );
}
