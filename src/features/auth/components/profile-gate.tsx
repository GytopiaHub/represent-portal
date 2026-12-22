import { Suspense } from "react";
import { requireSignedIn } from "@/server/auth/session";
import { MyCovers, MyCoversSkeleton } from "./my-covers";
import { ProfileCard } from "./profile-card";

// Signed-out visitors go back to the landing page, where sign-in lives. The
// covers stream in after the card, so it doesn't wait on them.
export async function ProfileGate() {
  const user = await requireSignedIn();
  return (
    <>
      <ProfileCard user={user} />
      {user.status === "approved" && (
        <Suspense fallback={<MyCoversSkeleton />}>
          <MyCovers />
        </Suspense>
      )}
    </>
  );
}
