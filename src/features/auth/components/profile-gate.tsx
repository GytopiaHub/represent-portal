import { requireSignedIn } from "@/server/auth/session";
import { ProfileCard } from "./profile-card";

// Signed-out visitors go back to the landing page, where sign-in lives.
export async function ProfileGate() {
  const user = await requireSignedIn();
  return <ProfileCard user={user} />;
}
