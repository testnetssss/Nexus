import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "NEXUS Scout — Solana Intelligence",
  description: "Evidence-backed Solana token and wallet intelligence."
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}