"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Coins,
  FileSpreadsheet,
  Users,
  CreditCard,
  Landmark,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { logoutAndRedirect } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/exchange-rates", label: "Exchange Rates", icon: Coins },
  { href: "/admin/requests", label: "Exchange Requests", icon: FileSpreadsheet },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/payouts", label: "Payouts", icon: Landmark },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/settings", label: "Settings & Brand", icon: Settings },
];

function AdminMobileQuickBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin Mobile Quick Navigation"
      className="flex gap-1.5 overflow-x-auto border-b border-[#E5EBEF] bg-white px-4 py-2 lg:hidden"
    >
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              active
                ? "border-[#123B50] bg-[#123B50] text-white"
                : "border-[#E5EBEF] bg-[#F7F9FA] text-[#718096]"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#18A999] text-white font-semibold"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AdminShell({
  adminBadge,
  children,
}: {
  adminBadge?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logoutAndRedirect("/admin/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F7F9FA]">
      {/* Dark Navy Admin Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#123B50] text-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <Link href="/admin">
            <BrandLogo variant="light" size="sm" priority />
          </Link>
          <Badge variant="teal" label="ADMIN" />
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Admin Navigation">
          <Suspense fallback={null}>
            <AdminNavLinks />
          </Suspense>
        </nav>

        <div className="space-y-3 border-t border-white/10 p-4">
          {adminBadge}
          <Button
            variant="secondary"
            size="sm"
            width="100%"
            isLoading={loggingOut}
            onClick={handleLogout}
            icon={<LogOut className="h-4 w-4" />}
            label={loggingOut ? "Signing out..." : "Sign Out"}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-[#123B50] p-4 text-white">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
              <BrandLogo variant="light" size="sm" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              <Suspense fallback={null}>
                <AdminNavLinks onNavigate={() => setOpen(false)} />
              </Suspense>
            </nav>
            <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
              {adminBadge}
              <Button
                variant="secondary"
                size="lg"
                width="100%"
                isLoading={loggingOut}
                onClick={handleLogout}
                label={loggingOut ? "Signing out..." : "Sign Out"}
              />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5EBEF] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <IconButton
                variant="secondary"
                size="md"
                label="Open admin menu"
                onClick={() => setOpen(true)}
                icon={<Menu className="h-5 w-5" />}
              />
            </div>
            <div className="lg:hidden">
              <BrandLogo variant="primary" size="sm" />
            </div>
            <span className="hidden text-sm font-bold text-[#123B50] lg:inline">
              Exchora Administration &amp; Settlement Control
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              href="/"
              variant="secondary"
              size="sm"
              endContent={<ExternalLink className="h-3.5 w-3.5" />}
              label="Public Site"
            />
          </div>
        </header>

        <Suspense fallback={null}>
          <AdminMobileQuickBar />
        </Suspense>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
