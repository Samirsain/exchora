import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { getPlatformSettingsSafe } from "@/lib/exchange/service";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function SettingsContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to configure platform settings and branding.
        </CardContent>
      </Card>
    );
  }

  const admin = await getCurrentSession();
  if (!admin || admin.role !== "ADMIN") redirect("/admin/login");

  const [settings, activityLogs, adminSessions, supportTickets] = await Promise.all([
    getPlatformSettingsSafe(),
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { admin: { select: { name: true, email: true } } },
    }),
    prisma.userSession.findMany({
      where: { userId: admin.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supportTicket.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <AdminSettingsClient
      settings={settings}
      twoFactorEnabled={admin.twoFactorEnabled}
      adminSessions={adminSessions.map((s) => ({
        id: s.id,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        createdAt: s.createdAt.toISOString(),
      }))}
      activityLogs={activityLogs.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt.toISOString(),
        admin: l.admin,
      }))}
      supportTickets={supportTickets.map((t) => ({
        id: t.id,
        name: t.name,
        email: t.email,
        subject: t.subject,
        message: t.message,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
      }))}
    />
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading platform settings..." />}>
      <SettingsContent />
    </Suspense>
  );
}

