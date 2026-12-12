import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Mini-CRM — orders, dashboard & AI insights",
  description: "Demo: Next.js + Supabase + Claude. Track orders, import from Excel/CSV and ask AI about your business data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
