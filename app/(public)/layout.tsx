import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth/session";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

async function HeaderWithSession() {
  const session = await getCurrentSession();
  return <SiteHeader userRole={session?.role ?? null} />;
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FA]">
      <Suspense fallback={<SiteHeader userRole={null} />}>
        <HeaderWithSession />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

