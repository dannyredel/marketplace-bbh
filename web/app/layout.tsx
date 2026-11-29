import type { Metadata } from "next";
import { Suspense } from "react";
import { Manrope, Newsreader } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MarketChrome } from "@/components/market-chrome";
import { BackgroundArt, BackgroundLayer } from "@/components/background-art";
import "./globals.css";

const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], style: ["normal", "italic"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mecenas · Commission a Berlin maker", template: "%s · Mecenas" },
  description: "Commission an original piece from an independent Berlin artist or maker.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${newsreader.variable} ${manrope.variable} h-full antialiased`}>
      <head>
        {/* Icon font used by the Stitch designs */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="relative isolate flex min-h-full flex-col">
        <Suspense fallback={<BackgroundLayer />}>
          <BackgroundArt />
        </Suspense>
        <Suspense fallback={null}>
          <MarketChrome><SiteHeader /></MarketChrome>
        </Suspense>
        <div className="flex flex-1 flex-col">{children}</div>
        <Suspense fallback={null}>
          <MarketChrome><SiteFooter /></MarketChrome>
        </Suspense>
      </body>
    </html>
  );
}
