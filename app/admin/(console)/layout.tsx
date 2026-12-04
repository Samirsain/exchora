import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/AdminShell";

async function AdminUserBadge() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (session.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <p className="truncate text-xs font-bold text-white">{session.name}</p>
      <p className="truncate text-[11px] text-slate-300">{session.email}</p>
      <p className="mt-1.5 text-[10px] font-semibold text-[#18A999]">
        2FA: {session.twoFactorEnabled ? "Enabled" : "Not Enabled"}
      </p>
    </div>
  );
}

export default function AdminConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminShell
      adminBadge={
        <Suspense
          fallback={
            <div className="h-16 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          }
        >
          <AdminUserBadge />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}
