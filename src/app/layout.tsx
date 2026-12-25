import type { Metadata, Viewport } from "next";
import { Mukta, Urbanist } from "next/font/google";
import "./globals.css";

const latin = Urbanist({ subsets: ["latin", "latin-ext"], variable: "--latin" });
// Urbanist has no Hindi letters, so names and answers in Hindi use Mukta.
const hindi = Mukta({ weight: ["500", "700"], subsets: ["devanagari"], variable: "--hindi", preload: false });

export const metadata: Metadata = { title: "Know Me First", description: "A dating app where people meet your interests before your face." };
export const viewport: Viewport = { themeColor: "#FFF8EC", colorScheme: "light", interactiveWidget: "resizes-content" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" className={`${latin.variable} ${hindi.variable}`}><body>{children}</body></html>;
}
