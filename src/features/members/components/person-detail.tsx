"use client";

import { useId, useState } from "react";
import { ActionMenu, type MenuAction } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INVITE_DAYS } from "@/lib/crew";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  cancelInvite,
  createInvite,
  mergePerson,
  moveToMembers,
  moveToPast,
  renewInvite,
  savePerson,
  setRole,
  unlinkAccount,
} from "@/server/members/actions";
import type { CrewRow, MembersData } from "@/server/members/queries";
import { PersonSelect } from "./person-select";
import { PersonVideos } from "./person-videos";
import { useAction } from "./use-action";

const FIELD = "h-11 rounded-xl border-2 border-border bg-white px-3";
const ACTION = "h-11 px-4 font-bold";

type Run = ReturnType<typeof useAction>["run"];
type SectionProps = { person: CrewRow; pending: boolean; run: Run };

type Mode = "edit" | "unlink" | "cancel" | "move" | "merge" | null;

// heading is the photo and name, and close is the phone sheet's close button.
// The menu sits between them.
export function PersonDetail({
  person,
  people,
  videos,
  heading,
  close,
}: {
  person: CrewRow;
  people: CrewRow[];
  videos: MembersData["videos"];
  heading: React.ReactNode;
  close?: React.ReactNode;
}) {
  const { pending, error, run } = useAction();
  const [mode, setMode] = useState<Mode>(null);
  const done = () => setMode(null);
  const isMember = person.list === "members";
  const hasInvite = isMember && person.state !== "none" && person.state !== "linked";
  const accountId = person.account?.id;
  const move = () => run(() => moveToPast(person.id), done);

  const actions: MenuAction[] = [{ label: "Edit details", onSelect: () => setMode("edit") }];
  if (person.state === "invited") {
    actions.push({ label: "New link", onSelect: () => run(() => renewInvite(person.id), done) });
  }
  if (hasInvite) {
    const label = person.state === "assigned" ? "Remove email" : "Cancel invite";
    actions.push({ label, danger: true, onSelect: () => setMode("cancel") });
  }
  // The server refuses to unlink or move your own row, so don't offer either.
  if (accountId && !person.isViewer) {
    actions.push({ label: "Unlink account", danger: true, onSelect: () => setMode("unlink") });
  }
  // The server refuses to merge away an account or an invite.
  if (person.state === "none") actions.push({ label: "Merge into another person", onSelect: () => setMode("merge") });
  if (isMember && !person.isViewer) {
    // Nothing is lost when they have no account or invite, so it doesn't ask.
    const onSelect = () => (person.state === "none" ? move() : setMode("move"));
    actions.push({ label: "Move to past credits", danger: true, onSelect });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{heading}</div>
        {mode !== "edit" && <ActionMenu aria-label={`More for ${person.name}`} actions={actions} disabled={pending} />}
        {close}
      </div>

      {mode === "edit" ? (
        <PersonForm person={person} onDone={done} onCancel={done} />
      ) : (
        <>
          {person.state === "linked" && <Account person={person} pending={pending} run={run} />}
          {isMember && person.state === "none" && <InviteForm person={person} pending={pending} run={run} />}
          {/* Keyed so "Copied" doesn't stay up after the link changes. */}
          {hasInvite && <Invite key={person.inviteUrl} person={person} pending={pending} run={run} />}
          {!isMember && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                {person.state === "linked"
                  ? "Moving them to Members gives their account access again."
                  : "Move them to Members before you invite them."}
              </p>
              <Button
                className={cn(ACTION, "self-start")}
                disabled={pending}
                onClick={() => run(() => moveToMembers(person.id))}
              >
                Move to members
              </Button>
            </div>
          )}
        </>
      )}

      {mode === "unlink" && accountId && (
        <Confirm
          label="Confirm unlink"
          message={
            isMember
              ? `${person.email} will be signed out and lose access. ${person.name} stays on the list and can be invited again.`
              : `${person.email} will no longer be linked to ${person.name}.`
          }
          action="Unlink"
          cancel="Keep linked"
          pending={pending}
          onConfirm={() => run(() => unlinkAccount(person.id, accountId), done)}
          onCancel={done}
        />
      )}
      {mode === "cancel" && (
        <Confirm
          label="Confirm cancel"
          message={
            person.state === "assigned"
              ? `${person.email} won't be linked to ${person.name} when they log in.`
              : `The link for ${person.email} will stop working.`
          }
          action={person.state === "assigned" ? "Remove email" : "Cancel invite"}
          cancel={person.state === "assigned" ? "Keep email" : "Keep invite"}
          pending={pending}
          onConfirm={() => run(() => cancelInvite(person.id), done)}
          onCancel={done}
        />
      )}
      {mode === "move" && (
        <Confirm
          label="Confirm move"
          message={
            person.state === "linked"
              ? `${person.name} will be signed out and lose access to the portal.`
              : `${person.name}'s invite will be cancelled.`
          }
          action="Move"
          cancel="Keep in members"
          pending={pending}
          onConfirm={move}
          onCancel={done}
        />
      )}
      {mode === "merge" && (
        <MergeForm person={person} people={people} pending={pending} run={run} onCancel={done} />
      )}
      {error && mode !== "edit" && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      {mode !== "edit" && person.oldHandles.length > 0 && (
        <p className="text-sm wrap-anywhere">
          <span className="text-muted-foreground">Also credited as: </span>
          {person.oldHandles.map((h) => `@${h}`).join(", ")}
        </p>
      )}
      {mode !== "edit" && <PersonVideos person={person} videos={videos} />}
    </div>
  );
}

function MergeForm({
  person,
  people,
  pending,
  run,
  onCancel,
}: SectionProps & { people: CrewRow[]; onCancel: () => void }) {
  const [intoId, setIntoId] = useState<number | null>(null);
  const into = people.find((p) => p.id === intoId);
  return (
    <div role="group" aria-label="Merge" className="flex w-full flex-col gap-2 rounded-xl bg-muted p-3">
      <p className="text-sm font-semibold">
        Use this when the same person is listed twice. Who is {person.name}
        {person.instagram && ` (@${person.instagram})`} really?
      </p>
      <PersonSelect
        aria-label="Merge into"
        people={people.filter((p) => p.id !== person.id)}
        likelyName={person.name}
        value={intoId}
        onChange={setIntoId}
      />
      {into && (
        <p role="status" className="text-sm wrap-anywhere">
          This entry&apos;s videos move to {into.name}
          {into.instagram && ` (@${into.instagram})`} and this entry is deleted. You can&apos;t undo it.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="destructive"
          className={ACTION}
          disabled={pending || !into}
          onClick={() => into && run(() => mergePerson(person.id, into.id), onCancel)}
        >
          Merge
        </Button>
        <Button variant="outline" className={ACTION} disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Account({ person, pending, run }: SectionProps) {
  const account = person.account;
  if (!account) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm break-words">
        <span className="text-muted-foreground">Google account: </span>
        {person.email}
      </p>
      {/* setRole refuses changes to your own role, so don't offer a control for it. */}
      {person.list === "members" && !person.isViewer && (
          <div
            role="group"
            aria-label={`Role for ${person.name}`}
            className="flex self-start rounded-4xl border border-input p-0.5"
          >
            {ASSIGNABLE_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={account.role === r}
                disabled={pending || account.role === r}
                onClick={() => run(() => setRole(account.id, r))}
                className={cn(
                  "h-10 rounded-4xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default",
                  account.role === r && "bg-primary text-primary-foreground",
                  pending && "opacity-50",
                )}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
        )}
    </div>
  );
}

function Confirm({
  label,
  message,
  action,
  cancel,
  pending,
  onConfirm,
  onCancel,
}: {
  label: string;
  message: string;
  action: string;
  cancel: string;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full flex-col gap-2 rounded-xl bg-muted p-3">
      {/* Read out when it appears, because focus goes back to the menu button. */}
      <p role="alert" className="text-sm font-semibold wrap-anywhere">
        {message}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" className={ACTION} disabled={pending} onClick={onConfirm}>
          {action}
        </Button>
        <Button variant="outline" className={ACTION} disabled={pending} onClick={onCancel}>
          {cancel}
        </Button>
      </div>
    </div>
  );
}

function InviteForm({ person, pending, run }: SectionProps) {
  const id = useId();
  const [email, setEmail] = useState("");
  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createInvite(person.id, email));
      }}
    >
      <label htmlFor={id} className="text-sm font-bold">
        Their Google email
      </label>
      <Input
        id={id}
        type="email"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-describedby={`${id}-hint`}
        className={FIELD}
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        You&apos;ll get a link to send them. Only this Google account can use it, within {INVITE_DAYS} days.
      </p>
      <Button type="submit" className={cn(ACTION, "self-start")} disabled={pending || email.trim() === ""}>
        Create invite link
      </Button>
    </form>
  );
}

function Invite({ person, pending, run }: SectionProps) {
  const id = useId();
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const url = person.inviteUrl;

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
    } catch {
      // Clipboard access can be blocked; the field below still has the link.
      setCopied("no");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm break-words">
        <span className="text-muted-foreground">{person.state === "assigned" ? "Assigned to: " : "Invited: "}</span>
        {person.email}
      </p>
      {person.state === "assigned" && (
        <p className="text-sm text-muted-foreground">Links the first time they log in. No invite needed.</p>
      )}
      {person.state === "expired" && (
        <p className="text-sm text-muted-foreground">This invite ran out. Make a new link to send them.</p>
      )}
      {url && (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm font-bold">
              Invite link
            </label>
            <Input id={id} readOnly value={url} onFocus={(e) => e.target.select()} className={FIELD} />
          </div>
          {person.inviteExpiresAt && (
            <p className="text-sm text-muted-foreground">
              Works until{" "}
              {person.inviteExpiresAt.toLocaleDateString("en-SG", {
                day: "numeric",
                month: "long",
                timeZone: "Asia/Singapore",
              })}
              .
            </p>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {url && (
          <Button className={ACTION} onClick={copy}>
            Copy link
          </Button>
        )}
        {person.state === "expired" && (
          <Button className={ACTION} disabled={pending} onClick={() => run(() => renewInvite(person.id))}>
            New link
          </Button>
        )}
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">
        {copied === "yes" && "Copied. Send it to them."}
        {copied === "no" && "Couldn't copy. Select the link above and copy it."}
      </p>
    </div>
  );
}

// person is null when adding someone new.
export function PersonForm({
  person,
  onDone,
  onCancel,
}: {
  person: CrewRow | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const { pending, error, run } = useAction();
  const [name, setName] = useState(person?.name ?? "");
  const [instagram, setInstagram] = useState(person?.instagram ?? "");
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => savePerson(person?.id ?? null, { name, instagram }), onDone);
      }}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-name`} className="text-sm font-bold">
          Name
        </label>
        <Input id={`${id}-name`} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-instagram`} className="text-sm font-bold">
          Instagram
        </label>
        <Input
          id={`${id}-instagram`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={instagram}
          onChange={(e) => setInstagram(e.target.value)}
          aria-describedby={`${id}-hint`}
          className={FIELD}
        />
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          Leave empty if they don&apos;t have one.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className={ACTION} disabled={pending || name.trim() === ""}>
          {person ? "Save" : "Add to members"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" className={ACTION} disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
