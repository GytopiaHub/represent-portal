"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { syncVideos } from "./sync";

// Reachable by direct POST, so it checks the caller itself.
export async function syncNow(): Promise<
  { ok: true; unmatched: string[]; wikiReachable: boolean } | { ok: false; message: string }
> {
  await requireAdmin();
  let result: Awaited<ReturnType<typeof syncVideos>>;
  try {
    result = await syncVideos();
  } catch (err) {
    console.error("Video sync failed:", err instanceof Error ? err.message : err);
    return { ok: false, message: "Couldn't sync from YouTube. Nothing was changed. Try again in a few minutes." };
  }
  updateTag("groups");
  refresh();
  return { ok: true, unmatched: result.unmatched, wikiReachable: result.wikiReachable };
}
