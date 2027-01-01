import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_NAME } from "@/config/nav";

// Onest: one family drawn for both Latin and Cyrillic. Two files, because next/font
// cannot set unicode-range; the browser falls through to the second per glyph.
const latin = localFont({
  src: "./fonts/onest-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-latin",
  adjustFontFallback: false,
});
const cyrillic = localFont({
  src: "./fonts/onest-cyrillic-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-cyrillic",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Personal AI assistant for life, learning and career: schedule, progress, cooking and work.",
  applicationName: APP_NAME,
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/app-icon.png", sizes: "256x256", type: "image/png" }],
    apple: [{ url: "/app-icon.png", sizes: "256x256", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f1f9" },
    { media: "(prefers-color-scheme: dark)", color: "#14111c" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${latin.variable} ${cyrillic.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
