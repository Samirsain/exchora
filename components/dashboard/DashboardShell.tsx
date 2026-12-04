"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ListOrdered,
  UserCheck,
  Bell,
  LogOut,
  Loader2,
  Menu,
  X,
  ShieldCheck,
  CheckCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { logoutAndRedirect } from "@/lib/auth/client";
import { cn, formatDateTime } from "@/lib/utils";

interface NavLink {
  href: string;
  label: string;
  icon: "overview" | "exchange" | "transactions" | "profile";
}

const CUSTOMER_NAV: NavLink[] = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/dashboard/exchange", label: "New Exchange", icon: "exchange" },
  { href: "/dashboard/transactions", label: "My Requests", icon: "transactions" },
  { href: "/dashboard/profile", label: "Profile & Security", icon: "profile" },
];

function MobileBottomNav() {
  const pathname = usePathname();
  const items = [
    { href: "/dashboard", label: "Home", icon: "overview" as const },
    { href: "/dashboard/exchange", label: "Exchange", icon: "exchange" as const },
    { href: "/dashboard/transactions", label: "Requests", icon: "transactions" as const },
    { href: "/dashboard/profile", label: "Profile", icon: "profile" as const },
  ];
  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5EBEF] bg-white/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1.5">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors",
                active ? "text-[#123B50]" : "text-[#718096] hover:text-[#123B50]"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                  active ? "bg-[#18A999]/15 text-[#0F766E]" : ""
                )}
              >
                {renderNavIcon(item.icon)}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function renderNavIcon(icon: NavLink["icon"]) {
  switch (icon) {
    case "overview":
      return <LayoutDashboard className="h-4 w-4" />;
    case "exchange":
      return <ArrowLeftRight className="h-4 w-4" />;
    case "transactions":
      return <ListOrdered className="h-4 w-4" />;
    case "profile":
      return <UserCheck className="h-4 w-4" />;
  }
}

function CustomerNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {CUSTOMER_NAV.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#123B50] text-white font-semibold"
                : "text-[#718096] hover:bg-[#F7F9FA] hover:text-[#123B50]"
            )}
          >
            {renderNavIcon(item.icon)}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  relatedRequestId: string | null;
  createdAt: string;
}

function NotificationBell() {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!ignore && json?.ok) {
          setNotifications(json.data.notifications || []);
          setUnreadCount(json.data.unreadCount || 0);
        }
      })
      .catch(() => null);
    return () => {
      ignore = true;
    };
  }, [pathname]);

  async function handleMarkAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.ok) {
        setNotifications(json.data.notifications || []);
        setUnreadCount(json.data.unreadCount || 0);
      }
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setNotifOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5EBEF] bg-white text-[#172B3A] hover:bg-[#F7F9FA] cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#18A999] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {notifOpen && (
        <div className="fixed inset-x-4 top-18 z-50 rounded-2xl border border-[#E5EBEF] bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="mb-3 flex items-center justify-between border-b border-[#E5EBEF] pb-2">
            <span className="text-sm font-bold text-[#123B50]">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#18A999] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#718096]">
                No notifications yet.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "rounded-xl border p-3 text-xs",
                    n.isRead
                      ? "border-[#E5EBEF] bg-white"
                      : "border-[#18A999]/30 bg-[#18A999]/5"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#123B50]">{n.title}</p>
                    <span className="shrink-0 text-[10px] text-[#718096]">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-[#718096]">{n.message}</p>
                  {n.relatedRequestId && (
                    <Link
                      href={`/dashboard/transactions/${n.relatedRequestId}`}
                      onClick={() => setNotifOpen(false)}
                      className="mt-1.5 inline-block font-semibold text-[#18A999] hover:underline"
                    >
                      View Transaction →
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({
  userBadge,
  isAdmin = false,
  children,
}: {
  userBadge?: React.ReactNode;
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logoutAndRedirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F7F9FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5EBEF] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#E5EBEF] px-6">
          <Link href="/">
            <BrandLogo variant="primary" size="sm" priority />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Customer Sidebar">
          <Suspense fallback={null}>
            <CustomerNavLinks />
          </Suspense>

          {isAdmin && (
            <Link
              href="/admin"
              className="mt-4 flex items-center gap-3 rounded-xl border border-[#18A999]/30 bg-[#18A999]/8 px-3.5 py-2.5 text-sm font-semibold text-[#0F766E] hover:bg-[#18A999]/15"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>

        <div className="border-t border-[#E5EBEF] p-4">
          {userBadge}
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start text-[#718096]"
            disabled={loggingOut}
            onClick={handleLogout}
          >
            {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            {loggingOut ? "Signing out..." : "Sign Out"}
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/45"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-white p-4 shadow-xl"
            >
              <div className="mb-5 flex items-center justify-between border-b border-[#E5EBEF] pb-4">
                <BrandLogo variant="primary" size="sm" />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#718096]"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1">
                <Suspense fallback={null}>
                  <CustomerNavLinks onNavigate={() => setSidebarOpen(false)} />
                </Suspense>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setSidebarOpen(false)}
                    className="mt-3 flex items-center gap-3 rounded-xl border border-[#18A999]/30 bg-[#18A999]/8 px-3.5 py-2.5 text-sm font-semibold text-[#0F766E]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Admin Console</span>
                  </Link>
                )}
              </nav>
              <div className="mt-4 border-t border-[#E5EBEF] pt-4">
                {userBadge}
                <Button variant="outline" size="lg" className="w-full" disabled={loggingOut} onClick={handleLogout}>
                  {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                  {loggingOut ? "Signing out..." : "Sign Out"}
                </Button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5EBEF] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EBEF] text-[#172B3A] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo variant="primary" size="sm" />
            </div>
            <span className="hidden text-sm font-semibold text-[#123B50] lg:inline">
              Customer Workspace
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button asChild variant="accent" size="sm" className="h-9 px-3 text-xs sm:h-9 sm:px-4 sm:text-sm">
              <Link href="/dashboard/exchange">New Exchange</Link>
            </Button>

            <Suspense fallback={<div className="h-9 w-9 rounded-lg border border-[#E5EBEF]" />}>
              <NotificationBell />
            </Suspense>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8">{children}</main>
      </div>

      <Suspense fallback={null}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
