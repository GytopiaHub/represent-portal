import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/features/dashboard/components/dashboard";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";

export const metadata: Metadata = { title: "Channel dashboard" };

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-hand text-4xl leading-none md:text-5xl">Channel dashboard</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
