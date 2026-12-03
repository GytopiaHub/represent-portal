import type { Metadata } from "next";
import { Suspense } from "react";
import { Members } from "@/features/members/components/members";
import { MembersSkeleton } from "@/features/members/components/members-skeleton";

export const metadata: Metadata = { title: "Members" };

// Admins only: listMembers() redirects anyone else to /profile.
export default function MembersPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">Members</h1>
      <Suspense fallback={<MembersSkeleton />}>
        <Members />
      </Suspense>
    </main>
  );
}
