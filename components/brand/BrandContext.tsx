"use client";

import React, { createContext, useContext } from "react";
import { DEFAULT_BRAND_CONFIG, type BrandConfig } from "@/lib/brand";

const BrandContext = createContext<BrandConfig>(DEFAULT_BRAND_CONFIG);

export function BrandProvider({
  config,
  children,
}: {
  config?: Partial<BrandConfig>;
  children: React.ReactNode;
}) {
  const merged: BrandConfig = {
    ...DEFAULT_BRAND_CONFIG,
    ...config,
  };
  return <BrandContext.Provider value={merged}>{children}</BrandContext.Provider>;
}

export function useBrand(): BrandConfig {
  return useContext(BrandContext);
}

