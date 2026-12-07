"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon, type NavIconName } from "@/components/brand/nav-icons";
import { cn } from "@/lib/utils";

// Phone: a tab in the bottom bar, icon over a short label.
// Desktop: a row in the sidebar, icon beside the label.
export function NavLink({ href, icon, children }: { href: string; icon: NavIconName; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-13.5 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 text-[11px] font-bold text-[#cfdaf0] transition-colors outline-none hover:text-white focus-visible:ring-[3px] focus-visible:ring-white",
        "md:min-h-11.5 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-full md:px-4 md:text-[15px] md:text-sidebar-foreground",
        active &&
          "bg-accent text-accent-foreground hover:text-accent-foreground md:bg-sidebar-primary md:text-sidebar-primary-foreground md:hover:text-sidebar-primary-foreground",
        // Mustard brush stroke under the label of the current page, as on the banner.
        active &&
          "md:after:absolute md:after:bottom-1.5 md:after:left-12.5 md:after:h-1 md:after:w-14 md:after:-rotate-[1.5deg] md:after:rounded md:after:bg-accent",
      )}
    >
      <NavIcon name={icon} className="size-6 shrink-0 md:size-5.5" />
      <span>{children}</span>
    </Link>
  );
}
