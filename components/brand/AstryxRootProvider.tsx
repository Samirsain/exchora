"use client";

import type { ReactNode } from "react";
import NextLink from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider, type LinkComponentType } from "@astryxdesign/core/Link";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import { defineTheme } from "@astryxdesign/core/theme";

const exchoraRuntimeTheme = defineTheme({
  name: "exchora",
  extends: themes[defaultThemeSlug],
  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: {
      family: "var(--font-manrope)",
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    heading: {
      family: "var(--font-jakarta)",
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      weights: { 3: "bold", 4: "bold" },
    },
  },
  tokens: {
    "--color-background-body": ["#F7F9FA", "#0B2638"],
    "--color-background-surface": ["#FFFFFF", "#102E40"],
    "--color-background-card": ["#FFFFFF", "#123B50"],
    "--color-accent": ["#123B50", "#18A999"],
    "--color-accent-muted": ["rgba(24, 169, 153, 0.14)", "rgba(24, 169, 153, 0.25)"],
    "--color-on-accent": ["#FFFFFF", "#FFFFFF"],
    "--color-text-primary": ["#123B50", "#F7F9FA"],
    "--color-text-secondary": ["#526273", "#CBD5E1"],
    "--color-text-accent": ["#0F766E", "#5CE1D1"],
    "--color-icon-accent": ["#18A999", "#5CE1D1"],
    "--color-border": ["#E5EBEF", "rgba(255, 255, 255, 0.14)"],
    "--color-border-control": ["#CBD5E1", "rgba(255, 255, 255, 0.22)"],
  },
});

export function AstryxRootProvider({ children }: { children: ReactNode }) {
  return (
    <Theme theme={exchoraRuntimeTheme} mode="light">
      <LinkProvider component={NextLink as LinkComponentType}>{children}</LinkProvider>
    </Theme>
  );
}

