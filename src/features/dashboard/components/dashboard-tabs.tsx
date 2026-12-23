"use client";

import { useId, useRef, useState } from "react";
import type { MyCover } from "@/server/youtube/queries";
import { cn } from "@/lib/utils";
import { DashboardHeading } from "./dashboard-heading";
import { MyCovers } from "./my-covers";

const TABS = [
  { key: "channel", label: "RepresENT" },
  { key: "mine", label: "My covers" },
] as const;
type Tab = (typeof TABS)[number]["key"];

// The switch sits on the heading line, and drops below it on phones. The tab is
// held in the browser like the period, and the channel view stays mounted while
// hidden so its period and search survive a switch.
export function DashboardTabs({
  mine,
  nowIso,
  children,
}: {
  mine: MyCover[];
  nowIso: string;
  children: React.ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("channel");
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].key);
    refs.current[next]?.focus();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DashboardHeading />
        <div role="tablist" aria-label="Covers to show" className="inline-flex gap-1 rounded-4xl bg-sidebar p-1">
          {TABS.map((t, i) => (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${t.key}-tab`}
              aria-controls={`${id}-${t.key}`}
              aria-selected={tab === t.key}
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => setTab(t.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "h-11 rounded-4xl px-4.5 text-sm font-extrabold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring",
                tab === t.key ? "bg-card text-ink" : "text-secondary hover:bg-white/10",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id={`${id}-channel`} aria-labelledby={`${id}-channel-tab`} hidden={tab !== "channel"}>
        {children}
      </div>
      <div role="tabpanel" id={`${id}-mine`} aria-labelledby={`${id}-mine-tab`} hidden={tab !== "mine"}>
        {tab === "mine" && <MyCovers covers={mine} nowIso={nowIso} />}
      </div>
    </>
  );
}
