import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";

async function DashboardUserBadge() {
  const user = await getCurrentSession();
  if (!user) {
    redirect("/login");
  }
  return (
    <div className="space-y-2.5 mb-3">
      {user.role === "ADMIN" && (
        <Link
          href="/admin"
          className="flex items-center gap-2 rounded-xl border border-[#18A999]/30 bg-[#18A999]/8 px-3 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#18A999]/15"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Admin Console</span>
        </Link>
      )}
      <div className="rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-3">
        <p className="truncate text-xs font-bold text-[#123B50]">{user.name}</p>
        <p className="truncate text-[11px] text-[#718096]">{user.email}</p>
        <Badge variant={user.accountStatus === "ACTIVE" ? "teal" : "amber"} className="mt-2 text-[10px]">
          {user.accountStatus === "ACTIVE" ? "Active Account" : user.accountStatus}
        </Badge>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      userBadge={
        <Suspense
          fallback={
            <div className="mb-3 h-16 animate-pulse rounded-xl border border-[#E5EBEF] bg-[#F7F9FA]" />
          }
        >
          <DashboardUserBadge />
        </Suspense>
      }
    >
      {children}
    </DashboardShell>
  );
}
