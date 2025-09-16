import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Splitrust - Collateralized Trading Demo",
  description: "Secure, transparent demo trading platform with collateralized positions. Demo only - no real funds.",
  keywords: "trading, demo, collateral, blockchain, DeFi, splitrust",
  authors: [{ name: "Splitrust Team" }],
  viewport: "width=device-width, initial-scale=1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="min-h-screen bg-charcoal">
          <Navbar />
          <main className="relative">
            {children}
          </main>
          
          {/* Demo Warning Banner */}
          <div className="fixed bottom-0 left-0 right-0 bg-gold text-charcoal px-4 py-2 text-center text-sm font-medium z-40">
            <span className="font-bold">DEMO MODE</span> — No real funds. For demonstration and feedback only.
          </div>
        </div>
      </body>
    </html>
  );
}
