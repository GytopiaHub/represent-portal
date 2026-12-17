import type { Metadata } from "next";
import { Suspense } from "react";
import { Members } from "@/features/members/components/members";
import { MembersSkeleton } from "@/features/members/components/members-skeleton";

export const metadata: Metadata = { title: "Members" };

// Admins only: listCrew() sends signed-out visitors to / and everyone else
// to /profile.
export default function MembersPage({ searchParams }: PageProps<"/members">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-hand text-4xl leading-none md:text-5xl">Members</h1>
      <Suspense fallback={<MembersSkeleton />}>
        <Members searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
