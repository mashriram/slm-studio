import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SLM Studio Operations",
  description: "Next-gen Orchestration for Custom Fine-Tuned Local Models",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.className} antialiased bg-black text-white min-h-screen flex selection:bg-indigo-500/30`}
      >
        <Sidebar />
        <main className="flex-1 bg-zinc-950/50 shadow-2xl relative overflow-hidden h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}
