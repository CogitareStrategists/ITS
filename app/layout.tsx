import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Equivalent Fractions Tutor",
  description: "ICSE Grade 6 intelligent mathematics tutor pilot"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
