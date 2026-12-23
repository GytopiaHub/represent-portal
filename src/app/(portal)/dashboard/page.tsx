import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/features/dashboard/components/dashboard";
import { DashboardHeading } from "@/features/dashboard/components/dashboard-heading";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";

export const metadata: Metadata = { title: "Channel dashboard" };

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      {/* The heading comes with the data, because the My covers switch shares its line. */}
      <Suspense
        fallback={
          <>
            <DashboardHeading />
            <DashboardSkeleton />
          </>
        }
      >
        <Dashboard />
      </Suspense>
    </main>
  );
}
