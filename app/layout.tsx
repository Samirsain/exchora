import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { BRAND_ASSETS } from "@/lib/brand";
import { BrandProvider } from "@/components/brand/BrandContext";
import { getCachedPlatformSettings } from "@/lib/db/cached";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Exchora — USD to INR Currency Exchange Platform",
    template: "%s | Exchora",
  },
  description:
    "Your Dollars. Your Rupees. Simplified. Calculate your exchange instantly, lock your conversion rate, and track verified payouts with complete transparency.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  icons: {
    icon: [{ url: BRAND_ASSETS.favicon, type: "image/svg+xml" }],
    shortcut: BRAND_ASSETS.favicon,
  },
  openGraph: {
    title: "Exchora — Your Dollars. Your Rupees. Simplified.",
    description:
      "Transparent admin-controlled USD to INR exchange rates, quote-locked requests, and auditable INR payouts.",
    url: "/",
    siteName: "Exchora",
    images: [
      {
        url: BRAND_ASSETS.ogImage,
        width: 1200,
        height: 630,
        alt: "Exchora USD to INR Currency Exchange Platform",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Exchora — USD to INR Currency Exchange",
    description: "Your Dollars. Your Rupees. Simplified.",
    images: [BRAND_ASSETS.ogImage],
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getCachedPlatformSettings();

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${jakarta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F9FA] text-[#172B3A]">
        <BrandProvider
          config={{
            siteName: settings.siteName,
            tagline: settings.tagline,
            supportEmail: settings.supportEmail,
            supportPhone: settings.supportPhone,
            supportHours: settings.supportHours,
            logoUrl: settings.logoUrl,
            logoDarkUrl: settings.logoDarkUrl,
            logoLightUrl: settings.logoLightUrl,
            faviconUrl: settings.faviconUrl,
          }}
        >
          {children}
        </BrandProvider>
      </body>
    </html>
  );
}
