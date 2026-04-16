import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DFU Agent — Diabetic Foot Ulcer Detection",
  description:
    "AI-powered diabetic foot ulcer analysis and severity assessment assistant",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={inter.className}
        style={{ height: "100dvh", display: "flex", flexDirection: "column" }}
      >
        {children}
      </body>
    </html>
  );
}
