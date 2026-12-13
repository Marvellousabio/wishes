import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Send a Season Wish 🎄✨",
  description: "Create a personal, animated Christmas or New Year wish and share it on WhatsApp in 10 seconds. Free.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07150e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* ADS: add the AdSense <Script> here after approval */}
        {children}
        <Analytics />
      </body>
    </html>
  );
}
