import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { appearanceConfig, siteConfig } from "@/config/site";
import { LivingBackground } from "@/components/living-background";
import { LiquidGlassFilters } from "@/components/ui/liquid-glass-filters";
import { AppProviders } from "@/components/providers/app-providers";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The theme script may set data-theme on <html> before React hydrates; that difference is expected.
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Before first paint: put back the reader's light/dark choice (lib/theme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <LivingBackground pack={appearanceConfig.livingBackground} />
        <LiquidGlassFilters />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
