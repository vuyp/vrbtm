import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Instrument_Serif, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { PreferencesProvider } from "@/components/Preferences";
import { PREFERENCES_BOOTSTRAP } from "@/lib/preferences";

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

/**
 * The reading face — loaded because post bodies can be set in it. A serif drawn
 * for running text at small sizes, not the display serif the wordmark uses.
 */
const reading = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-reading-serif",
});

export const metadata: Metadata = {
  title: {
    default: "Verbatim — say it exactly",
    template: "%s · Verbatim",
  },
  description:
    "Verbatim is a text-first social platform for people who choose their words carefully. No noise, no autoplay — just what was actually said.",
  applicationName: "Verbatim",
  openGraph: {
    title: "Verbatim — say it exactly",
    description: "A text-first social platform for people who choose their words carefully.",
    siteName: "Verbatim",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08080a" },
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-density="comfortable"
      data-type="regular"
      data-accent="ember"
      data-face="sans"
      data-motion="full"
      data-counts="on"
      className={`${inter.variable} ${display.variable} ${reading.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh antialiased">
        {/*
          Theme, accent, density, type scale and motion are all resolved here,
          before first paint, so none of them is ever seen being applied.
        */}
        <Script
          id="verbatim-preferences"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOTSTRAP }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-ui focus:font-semibold focus:text-on-accent"
        >
          Skip to content
        </a>
        <PreferencesProvider>
          <ToastProvider>{children}</ToastProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
