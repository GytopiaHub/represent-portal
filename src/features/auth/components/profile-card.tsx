import Image from "next/image";
import { Doodle } from "@/components/brand/doodle";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/roles";
import type { CurrentUser } from "@/server/auth/session";
import { SignOutButton } from "./auth-buttons";

export function ProfileCard({ user }: { user: CurrentUser }) {
  return (
    <Card className="relative w-full max-w-sm items-center gap-3 px-6 text-center">
      <Doodle kind="rays" className="absolute top-4 right-7 h-10 w-12 text-accent" />
      {/* Card strips top padding when an <img> is its first child, so keep the avatar wrapped. */}
      <div>
        {user.image ? (
          // Google profile photos load straight from Google, so skip the optimizer.
          <Image
            src={user.image}
            alt=""
            width={88}
            height={88}
            unoptimized
            referrerPolicy="no-referrer"
            className="size-22 rounded-full bg-muted object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-22 items-center justify-center rounded-full bg-muted text-3xl font-extrabold text-foreground"
          >
            {user.name.charAt(0).toUpperCase() || "?"}
          </div>
        )}
      </div>
      <h1 className="text-xl font-extrabold tracking-tight">{user.name}</h1>
      <p className="break-all text-muted-foreground">{user.email}</p>
      {user.status === "approved" ? (
        <Badge className="bg-accent text-accent-foreground" aria-label={`Role: ${ROLE_LABELS[user.role]}`}>
          {ROLE_LABELS[user.role]}
        </Badge>
      ) : (
        <>
          <Badge variant="outline">No access</Badge>
          <p className="text-sm text-muted-foreground">
            This account isn&apos;t on the crew list. If it should be, ask a crew admin for an invite.
          </p>
        </>
      )}
      <div className="mt-2">
        <SignOutButton />
      </div>
    </Card>
  );
}
