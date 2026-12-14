import type { Metadata, Viewport } from "next";
import "../globals.css";
import { fontVars } from "../fonts";

export const metadata: Metadata = {
  title: { default: "Admin · Help Care Foundation", template: "%s · HCF Admin" },
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#174B35", width: "device-width", initialScale: 1 };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body className="min-h-svh bg-[#F4F6F3]">{children}</body>
    </html>
  );
}
