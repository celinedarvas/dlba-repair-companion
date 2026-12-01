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
      <head><link rel="stylesheet" href="/legacy/companion-chrome.css?v=tool-shortcuts-1" /><link rel="stylesheet" href="/legacy/vendor/driver/driver.css" /><link rel="stylesheet" href="/legacy/guided-tour.css?v=tour-directory-preview-6" /></head>
      <body className="antialiased">{children}<script type="module" src="/legacy/guided-tour.mjs?v=tour-directory-preview-6" /></body>
    </html>
  );
}
