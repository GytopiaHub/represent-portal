import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Doodle } from "@/components/brand/doodle";
import { buttonVariants } from "@/components/ui/button";
import { SignInButton } from "@/features/auth/components/auth-buttons";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth/session";

const SIGN_IN_ERROR = "Sign-in didn't work. Try again.";
const NOT_INVITED =
  "That Google account hasn't been invited. Use the one your invite was sent to, or ask a crew admin for a link.";
const MAIN_BUTTON = "h-12 w-full rounded-full bg-accent px-5.5 text-[15px] font-extrabold text-accent-foreground hover:bg-accent/85 md:w-auto";

type SearchParams = Promise<{ error?: string | string[] }>;

// Option A in docs/ui/landing.html. Everything but the buttons is static, so
// it prerenders; the buttons depend on the session and stream in.
export function Landing({ searchParams }: { searchParams: SearchParams }) {
  const youtubeUrl = channelUrl();
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex flex-1 flex-col items-center justify-center gap-4.5 px-5 py-10 text-center">
        {/* The doodles sit outside the logo's box and clear of the wordmark below. */}
        <div className="relative p-2">
          <Image src="/logo.png" alt="" width={132} height={132} priority className="rounded-full ring-4 ring-white/20" />
          <Doodle kind="rays" className="absolute -top-3.5 -right-11.5 h-11 w-13.5 text-accent" />
          <Doodle kind="heart" className="absolute bottom-1.5 -left-7.5 size-5.5 -rotate-12 text-accent" />
        </div>
        <div className="flex flex-col items-center">
          <h1 className="font-hand text-[64px] leading-[0.9] md:text-8xl">RepresENT</h1>
          <Doodle kind="squiggle" className="mt-1 h-7 w-37.5 text-accent" />
        </div>
        <p className="max-w-[30ch] text-lg font-bold">A K-pop dance cover crew. We learn it, film it and post it.</p>
        <Suspense fallback={<LandingActions youtubeUrl={youtubeUrl} />}>
          <SessionActions searchParams={searchParams} youtubeUrl={youtubeUrl} />
        </Suspense>
      </main>
      <p className="px-4 pt-5 pb-7 text-center text-xs text-white/85">
        RepresENT · K-pop dance covers · Crew portal for members only
      </p>
    </div>
  );
}

async function SessionActions({ searchParams, youtubeUrl }: { searchParams: SearchParams; youtubeUrl: string | null }) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <LandingActions youtubeUrl={youtubeUrl} userName={user?.name} error={params.error === "not_invited" ? NOT_INVITED : params.error ? SIGN_IN_ERROR : undefined} />;
}

// Signed in (approved or pending) gets a link into the portal; pending
// accounts are sent on to /profile from there.
function LandingActions({ youtubeUrl, userName, error }: { youtubeUrl: string | null; userName?: string; error?: string }) {
  const signedIn = userName !== undefined;
  return (
    <>
      {error && !signedIn && (
        <div
          role="alert"
          className="w-full max-w-90 rounded-xl border-l-5 border-destructive bg-card px-3.5 py-2.5 text-left text-sm text-card-foreground"
        >
          <span className="font-bold text-destructive">Can&apos;t sign in.</span> {error}
        </div>
      )}
      {signedIn && <p className="text-sm font-bold text-white/90">Signed in as {userName}</p>}
      <div className="mt-1.5 flex w-full max-w-80 flex-col gap-2.5 md:w-auto md:max-w-none md:flex-row">
        {signedIn ? (
          <Link href="/dashboard" className={cn(buttonVariants(), MAIN_BUTTON)}>
            Open the portal
          </Link>
        ) : (
          <SignInButton className={MAIN_BUTTON} />
        )}
        {youtubeUrl && (
          <a
            href={youtubeUrl}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 w-full gap-2.5 rounded-full border-2 border-white/70 px-5.5 text-[15px] font-extrabold text-white hover:bg-white/15 hover:text-white md:w-auto",
            )}
          >
            <YouTubeMark />
            Watch on YouTube
          </a>
        )}
      </div>
      {!signedIn && <p className="text-sm text-white/90">In the crew? Ask an admin for an invite link, then log in with Google.</p>}
    </>
  );
}

function channelUrl(): string | null {
  const handle = process.env.YOUTUBE_CHANNEL_HANDLE?.trim();
  if (!handle) return null;
  return `https://www.youtube.com/${handle.startsWith("@") ? handle : `@${handle}`}`;
}

function YouTubeMark() {
  return (
    <svg viewBox="0 0 20 14" aria-hidden="true" className="size-auto h-3.5 w-5">
      <rect width="20" height="14" rx="4" className="fill-current" />
      <path d="M8 4l5 3-5 3z" className="fill-background" />
    </svg>
  );
}
