import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { syncVideos } from "@/server/youtube/sync";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Called once a day by Vercel Cron (vercel.json), which sends CRON_SECRET as a
// bearer token. An unset secret refuses everyone rather than letting them in.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(header), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await syncVideos();
    revalidateTag("groups", { expire: 0 });
    console.log(`Synced ${result.videos} videos and ${result.credits} credits.`);
    if (result.addedGroups.length > 0) console.log(`Added groups: ${result.addedGroups.join(", ")}.`);
    if (result.unmatched.length > 0) console.warn(`Covers with no group: ${result.unmatched.join("; ")}.`);
    return Response.json(result);
  } catch (err) {
    console.error("Video sync failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "Sync failed. See the function logs." }, { status: 500 });
  }
}
