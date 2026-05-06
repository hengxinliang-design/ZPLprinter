import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZPL Generator Demo",
  description: "Dynamic ZPL label generation with Labelary API",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
