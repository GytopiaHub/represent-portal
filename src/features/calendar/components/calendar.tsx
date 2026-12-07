import { Doodle } from "@/components/brand/doodle";
import { Card } from "@/components/ui/card";
import { getUpcomingEvents } from "@/server/calendar/queries";
import { CalendarMonth } from "./calendar-month";
import { ConnectCalendarButton } from "./connect-calendar-button";

export async function Calendar({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const [result, { error }] = await Promise.all([getUpcomingEvents(), searchParams]);

  if (result.status === "connected") {
    return (
      <>
        <CalendarMonth events={result.events} from={result.from} to={result.to} truncated={result.truncated} />
        <p className="text-xs text-white/85">
          Read-only, and only you can see it. To stop sharing your calendar, remove RepresENT in your{" "}
          <a
            href="https://myaccount.google.com/connections"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            Google account
          </a>
          .
        </p>
      </>
    );
  }

  if (result.status === "error") {
    return (
      <Card className="max-w-md gap-2 px-6" role="alert">
        <h2 className="font-hand text-3xl leading-none">Can&apos;t load your calendar</h2>
        <p className="text-muted-foreground">Google didn&apos;t answer properly. Refresh the page in a minute.</p>
      </Card>
    );
  }

  const reconnect = result.status === "reconnect";
  return (
    <Card className="relative max-w-md items-start gap-3 px-6">
      <Doodle kind="squiggle" className="h-5 w-28 text-accent" />
      <h2 className="font-hand text-3xl leading-none">
        {reconnect ? "Reconnect your calendar" : "See your month here"}
      </h2>
      {error && (
        <p role="alert" className="w-full rounded-xl border border-destructive px-3 py-2">
          <span className="font-semibold text-destructive">Didn&apos;t connect.</span> Google didn&apos;t share your
          calendar. Try again, and pick the account you sign in with.
        </p>
      )}
      {reconnect && !error && (
        <p className="w-full rounded-xl border border-destructive px-3 py-2 font-semibold text-destructive">
          Google stopped sharing your calendar with RepresENT.
        </p>
      )}
      <p className="text-muted-foreground">
        {reconnect
          ? "This happens when access is removed in your Google account. Connect again to see your events."
          : "Connect your Google Calendar to see practices, filming days and everything else in one place. RepresENT can only read your events, never change them, and only you can see them."}
      </p>
      <ConnectCalendarButton email={result.email} label={reconnect ? "Reconnect Google Calendar" : "Connect Google Calendar"} />
    </Card>
  );
}
