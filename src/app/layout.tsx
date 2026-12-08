import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "NEZA ENZO · AgencyOS", description: "Agency operations workspace for NEZA ENZO." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}