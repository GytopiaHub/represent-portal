import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SiteNav } from "@/components/layout/site-nav";
import { AdminNavLinks } from "@/features/members/components/admin-nav-links";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "RepresENT Portal", template: "%s · RepresENT" },
  description: "Crew portal for RepresENT, a K-pop dance cover crew",
  icons: { icon: "/logo.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("dark h-full antialiased", inter.variable)}>
      <body className="flex min-h-full flex-col">
        <SiteNav
          adminLinks={
            <Suspense fallback={null}>
              <AdminNavLinks />
            </Suspense>
          }
        />
        {children}
      </body>
    </html>
  );
}
