"use client";

import Image from "next/image";
import { BRAND_ASSETS, BRAND_DIMENSIONS } from "@/lib/brand";
import { useBrand } from "@/components/brand/BrandContext";
import { cn } from "@/lib/utils";

export type BrandLogoVariant = "primary" | "dark" | "light" | "monochrome";

const HEIGHT_CLASS = {
  sm: "h-7 w-auto",
  md: "h-8 w-auto",
  lg: "h-10 w-auto",
  xl: "h-12 w-auto",
} as const;

export function BrandLogo({
  variant = "primary",
  size = "md",
  className,
  priority = false,
}: {
  variant?: BrandLogoVariant;
  size?: keyof typeof HEIGHT_CLASS;
  className?: string;
  priority?: boolean;
}) {
  const brand = useBrand();

  const src =
    variant === "light"
      ? brand.logoLightUrl || BRAND_ASSETS.logoLight
      : variant === "dark"
        ? brand.logoDarkUrl || BRAND_ASSETS.logoDark
        : variant === "monochrome"
          ? BRAND_ASSETS.logoMonochrome
          : brand.logoUrl || BRAND_ASSETS.logoPrimary;

  return (
    <span className={cn("inline-flex items-center select-none", className)}>
      <Image
        src={src}
        alt={brand.siteName}
        width={BRAND_DIMENSIONS.lockupWidth}
        height={BRAND_DIMENSIONS.lockupHeight}
        priority={priority}
        className={cn("object-contain", HEIGHT_CLASS[size])}
      />
    </span>
  );
}

