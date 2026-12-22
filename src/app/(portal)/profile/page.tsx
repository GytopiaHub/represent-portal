import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileGate } from "@/features/auth/components/profile-gate";
import { ProfileSkeleton } from "@/features/auth/components/profile-skeleton";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileGate />
      </Suspense>
    </main>
  );
}
