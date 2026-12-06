import type { Metadata } from "next";
import { Pixelify_Sans, Space_Mono } from "next/font/google";
import "./globals.css";

const pixelifySans = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "DocGrove — Compress PDF Files Without the Hassle",
  description:
    "Smaller PDFs today. More document tools coming soon. Real PyMuPDF + Ghostscript PDF compression with automatic temporary file deletion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pixelifySans.variable} ${spaceMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-sage text-ink font-sans">
        {children}
      </body>
    </html>
  );
}
