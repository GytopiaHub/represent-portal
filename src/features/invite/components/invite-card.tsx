import Link from "next/link";
import { Doodle } from "@/components/brand/doodle";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SignInButton } from "@/features/auth/components/auth-buttons";
import { cn } from "@/lib/utils";
import { getInvite } from "@/server/members/invites";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
};

const CARD = "relative w-full max-w-sm items-center gap-3 px-6 text-center";
const TITLE = "font-hand text-4xl leading-none";
const BUTTON = "w-full bg-accent font-extrabold text-accent-foreground hover:bg-accent/85";

export async function InviteCard({ params, searchParams }: Props) {
  const [{ token }, { error }] = await Promise.all([params, searchParams]);
  const invite = await getInvite(token);
  if (!invite) {
    return (
      <Card className={CARD}>
        <h1 className={TITLE}>This link doesn&apos;t work</h1>
        <p>It may have run out, been replaced or already been used. If you&apos;ve joined, log in as usual.</p>
        <p className="text-sm text-muted-foreground">Otherwise ask a crew admin for a new link.</p>
        <Link href="/" className={cn(buttonVariants(), BUTTON, "mt-2 h-11")}>
          Go to the home page
        </Link>
      </Card>
    );
  }
  return (
    <Card className={CARD}>
      <Doodle kind="rays" className="absolute top-4 right-7 h-10 w-12 text-accent" />
      <div
        aria-hidden="true"
        className="flex size-22 items-center justify-center rounded-full bg-accent text-3xl font-extrabold text-accent-foreground"
      >
        {invite.name.charAt(0).toUpperCase()}
      </div>
      <h1 className={TITLE}>Join the crew</h1>
      <p>You&apos;re invited to the RepresENT portal as</p>
      <div>
        <p className="text-xl font-extrabold break-words">{invite.name}</p>
        {invite.instagram && <p className="text-muted-foreground">@{invite.instagram}</p>}
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error === "not_invited"
            ? `That Google account isn't the one invited. Use ${invite.emailHint}.`
            : "Sign-in didn't work. Try again."}
        </p>
      )}
      <div className="mt-2 w-full">
        <SignInButton className={BUTTON} label="Accept with Google" errorPath={`/invite/${token}`} />
      </div>
      <p className="text-sm text-muted-foreground">
        Use the Google account {invite.emailHint}. Accepting doesn&apos;t share your calendar.
      </p>
    </Card>
  );
}
