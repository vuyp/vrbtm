import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-display-serif",
});

export const metadata: Metadata = {
  title: {
    default: "Verbatim — social media for people who write",
    template: "%s · Verbatim",
  },
  description:
    "Verbatim is a text-first social network. 500 characters, threaded conversations, quotes that carry their original, and a feed that is honest about how it was ordered.",
  applicationName: "Verbatim",
  openGraph: {
    title: "Verbatim — social media for people who write",
    description: "A text-first social network with 500-character posts and threaded conversations.",
    siteName: "Verbatim",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Resolve the theme before first paint so there is never a flash of the wrong
 * palette. Kept deliberately tiny and dependency-free.
 */
const THEME_BOOTSTRAP = `(function(){try{
var s=localStorage.getItem('verbatim-theme');
var t=s||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
document.documentElement.dataset.theme=t;
}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${display.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh antialiased">
        <Script
          id="verbatim-theme"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:btn focus:btn-primary focus:fixed focus:top-3 focus:left-3 focus:z-[100]"
        >
          Skip to content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
