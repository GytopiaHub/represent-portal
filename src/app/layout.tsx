import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Gaegu, Nunito } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SiteNav } from "@/components/layout/site-nav";
import { AdminNavLinks } from "@/features/members/components/admin-nav-links";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-sans" });
// Hand lettering for headings and the wordmark, like the channel banner.
// Not a variable font, so the weight has to be named.
const gaegu = Gaegu({ subsets: ["latin"], weight: "700", variable: "--font-hand" });

export const metadata: Metadata = {
  title: { default: "RepresENT Portal", template: "%s · RepresENT" },
  description: "Crew portal for RepresENT, a K-pop dance cover crew",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export const viewport: Viewport = {
  themeColor: "#2578bc",
  colorScheme: "light",
  // Lets the phone tab bar pad itself clear of the home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("h-full antialiased", nunito.variable, gaegu.variable)}>
      <body className="min-h-full md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:items-start">
        <SiteNav
          adminLinks={
            <Suspense fallback={null}>
              <AdminNavLinks />
            </Suspense>
          }
        />
        {/* Bottom padding keeps the last row clear of the phone tab bar. */}
        <div className="flex min-h-dvh flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</div>
      </body>
    </html>
  );
}
