import Image from "next/image";
import Link from "next/link";
import { NavLink } from "./nav-link";

// adminLinks sits between Groups and Profile. The layout fills it from the
// session behind <Suspense>, so the rest of the nav stays in the static shell.
export function SiteNav({ adminLinks }: { adminLinks?: React.ReactNode }) {
  return (
    <header className="border-b border-border">
      <nav aria-label="Main" className="mx-auto flex w-full max-w-6xl items-center gap-1 px-4 py-2">
        <Link href="/" className="mr-2 flex min-h-11 items-center" aria-label="RepresENT home">
          <Image src="/logo.svg" alt="" width={32} height={32} priority />
        </Link>
        <NavLink href="/">Dashboard</NavLink>
        <NavLink href="/groups">Groups</NavLink>
        {adminLinks}
        <NavLink href="/profile">Profile</NavLink>
      </nav>
    </header>
  );
}
