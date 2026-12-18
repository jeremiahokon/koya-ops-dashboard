import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter: drawn for screens, very legible at small sizes, with true tabular figures for KPI columns.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Koya Ops Report",
  description: "Internal leadership dashboard: Sales, Project Delivery and People Ops metrics with AI insights.",
  // Internal, login-protected tool: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
