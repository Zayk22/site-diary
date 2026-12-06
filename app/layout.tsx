import type { Metadata, Viewport } from "next";
import "./globals.css";
import { OfflineSupport } from "@/components/OfflineSupport";

export const metadata: Metadata = {
  title: "Site Diary",
  description:
    "A simple daily site log for supervisors. Works on your phone. Everything stays on this device.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#141414",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col">
        <OfflineSupport />
        {children}
      </body>
    </html>
  );
}
