import { Suspense } from "react";
import { SiteNav } from "@/components/layout/site-nav";
import { MemberNavLinks } from "@/components/layout/member-nav-links";

// Everything in the portal needs an approved account. src/proxy.ts turns away
// visitors with no session cookie, and each page's data checks the session
// itself (SEC-1).
export default function PortalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-full md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:items-start">
      <SiteNav
        memberLinks={
          <Suspense fallback={null}>
            <MemberNavLinks />
          </Suspense>
        }
      />
      {/* Bottom padding keeps the last row clear of the phone tab bar. */}
      <div className="flex min-h-dvh flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</div>
    </div>
  );
}
