import Image from "next/image";
import Link from "next/link";
import { Doodle } from "@/components/brand/doodle";
import { NavLink } from "./nav-link";

function Wordmark({ className }: { className?: string }) {
  return <span className={className}>RepresENT</span>;
}

// Phone: a top bar with the logo, and the links in a tab bar fixed to the
// bottom of the screen. Desktop: one sticky sidebar with both.
// memberLinks sits between Groups and Profile. The layout fills it from the
// session behind <Suspense>, so the rest of the nav stays in the static shell.
export function SiteNav({ memberLinks }: { memberLinks?: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/20 bg-background md:hidden">
        <Link href="/" className="flex min-h-14 items-center gap-2.5 px-4" aria-label="RepresENT home">
          <Image src="/logo.png" alt="" width={36} height={36} priority className="rounded-full ring-2 ring-white/35" />
          <Wordmark className="font-hand text-[26px] leading-none" />
        </Link>
      </header>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 bg-ink px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgb(11_34_59/0.25)] md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-7 md:overflow-hidden md:bg-sidebar md:px-4 md:py-7 md:shadow-none"
      >
        <Link
          href="/"
          className="hidden flex-col items-start gap-3 rounded-2xl px-2 outline-none focus-visible:ring-[3px] focus-visible:ring-white md:flex"
          aria-label="RepresENT home"
        >
          <Image src="/logo.png" alt="" width={76} height={76} priority className="rounded-full ring-4 ring-white/20" />
          <Wordmark className="font-hand text-[34px] leading-none text-white" />
        </Link>
        <div className="flex gap-1 md:flex-col">
          <NavLink href="/" icon="dashboard">
            Dashboard
          </NavLink>
          <NavLink href="/groups" icon="groups">
            Groups
          </NavLink>
          {memberLinks}
          <NavLink href="/profile" icon="profile">
            Profile
          </NavLink>
        </div>
        <div aria-hidden="true" className="relative mt-auto hidden h-24 text-accent md:block">
          <Doodle kind="squiggle" className="absolute bottom-6 left-2 h-5 w-30" />
          <Doodle kind="heart" className="absolute bottom-14 left-34 size-5 rotate-12" />
        </div>
      </nav>
    </>
  );
}
