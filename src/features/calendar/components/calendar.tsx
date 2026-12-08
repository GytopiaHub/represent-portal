import { Doodle } from "@/components/brand/doodle";
import { Card } from "@/components/ui/card";
import type { GoogleState } from "@/lib/calendar";
import { getCalendar } from "@/server/calendar/queries";
import { CalendarMonth } from "./calendar-month";
import { CalendarSettings } from "./calendar-settings";
import { ConnectCalendarButton } from "./connect-calendar-button";

export async function Calendar({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const [data, { error }] = await Promise.all([getCalendar(), searchParams]);
  const { google } = data;

  return (
    <>
      {google.status !== "connected" && <GoogleNotice google={google} error={Boolean(error)} />}
      <CalendarMonth busy={data.busy} from={data.from} to={data.to}>
        <CalendarSettings google={google} work={data.work} />
      </CalendarMonth>
      <p className="text-xs text-white/85">
        Only you can see this.
        {google.status === "connected" && (
          <>
            {" "}
            RepresENT sees when you&apos;re busy, never what the event is. To stop sharing, remove RepresENT in your{" "}
            <a
              href="https://myaccount.google.com/connections"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              Google account
            </a>
            .
          </>
        )}
      </p>
    </>
  );
}

function GoogleNotice({ google, error }: { google: Exclude<GoogleState, { status: "connected" }>; error: boolean }) {
  if (google.status === "error") {
    return (
      <Card className="max-w-md gap-2 px-6" role="alert">
        <h2 className="font-hand text-3xl leading-none">Can&apos;t load your Google calendars</h2>
        <p className="text-muted-foreground">
          Google didn&apos;t answer properly. Your work hours still show below. Refresh the page in a minute.
        </p>
      </Card>
    );
  }

  const copy = {
    "not-connected": {
      title: "See when you're free",
      body: "Connect Google Calendar and pick which calendars count. RepresENT only sees when you're busy, never what the event is, and only you can see it. You can set your work hours without connecting.",
      button: "Connect Google Calendar",
      alert: null,
    },
    reconnect: {
      title: "Reconnect your calendar",
      body: "This happens when access is removed in your Google account. Connect again to see your busy times.",
      button: "Reconnect Google Calendar",
      alert: "Google stopped sharing your calendar with RepresENT.",
    },
    upgrade: {
      title: "Connect again to pick calendars",
      body: "RepresENT now shows only when you're busy, never what the event is, and you can choose which calendars count. Google needs you to agree to that once.",
      button: "Connect Google Calendar",
      alert: null,
    },
  }[google.status];

  return (
    <Card className="relative max-w-md items-start gap-3 px-6">
      <Doodle kind="squiggle" className="h-5 w-28 text-accent" />
      <h2 className="font-hand text-3xl leading-none">{copy.title}</h2>
      {error && (
        <p role="alert" className="w-full rounded-xl border border-destructive px-3 py-2">
          <span className="font-semibold text-destructive">Didn&apos;t connect.</span> Google didn&apos;t share your
          calendar. Try again, and pick the account you sign in with.
        </p>
      )}
      {copy.alert && !error && (
        <p className="w-full rounded-xl border border-destructive px-3 py-2 font-semibold text-destructive">{copy.alert}</p>
      )}
      <p className="text-muted-foreground">{copy.body}</p>
      <ConnectCalendarButton email={google.email} label={copy.button} />
    </Card>
  );
}
