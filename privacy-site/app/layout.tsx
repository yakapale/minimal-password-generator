import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Minimal Password Generator — Privacy Policy",
  description: "Privacy policy for the Minimal Password Generator extension for Microsoft Edge and Google Chrome.",
  icons: { icon: "/icon.png", shortcut: "/icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
