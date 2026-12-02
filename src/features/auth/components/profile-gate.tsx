import { getCurrentUser } from "@/server/auth/session";
import { LoginCard } from "./login-card";
import { ProfileCard } from "./profile-card";

// Sign-in lives on /profile so the Profile tab stays marked whether or not
// someone is signed in.
export async function ProfileGate({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const user = await getCurrentUser();
  return user ? <ProfileCard user={user} /> : <LoginCard searchParams={searchParams} />;
}
