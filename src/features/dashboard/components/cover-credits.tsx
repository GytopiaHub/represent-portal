"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { compareRoles, creditLabel, isDancerRole } from "@/lib/credits";
import type { CoverPerson } from "@/server/youtube/queries";

const FACES = 5;

const GROUPS: { label: string; has: (role: string) => boolean }[] = [
  { label: "Dancers", has: (role) => isDancerRole(role) && role !== "Backup" },
  { label: "Backup", has: (role) => role === "Backup" },
  { label: "Crew", has: (role) => !isDancerRole(role) },
];

// Option C in docs/ui/credits.html: a row of initials that opens the credits
// in place.
export function CoverCredits({ title, people }: { title: string; people: CoverPerson[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const count = `${people.length} ${people.length === 1 ? "person" : "people"}`;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${open ? "Hide" : "Show"} credits for ${title}, ${count}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 cursor-pointer items-center self-start rounded-4xl pr-2 text-sm font-extrabold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span aria-hidden="true" className="flex">
          {people.slice(0, FACES).map((p, i) => (
            <span
              key={i}
              className="-mr-2 flex size-8 items-center justify-center rounded-full border-2 border-background bg-[#d6e0f5] text-xs font-bold text-ink"
            >
              {p.name.charAt(0).toUpperCase()}
            </span>
          ))}
        </span>
        <span className="ml-4">{open ? "Hide credits" : count}</span>
      </button>
      <div
        id={id}
        hidden={!open}
        className="surface rounded-2xl bg-card p-4 text-sm text-card-foreground shadow-[0_5px_0_var(--card-shadow)]"
      >
        {open &&
          GROUPS.map((g) => {
            const lines = people
              .flatMap((p) => p.credits.filter((c) => g.has(c.role)).map((c) => ({ ...c, person: p })))
              .sort((a, b) => compareRoles(a.role, b.role));
            if (lines.length === 0) return null;
            return (
              <section key={g.label} className="not-first:mt-3">
                <h3 className="text-xs font-bold text-muted-foreground">{g.label}</h3>
                <ul>
                  {lines.map((c, i) => (
                    <li key={i} className="flex min-h-8 items-center justify-between gap-3">
                      <CreditName person={c.person} />
                      {g.label !== "Backup" && (
                        <span className="min-w-0 text-right wrap-anywhere text-muted-foreground">{creditLabel(c)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
      </div>
    </div>
  );
}

function CreditName({ person }: { person: CoverPerson }) {
  if (person.personId === null) return <span className="font-bold">{person.name}</span>;
  return (
    <Link
      href={`/members?person=${person.personId}`}
      // A cover can list 15 people, too many pages to load ahead.
      prefetch={false}
      className="rounded-sm py-1.5 font-bold underline outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      {person.name}
    </Link>
  );
}
