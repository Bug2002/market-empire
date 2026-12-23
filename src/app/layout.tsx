import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Market Empire — Ahmedabad to Billionaire Lifestyle",
  description:
    "Trade global markets, build AI trading agents, invest in startups, mine Bitcoin, build companies, fall in love and build a billionaire life — starting from a rented room in Ahmedabad.",
  manifest: "/manifest.webmanifest",
  applicationName: "Market Empire",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Market Empire",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#070b12",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-emerald-400/30">{children}</body>
    </html>
  );
}
