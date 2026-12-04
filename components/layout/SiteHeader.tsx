"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  ArrowRight,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Loader2,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { logoutAndRedirect } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/#rates", label: "Exchange Rates" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function DesktopNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href.replace("/#", "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "text-sm font-medium transition-colors hover:text-[#123B50]",
              active ? "text-[#123B50] font-semibold" : "text-[#718096]"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function SiteHeader({
  userRole,
}: {
  userRole?: "CUSTOMER" | "ADMIN" | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logoutAndRedirect("/");
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5EBEF] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center focus:outline-none">
          <BrandLogo variant="primary" size="md" priority />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main Navigation">
          <Suspense fallback={null}>
            <DesktopNavLinks />
          </Suspense>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {userRole === "ADMIN" ? (
            <>
              <Button asChild size="sm">
                <Link href="/admin">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={loggingOut}
                onClick={handleLogout}
              >
                {loggingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                {loggingOut ? "Signing out..." : "Sign Out"}
              </Button>
            </>
          ) : userRole === "CUSTOMER" ? (
            <>
              <Button asChild size="sm">
                <Link href="/dashboard">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={loggingOut}
                onClick={handleLogout}
              >
                {loggingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                {loggingOut ? "Signing out..." : "Sign Out"}
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild variant="accent" size="sm">
                <Link href="/register">
                  Get Started
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {userRole === "ADMIN" ? (
            <Button asChild size="sm" className="h-9 px-3 text-xs">
              <Link href="/admin">Admin</Link>
            </Button>
          ) : userRole === "CUSTOMER" ? (
            <Button asChild size="sm" className="h-9 px-3 text-xs">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <Button asChild variant="accent" size="sm" className="h-9 px-3 text-xs">
              <Link href="/register">Get Started</Link>
            </Button>
          )}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EBEF] text-[#172B3A]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="border-t border-[#E5EBEF] bg-white px-4 py-4 shadow-lg md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3.5 py-2 text-sm font-semibold text-[#172B3A] hover:bg-[#F7F9FA]"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex flex-col gap-2.5 border-t border-[#E5EBEF] pt-3">
                {userRole ? (
                  <>
                    <Button asChild size="lg" className="w-full">
                      <Link href={userRole === "ADMIN" ? "/admin" : "/dashboard"}>
                        Go to Dashboard
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      className="w-full"
                      disabled={loggingOut}
                      onClick={handleLogout}
                    >
                      {loggingOut ? "Signing out..." : "Sign Out"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="outline" size="lg" className="w-full">
                      <Link href="/login">Login</Link>
                    </Button>
                    <Button asChild variant="accent" size="lg" className="w-full">
                      <Link href="/register">Get Started</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
