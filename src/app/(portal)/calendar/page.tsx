import type { Metadata } from "next";
import { Suspense } from "react";
import { Calendar } from "@/features/calendar/components/calendar";
import { CalendarSkeleton } from "@/features/calendar/components/calendar-skeleton";

export const metadata: Metadata = { title: "Calendar" };

// Approved members only: getCalendar() sends pending accounts to /profile and
// signed-out visitors to /.
export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <div>
        <h1 className="font-hand text-4xl leading-none md:text-5xl">Calendar</h1>
        <p className="mt-1 text-sm text-white/90">Your busy and free time, next 12 months</p>
      </div>
      <Suspense fallback={<CalendarSkeleton />}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
