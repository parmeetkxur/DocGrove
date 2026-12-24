import type { Metadata } from "next";
import { Pixelify_Sans, Space_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-context";
import { DocGrovePostHogProvider } from "@/components/posthog-provider";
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

const THEME_INIT_SCRIPT = `
(function() {
  try {
    localStorage.removeItem('docgrove-theme');
    var saved = sessionStorage.getItem('docgrove-theme');
    var hour = new Date().getHours();
    var byTime = (hour >= 19 || hour < 6) ? 'dark' : 'light';
    var theme = (saved === 'dark' || saved === 'light') ? saved : byTime;
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${pixelifySans.variable} ${spaceMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-sage text-ink font-sans">
        <DocGrovePostHogProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </DocGrovePostHogProvider>
      </body>
    </html>
  );
}
