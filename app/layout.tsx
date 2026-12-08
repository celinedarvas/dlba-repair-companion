import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DLBA Property Owner Hub",
  description: "Plan your rehab budget, find contractors, and keep your home records together.",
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
    <html lang="en" suppressHydrationWarning>
      <head><script src="/hub-theme.js?v=4"/><link rel="stylesheet" href="/hub-polish.css"/><link rel="stylesheet" href="/legacy/companion-chrome.css?v=unslop-1" /><link rel="stylesheet" href="/legacy/vendor/driver/driver.css" /><link rel="stylesheet" href="/legacy/guided-tour.css?v=tour-directory-preview-7" /><link rel="stylesheet" href="/hub-design.css?v=16"/></head>
      <body className="antialiased"><a className="hub-skip-link" href="#main-content">Skip to main content</a>{children}<footer style={{padding:"20px 24px",borderTop:"1px solid #d6dce0"}}><a href="/privacy/">Privacy &amp; owner portal</a></footer><script type="module" src="/owner-hub-navigation.mjs?v=4" /><script type="module" src="/legacy/guided-tour.mjs?v=tour-directory-preview-7" /></body>
    </html>
  );
}
