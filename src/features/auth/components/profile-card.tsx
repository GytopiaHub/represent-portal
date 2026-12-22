import Image from "next/image";
import { Doodle } from "@/components/brand/doodle";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/roles";
import type { CurrentUser } from "@/server/auth/session";
import { SignOutButton } from "./auth-buttons";

// A slim strip above the covers (option D in docs/ui/profile-v2.html).
export function ProfileCard({ user }: { user: CurrentUser }) {
  return (
    <Card className="flex-row flex-wrap items-center gap-4 px-5">
      {/* Card strips top padding when an <img> is its first child, so keep the avatar wrapped. */}
      <div className="shrink-0">
        {user.image ? (
          // Google profile photos load straight from Google, so skip the optimizer.
          <Image
            src={user.image}
            alt=""
            width={56}
            height={56}
            unoptimized
            referrerPolicy="no-referrer"
            className="size-14 rounded-full bg-muted object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-full bg-muted text-2xl font-extrabold text-foreground"
          >
            {user.name.charAt(0).toUpperCase() || "?"}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 basis-48 flex-col items-start gap-1">
        <h1 className="text-xl font-extrabold tracking-tight">{user.name}</h1>
        <p className="break-all text-muted-foreground">{user.email}</p>
        {user.status === "approved" ? (
          <Badge className="bg-accent text-accent-foreground" aria-label={`Role: ${ROLE_LABELS[user.role]}`}>
            {ROLE_LABELS[user.role]}
          </Badge>
        ) : (
          <Badge variant="outline">No access</Badge>
        )}
      </div>
      {/* Its own slot beside the button, so it never sits over text. */}
      <Doodle kind="rays" className="hidden h-10 w-12 shrink-0 text-accent sm:block" />
      <SignOutButton />
      {user.status !== "approved" && (
        <p className="basis-full text-sm text-muted-foreground">
          This account isn&apos;t on the crew list. If it should be, ask a crew admin for an invite.
        </p>
      )}
    </Card>
  );
}
