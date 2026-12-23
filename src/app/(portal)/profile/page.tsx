import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@/features/auth/components/auth-card-skeleton";
import { ProfileGate } from "@/features/auth/components/profile-gate";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<AuthCardSkeleton />}>
        <ProfileGate />
      </Suspense>
    </main>
  );
}
