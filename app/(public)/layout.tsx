import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth/session";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BrandLogo } from "@/components/brand/BrandLogo";

async function HeaderWithSession() {
  const session = await getCurrentSession();
  return <SiteHeader userRole={session?.role ?? null} />;
}

function HeaderSkeleton() {
  return (
    <div className="sticky top-0 z-40 h-16 w-full border-b border-[#E5EBEF] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo variant="primary" size="md" priority />
        <div className="h-9 w-24 animate-pulse rounded-lg bg-[#F7F9FA]" />
      </div>
    </div>
  );
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FA]">
      <Suspense fallback={<HeaderSkeleton />}>
        <HeaderWithSession />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

