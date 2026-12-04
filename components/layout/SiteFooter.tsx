"use client";

import Link from "next/link";
import { Mail, Phone, Clock, ShieldAlert, Download } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useBrand } from "@/components/brand/BrandContext";
import { triggerInstallPromptModal } from "@/components/pwa/PwaInstallPrompt";

export function SiteFooter() {
  const brand = useBrand();

  return (
    <footer className="mt-auto border-t border-[#123B50]/15 bg-[#123B50] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <Link href="/" className="inline-block">
              <BrandLogo variant="light" size="md" />
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              {brand.tagline} Built for transparent USD-to-INR conversion requests,
              quote-locked exchange protection, and independently verified settlement.
            </p>
            <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#18A999]" />
              <span>
                Compliance Notice: Cross-border currency collection and INR payouts are
                executed strictly through authorized financial institutions and regulated
                settlement partners under applicable FEMA, RBI, and AML frameworks.
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#18A999]">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#rates" className="hover:text-white transition-colors">
                  Exchange Rates
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Exchora
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-white transition-colors">
                  Admin Portal
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={triggerInstallPromptModal}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#18A999]" />
                  <span>Install App</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#18A999]">
              Legal &amp; Support
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/legal/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/legal/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/legal/compliance" className="hover:text-white transition-colors">
                  Compliance &amp; AML
                </Link>
              </li>
            </ul>
            <div className="space-y-2 pt-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#18A999]" />
                <span>{brand.supportEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#18A999]" />
                <span>{brand.supportPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-[#18A999]" />
                <span>{brand.supportHours}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 {brand.siteName}. All rights reserved.</p>
          <p>USD → INR Corridor • Quote-Locked &amp; Auditable</p>
        </div>
      </div>
    </footer>
  );
}

