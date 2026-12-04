export const BRAND_COLORS = {
  primaryNavy: "#123B50",
  primaryNavyDeep: "#0D374F",
  tealAccent: "#18A999",
  tealAccentDeep: "#189E91",
  background: "#F7F9FA",
  surface: "#FFFFFF",
  textPrimary: "#172B3A",
  textMuted: "#718096",
  border: "#E5EBEF",
} as const;

export const BRAND_ASSETS = {
  logoPrimary: "/brand/logo.svg",
  logoDark: "/brand/logo-dark.svg",
  logoLight: "/brand/logo-light.svg",
  logoMonochrome: "/brand/logo-monochrome.svg",
  symbol: "/brand/symbol.svg",
  favicon: "/brand/favicon.svg",
  logoPng: "/brand/logo.png",
  ogImage: "/brand/og-image.png",
} as const;

export interface BrandConfig {
  siteName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  logoUrl: string;
  logoDarkUrl: string;
  logoLightUrl: string;
  faviconUrl: string;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  siteName: "Exchora",
  tagline: "Your Dollars. Your Rupees. Simplified.",
  supportEmail: "support@exchora.com",
  supportPhone: "+1 (800) 555-0194",
  supportHours: "Mon–Sat, 9:00 AM – 8:00 PM IST",
  logoUrl: BRAND_ASSETS.logoPrimary,
  logoDarkUrl: BRAND_ASSETS.logoDark,
  logoLightUrl: BRAND_ASSETS.logoLight,
  faviconUrl: BRAND_ASSETS.favicon,
};

export const BRAND_DIMENSIONS = {
  lockupWidth: 419,
  lockupHeight: 120,
  symbolSize: 104,
  ogWidth: 1200,
  ogHeight: 630,
} as const;

