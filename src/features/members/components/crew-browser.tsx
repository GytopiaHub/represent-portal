"use client";

import { Dialog } from "@base-ui/react/dialog";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Doodle } from "@/components/brand/doodle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CrewList, CrewState } from "@/lib/crew";
import { isAdminRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { CrewRow, MembersData } from "@/server/members/queries";
import { PersonDetail, PersonForm } from "./person-detail";
import { UnmatchedCredits } from "./unmatched-credits";

const TABS: { id: CrewList; label: string }[] = [
  { id: "members", label: "Members" },
  { id: "past", label: "Past credits" },
];

const STATES: Record<CrewState, { label: string; className: string }> = {
  linked: { label: "Linked", className: "bg-primary text-primary-foreground" },
  invited: { label: "Invited", className: "bg-accent text-accent-foreground" },
  assigned: { label: "Assigned", className: "bg-accent text-accent-foreground" },
  expired: { label: "Invite expired", className: "border-destructive/50 bg-transparent text-destructive" },
  none: { label: "Not invited", className: "border-dashed border-[#8ea5c8] bg-transparent text-muted-foreground" },
};

// Matches Tailwind's lg, where the sidebar leaves room for two columns.
const WIDE = "(min-width: 64rem)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

// Option E in docs/ui/members-v2.html: pick someone in the list, manage them
// in a panel beside it, or in a sheet on narrower screens.
export function CrewBrowser({
  people,
  unlinked,
  videos,
  unmatched,
  initial,
}: MembersData & { initial?: CrewRow }) {
  const [tab, setTab] = useState<CrewList>(initial?.list ?? "members");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(initial?.id ?? null);
  const [adding, setAdding] = useState(false);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);

  const term = search.trim().toLowerCase().replace(/^@/, "");
  const inTab = people.filter((p) => p.list === tab);
  const shown = inTab.filter((p) => p.name.toLowerCase().includes(term) || p.instagram?.includes(term));
  const picked = shown.find((p) => p.id === selectedId) ?? null;
  // The panel always shows someone; the sheet only opens when asked.
  const selected = wide ? (picked ?? shown[0] ?? null) : picked;

  return (
    <div className="flex flex-col gap-4">
      {unlinked.length > 0 && (
        <div className="rounded-2xl bg-card px-4 py-3 text-sm text-card-foreground">
          <p className="font-bold">Not linked to anyone yet</p>
          <p className="text-muted-foreground">
            These accounts can use the portal. Enter their email on the right person to link them.
          </p>
          <ul className="mt-1">
            {unlinked.map((u) => (
              <li key={u.id} className="break-words">
                {u.name} ({u.email})
              </li>
            ))}
          </ul>
        </div>
      )}

      {unmatched.length > 0 && <UnmatchedCredits unmatched={unmatched} people={people} videos={videos} />}

      <div className="flex flex-wrap-reverse items-end justify-between gap-x-4 gap-y-3 border-b border-border">
        <div role="tablist" aria-label="Crew lists" className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls="crew-panel"
              onClick={() => {
                setTab(t.id);
                setSelectedId(null);
              }}
              className={cn(
                "-mb-px flex min-h-11 items-center gap-2 border-b-3 border-transparent px-3 text-sm font-bold transition-colors hover:border-white/40 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none",
                tab === t.id && "border-accent font-extrabold hover:border-accent",
              )}
            >
              {t.label}
              <span>{people.filter((p) => p.list === t.id).length}</span>
            </button>
          ))}
        </div>
        <Button
          className="mb-2 h-11 bg-accent px-5 font-extrabold text-accent-foreground hover:bg-accent/85"
          onClick={() => setAdding(true)}
        >
          Add person
        </Button>
      </div>

      <div id="crew-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-4">
        {tab === "past" && (
          <p className="text-sm">
            People credited on the channel who aren&apos;t in the crew. They can&apos;t use the portal.
          </p>
        )}
        <Input
          type="search"
          aria-label="Search by name or Instagram"
          placeholder="Search name or Instagram"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11 rounded-xl px-4"
        />
        {/* Even on small laptops, where 45% would squash the panel. */}
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
          <div className="overflow-hidden rounded-2xl bg-card text-card-foreground shadow-[0_6px_0_var(--card-shadow)]">
            {shown.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">
                {term ? "Nobody matches that search." : tab === "members" ? "No members yet. Add someone to start." : "Nobody here."}
              </p>
            ) : (
              <ul>
                {shown.map((p) => (
                  <li key={p.id} className="border-b border-border last:border-b-0">
                    <button
                      type="button"
                      aria-current={selected?.id === p.id ? "true" : undefined}
                      aria-haspopup={wide ? undefined : "dialog"}
                      onClick={() => setSelectedId(p.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                        selected?.id === p.id && "bg-muted",
                      )}
                    >
                      <Person person={p} />
                      {(p.list === "members" || p.state === "linked") && <StateBadge state={p.state} />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {wide && selected && (
            <aside
              aria-label={`Manage ${selected.name}`}
              className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-2xl bg-card p-5 text-card-foreground shadow-[0_6px_0_var(--card-shadow)]"
            >
              {/* Keyed so a half-typed email never carries over to someone else. */}
              <PersonDetail
                key={selected.id}
                person={selected}
                people={people}
                videos={videos}
                heading={<Person person={selected} as="h2" />}
              />
            </aside>
          )}
        </div>
      </div>

      <Sheet open={!wide && selected !== null} onClose={() => setSelectedId(null)}>
        {selected && (
          <PersonDetail
            key={selected.id}
            person={selected}
            people={people}
            videos={videos}
            heading={<Person person={selected} as={Dialog.Title} />}
            close={
              <Dialog.Close
                aria-label="Close"
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-input bg-white outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m3 3 10 10M13 3 3 13" />
                </svg>
              </Dialog.Close>
            }
          />
        )}
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add person">
        <PersonForm
          person={null}
          onDone={() => {
            setAdding(false);
            setTab("members");
          }}
        />
      </Sheet>
    </div>
  );
}

// With no title, the content supplies its own Dialog.Title and close button.
function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-[#0b223b]/55 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="surface fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] max-w-xl overflow-y-auto rounded-t-3xl bg-card px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-card-foreground outline-none transition-transform data-ending-style:translate-y-full data-starting-style:translate-y-full md:px-6">
          <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-input" />
          {title && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <Dialog.Title className="min-w-0 font-hand text-3xl leading-none break-words">{title}</Dialog.Title>
              <Dialog.Close render={<Button type="button" variant="outline" className="h-11 px-4 font-bold" />}>
                Close
              </Dialog.Close>
            </div>
          )}
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function StateBadge({ state }: { state: CrewState }) {
  const { label, className } = STATES[state];
  return <Badge className={cn("h-6 px-2.5 font-bold", className)}>{label}</Badge>;
}

// Someone moved to Past credits keeps their role but has no access, so they
// aren't shown as an admin.
const isAdmin = (person: CrewRow) =>
  person.list === "members" && person.account !== null && isAdminRole(person.account.role);

// Rows cut long names short. As a heading, the name wraps so it can be read in full.
function Person({ person, as: Name = "p" }: { person: CrewRow; as?: "p" | "h2" | typeof Dialog.Title }) {
  const inRow = Name === "p";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar person={person} />
      <div className="min-w-0">
        <div className={cn("flex items-center gap-x-2", !inRow && "flex-wrap")}>
          <Name className={cn("font-bold", inRow ? "truncate" : "min-w-0 wrap-anywhere")}>
            {person.name}
            {person.isViewer && <span className="font-normal text-muted-foreground"> (you)</span>}
          </Name>
          {/* Navy, because mustard already means Invited. */}
          {isAdmin(person) && <Badge className="bg-ink font-extrabold text-white">Admin</Badge>}
        </div>
        <p className={cn("text-sm text-muted-foreground", inRow ? "truncate" : "wrap-anywhere")}>
          {person.instagram ? `@${person.instagram}` : "No Instagram"}
        </p>
        {!inRow && person.oldHandles.length > 0 && (
          <p className="text-sm wrap-anywhere text-muted-foreground">
            Also {person.oldHandles.map((h) => `@${h}`).join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}

function Avatar({ person }: { person: CrewRow }) {
  if (!isAdmin(person)) return <Photo person={person} />;
  return (
    <div className="relative shrink-0 rounded-full ring-3 ring-accent">
      <Photo person={person} />
      <Doodle kind="crown" className="absolute -top-2.5 -right-2 w-6 rotate-16 fill-accent text-ink" />
    </div>
  );
}

function Photo({ person }: { person: CrewRow }) {
  if (person.account?.image) {
    // Google profile photos load straight from Google, so skip the optimizer.
    return (
      <Image
        src={person.account.image}
        alt=""
        width={40}
        height={40}
        unoptimized
        referrerPolicy="no-referrer"
        className="size-10 shrink-0 rounded-full bg-muted object-cover"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#d6e0f5] font-bold text-foreground"
    >
      {person.name.charAt(0).toUpperCase()}
    </div>
  );
}
