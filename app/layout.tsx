import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Contractor Hub",
  description: "Prepare your contractor call, describe a repair, and keep your notes.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="/legacy/companion-chrome.css?v=tool-shortcuts-1" /></head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
