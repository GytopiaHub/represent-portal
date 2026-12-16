"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { MemberRow, MembersData } from "@/server/members/queries";
import { approveMember, rejectRequest, setRole, type ActionResult } from "@/server/members/actions";

type Tab = "members" | "requests";

export function MembersTabs({ viewerId, requests, members }: MembersData) {
  const [tab, setTab] = useState<Tab>("members");
  const tabs: { id: Tab; label: string; count: React.ReactNode }[] = [
    { id: "members", label: "Members", count: <span>{members.length}</span> },
    {
      id: "requests",
      label: "Requests",
      count:
        requests.length > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">
            {requests.length}
          </span>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Members" className="flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px flex min-h-11 items-center gap-2 border-b-3 border-transparent px-3 text-sm font-bold transition-colors hover:border-white/40 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none",
              tab === t.id && "border-accent font-extrabold hover:border-accent",
            )}
          >
            {t.label}
            {t.count}
          </button>
        ))}
      </div>

      <div
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="rounded-2xl bg-card text-card-foreground shadow-[0_6px_0_var(--card-shadow)]"
      >
        {tab === "members" ? (
          members.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              No members yet. People you approve show up here.
            </p>
          ) : (
            <ul>
              {members.map((m) => (
                <MemberItem key={m.id} member={m} isViewer={m.id === viewerId} />
              ))}
            </ul>
          )
        ) : requests.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            No requests right now. New sign-ins show up here.
          </p>
        ) : (
          <ul>
            {requests.map((m) => (
              <RequestItem key={m.id} member={m} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// Runs a server action and keeps its error next to the row it came from.
function useRowAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  return { pending, error, run };
}

function MemberItem({ member, isViewer }: { member: MemberRow; isViewer: boolean }) {
  const { pending, error, run } = useRowAction();
  // setRole refuses changes to your own role, so don't offer a control for it.
  if (isViewer) {
    return (
      <Row member={member} isViewer error={null}>
        <Badge variant="outline" aria-label={`Role: ${ROLE_LABELS[member.role]}`}>
          {ROLE_LABELS[member.role]}
        </Badge>
      </Row>
    );
  }
  return (
    <Row member={member} error={error}>
      <div role="group" aria-label={`Role for ${member.name}`} className="flex rounded-4xl border border-border p-0.5">
        {ASSIGNABLE_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={member.role === r}
            disabled={pending || member.role === r}
            onClick={() => run(() => setRole(member.id, r))}
            className={cn(
              "h-8 rounded-4xl px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default",
              member.role === r && "bg-primary text-primary-foreground",
              pending && "opacity-50",
            )}
          >
            {ROLE_LABELS[r]}
          </button>
        ))}
      </div>
    </Row>
  );
}

function RequestItem({ member }: { member: MemberRow }) {
  const { pending, error, run } = useRowAction();
  return (
    <Row member={member} error={error}>
      <div className="flex gap-2">
        <Button variant="destructive" size="sm" disabled={pending} onClick={() => run(() => rejectRequest(member.id))}>
          Reject
        </Button>
        <Button size="sm" disabled={pending} onClick={() => run(() => approveMember(member.id))}>
          Approve
        </Button>
      </div>
    </Row>
  );
}

function Row({
  member,
  isViewer = false,
  error,
  children,
}: {
  member: MemberRow;
  isViewer?: boolean;
  error: string | null;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3 last:border-b-0">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar member={member} />
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {member.name}
            {isViewer && <span className="font-normal text-muted-foreground"> (you)</span>}
          </p>
          <p className="truncate text-sm text-muted-foreground">{member.email}</p>
        </div>
      </div>
      {children}
      {error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}

function Avatar({ member }: { member: MemberRow }) {
  if (member.image) {
    // Google profile photos load straight from Google, so skip the optimizer.
    return (
      <Image
        src={member.image}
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
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground"
    >
      {member.name.charAt(0).toUpperCase() || "?"}
    </div>
  );
}
