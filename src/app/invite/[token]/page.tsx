import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@/features/auth/components/auth-card-skeleton";
import { InviteCard } from "@/features/invite/components/invite-card";

export const metadata: Metadata = {
  title: "Join the crew",
  robots: { index: false, follow: false },
  // The link is in the URL, so don't pass it on to other sites.
  referrer: "no-referrer",
};

// Public: the person being invited has no account yet.
export default function InvitePage({ params, searchParams }: PageProps<"/invite/[token]">) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <Suspense fallback={<AuthCardSkeleton />}>
        <InviteCard params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
