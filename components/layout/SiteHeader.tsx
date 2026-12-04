"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LayoutDashboard, ShieldCheck, LogOut, Menu, X } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { BrandLogo } from "@/components/brand/BrandLogo";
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
              <Button
                href="/admin"
                variant="primary"
                size="sm"
                icon={<ShieldCheck className="h-4 w-4" />}
                label="Admin Console"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                isLoading={loggingOut}
                onClick={handleLogout}
                icon={<LogOut className="h-4 w-4" />}
                label={loggingOut ? "Signing out..." : "Sign Out"}
              />
            </>
          ) : userRole === "CUSTOMER" ? (
            <>
              <Button
                href="/dashboard"
                variant="primary"
                size="sm"
                icon={<LayoutDashboard className="h-4 w-4" />}
                label="Dashboard"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                isLoading={loggingOut}
                onClick={handleLogout}
                icon={<LogOut className="h-4 w-4" />}
                label={loggingOut ? "Signing out..." : "Sign Out"}
              />
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm" label="Login" />
              <Button
                href="/register"
                variant="primary"
                size="sm"
                endContent={<ArrowRight className="h-3.5 w-3.5" />}
                label="Get Started"
              />
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {userRole === "ADMIN" ? (
            <Button href="/admin" variant="primary" size="sm" label="Admin" />
          ) : userRole === "CUSTOMER" ? (
            <Button href="/dashboard" variant="primary" size="sm" label="Dashboard" />
          ) : (
            <Button href="/register" variant="primary" size="sm" label="Get Started" />
          )}
          <IconButton
            variant="secondary"
            size="md"
            label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            icon={mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          />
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
                    <Button
                      href={userRole === "ADMIN" ? "/admin" : "/dashboard"}
                      variant="primary"
                      size="lg"
                      width="100%"
                      label="Go to Dashboard"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      width="100%"
                      isLoading={loggingOut}
                      onClick={handleLogout}
                      label={loggingOut ? "Signing out..." : "Sign Out"}
                    />
                  </>
                ) : (
                  <>
                    <Button href="/login" variant="secondary" size="lg" width="100%" label="Login" />
                    <Button href="/register" variant="primary" size="lg" width="100%" label="Get Started" />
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
