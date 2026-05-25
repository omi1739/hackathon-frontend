import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CreatorHub - Team Collaboration Platform",
  description: "Operating system for content creator teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
