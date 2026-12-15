import type { Metadata } from "next";
import { Inter, Urbanist } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const urbanist = Urbanist({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-urbanist", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Visitor Portal | Coditas", template: "%s | Visitor Portal" },
  description: "Interview visitor management - scheduling, security check-in/out and photo ID capture.",
  icons: { icon: "https://coditas-brand-assets.web.app/logos/safi-gradient-transparent.png" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${urbanist.variable}`}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
