import type { Metadata, Viewport } from "next";
import { Gaegu, Nunito } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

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
      <body className="min-h-full">{children}</body>
    </html>
  );
}
