"use client";

import Image from "next/image";
import { BRAND_ASSETS } from "@/lib/brand";
import { cn } from "@/lib/utils";

const SIZE_MAP = {
  xs: { px: 20, cls: "h-5 w-5" },
  sm: { px: 28, cls: "h-7 w-7" },
  md: { px: 36, cls: "h-9 w-9" },
  lg: { px: 48, cls: "h-12 w-12" },
  xl: { px: 64, cls: "h-16 w-16" },
} as const;

export function BrandSymbol({
  size = "md",
  className,
  alt = "Exchora symbol",
}: {
  size?: keyof typeof SIZE_MAP;
  className?: string;
  alt?: string;
}) {
  const spec = SIZE_MAP[size];
  return (
    <Image
      src={BRAND_ASSETS.symbol}
      alt={alt}
      width={spec.px}
      height={spec.px}
      priority={size === "md" || size === "lg"}
      className={cn("shrink-0 select-none object-contain", spec.cls, className)}
    />
  );
}

