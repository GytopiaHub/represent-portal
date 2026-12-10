import { DoodleCluster } from "@/components/brand/doodle";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { getChannelData } from "@/server/youtube/queries";
import { daysSince, formatCompact } from "@/lib/channel-stats";
import { ChannelExplorer } from "./channel-explorer";
import { LocalTime } from "./local-time";

export async function Dashboard() {
  // The figures are public on YouTube, but the dashboard is for the crew.
  await requireUser();
  const data = await getChannelData();
  if (!data.ok) {
    return (
      <Card className="px-6" role="alert">
        <p className="font-medium">Channel data is unavailable</p>
        <p className="text-sm text-muted-foreground">{data.message}</p>
      </Card>
    );
  }

  const { channel, covers, fetchedAt } = data;
  // Measured from the fetch time so the figures match the cached data.
  const latest = covers[0];
  const sinceLast = latest ? daysSince(latest.publishedAt, new Date(fetchedAt)) : null;
  const lastCover =
    sinceLast === null
      ? "No covers yet"
      : sinceLast === 0
        ? "Last cover today"
        : `Last cover ${sinceLast} day${sinceLast === 1 ? "" : "s"} ago`;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-semibold">
        {channel.title} ({channel.handle}) · Updated <LocalTime iso={fetchedAt} />
      </p>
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
      <ChannelExplorer covers={covers} fetchedAt={fetchedAt} />
    </div>
  );
}
