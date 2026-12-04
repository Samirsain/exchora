import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";

async function DashboardUserBadge() {
  const user = await getCurrentSession();
  if (!user) {
    redirect("/login");
  }
  return (
    <div className="mb-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-3">
      <p className="truncate text-xs font-bold text-[#123B50]">{user.name}</p>
      <p className="truncate text-[11px] text-[#718096]">{user.email}</p>
      <Badge variant="teal" className="mt-2 text-[10px]">
        {user.verificationStatus.replace(/_/g, " ")}
      </Badge>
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
