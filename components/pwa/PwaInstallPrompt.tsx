"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Download, MoreVertical, PlusSquare, Share, X } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Divider } from "@astryxdesign/core/Divider";
import { BrandSymbol } from "@/components/brand/BrandSymbol";
import { cn } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "exchora_pwa_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const OPEN_INSTALL_PROMPT_EVENT = "exchora:open-install-prompt";

export function triggerInstallPromptModal(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_INSTALL_PROMPT_EVENT));
  }
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    nav.standalone === true
  );
}

function isIosSafariBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && !isOtherIosBrowser;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px)").matches;
}

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function PwaInstallPrompt() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }

    if (isStandaloneMode()) {
      return;
    }

    const ios = isIosSafariBrowser();
    let fallbackTimer: number | null = null;
    const suppressed = wasRecentlyDismissed();

    const revealPopup = () => {
      setIsIos(ios);
      setVisible(true);
    };

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);
      setShowGuide(false);
      if (!suppressed) {
        window.setTimeout(revealPopup, 1200);
      }
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setDeferredPrompt(null);
    };

    const handleManualOpen = () => {
      if (isStandaloneMode()) return;
      revealPopup();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener(OPEN_INSTALL_PROMPT_EVENT, handleManualOpen);

    if (!suppressed && (ios || isMobileViewport())) {
      fallbackTimer = window.setTimeout(revealPopup, 1800);
    }

    return () => {
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener(OPEN_INSTALL_PROMPT_EVENT, handleManualOpen);
    };
  }, []);

  if (installed || pathname.startsWith("/admin")) {
    return null;
  }

  function handleDismiss() {
    setVisible(false);
    setShowGuide(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
          setVisible(false);
        }
        setDeferredPrompt(null);
      } finally {
        setInstalling(false);
      }
      return;
    }

    setShowGuide((prev) => !prev);
  }

  const isDashboardMobileOffset = pathname.startsWith("/dashboard");

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Install Exchora app"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className={cn(
            "fixed inset-x-3 z-50 mx-auto max-w-sm sm:inset-x-auto sm:right-5 sm:w-[364px]",
            isDashboardMobileOffset ? "bottom-20 lg:bottom-5" : "bottom-4 sm:bottom-5"
          )}
        >
          <Card width="100%" padding={3} elevation="high">
            <Stack gap={2}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <HStack gap={2} vAlign="center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EBEF] bg-[#F7F9FA]">
                    <BrandSymbol size="sm" />
                  </div>
                  <Stack gap={0}>
                    <HStack gap={1.5} vAlign="center">
                      <Text size="sm" weight="bold" color="primary">
                        Exchora App
                      </Text>
                      <StatusDot variant="success" isPulsing label="Installable web app ready" />
                    </HStack>
                    <Text type="supporting" size="xsm" color="secondary">
                      Instant USD→INR quotes &amp; alerts
                    </Text>
                  </Stack>
                </HStack>

                <HStack gap={1} vAlign="center">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    isLoading={installing}
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={handleInstallClick}
                    label={installing ? "Adding..." : showGuide ? "Got it" : "Install"}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    label="Dismiss install popup"
                    tooltip="Dismiss"
                    onClick={handleDismiss}
                    icon={<X className="h-4 w-4" />}
                  />
                </HStack>
              </HStack>

              <AnimatePresence>
                {showGuide && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <Stack gap={2}>
                      <Divider />
                      {isIos ? (
                        <HStack gap={3} vAlign="center" wrap="wrap">
                          <HStack gap={1} vAlign="center">
                            <Share className="h-3.5 w-3.5 text-[#18A999]" />
                            <Text type="supporting" size="xsm" color="secondary">
                              1. Tap Share
                            </Text>
                          </HStack>
                          <HStack gap={1} vAlign="center">
                            <PlusSquare className="h-3.5 w-3.5 text-[#18A999]" />
                            <Text type="supporting" size="xsm" color="secondary">
                              2. Add to Home Screen
                            </Text>
                          </HStack>
                        </HStack>
                      ) : (
                        <HStack gap={1.5} vAlign="center">
                          <MoreVertical className="h-3.5 w-3.5 shrink-0 text-[#18A999]" />
                          <Text type="supporting" size="xsm" color="secondary">
                            Tap browser menu (⋮) and choose &ldquo;Install app&rdquo; or
                            &ldquo;Add to Home screen&rdquo;.
                          </Text>
                        </HStack>
                      )}
                    </Stack>
                  </motion.div>
                )}
              </AnimatePresence>
            </Stack>
          </Card>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
