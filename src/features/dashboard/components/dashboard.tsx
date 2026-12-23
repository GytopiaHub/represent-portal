import { DoodleCluster } from "@/components/brand/doodle";
import { Card } from "@/components/ui/card";
import { getChannelData } from "@/server/youtube/queries";
import { daysSince, formatCompact } from "@/lib/channel-stats";
import { ChannelExplorer } from "./channel-explorer";
import { DashboardHeading } from "./dashboard-heading";
import { DashboardTabs } from "./dashboard-tabs";
import { LocalTime } from "./local-time";
import { SyncButton } from "./sync-button";

export async function Dashboard() {
  const data = await getChannelData();
  if (!data.ok) {
    return (
      <>
        <DashboardHeading />
        <Card className="px-6" role="alert">
        <p className="font-medium">Channel data is unavailable</p>
        <p className="text-sm text-muted-foreground">{data.message}</p>
        {data.isAdmin && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SyncButton />
          </div>
        )}
        </Card>
      </>
    );
  }

  const { channel, covers, mine, syncedAt, now, isAdmin } = data;
  // Measured from now, because the last sync can be a day old.
  const latest = covers[0];
  const sinceLast = latest ? daysSince(latest.publishedAt, new Date(now)) : null;
  const lastCover =
    sinceLast === null
      ? "No covers yet"
      : sinceLast === 0
        ? "Last cover today"
        : `Last cover ${sinceLast} day${sinceLast === 1 ? "" : "s"} ago`;

  const view = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-xs font-semibold">
          {channel.title} ({channel.handle}) · Updated <LocalTime iso={syncedAt} />
        </p>
        {isAdmin && <SyncButton />}
      </div>
      {/* The doodles take their own slot beside the subscriber count, so they
          never sit over text at any width. */}
      <section aria-label="Channel totals" className="flex flex-wrap items-end gap-x-7 gap-y-3">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold">Subscribers</p>
          <p className="text-6xl leading-none font-extrabold tracking-tight md:text-7xl">
            {channel.subscribers ? channel.subscribers.toLocaleString("en") : "Hidden"}
          </p>
        </div>
        <DoodleCluster className="order-2 ml-auto self-center md:order-3" />
        <p className="order-3 flex basis-full flex-wrap gap-x-5 gap-y-1 text-sm font-semibold md:order-2 md:basis-auto">
          <span>{formatCompact(channel.views)} channel views</span>
          <span>
            {covers.length.toLocaleString("en")} cover{covers.length === 1 ? "" : "s"}
          </span>
          <span>{lastCover}</span>
        </p>
      </section>
      <ChannelExplorer covers={covers} nowIso={now} />
    </div>
  );
  // Only people on the crew list get the My covers tab.
  if (!mine) {
    return (
      <>
        <DashboardHeading />
        {view}
      </>
    );
  }
  return (
    <DashboardTabs mine={mine} nowIso={now}>
      {view}
    </DashboardTabs>
  );
}
