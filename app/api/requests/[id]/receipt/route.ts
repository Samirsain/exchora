import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { REQUEST_STATUS_LABELS } from "@/lib/auth/permissions";
import { handleApiError, jsonError, requireDatabaseOrThrow } from "@/lib/api/http";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireDatabaseOrThrow();
    const session = await requireAuth();
    const { id } = await params;

    const record = await prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        payments: { where: { verificationStatus: "VERIFIED" }, take: 1 },
        payouts: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    if (!record) {
      return jsonError("Request not found.", 404);
    }
    if (session.role !== "ADMIN" && record.userId !== session.id) {
      return jsonError("Forbidden", 403, "FORBIDDEN");
    }

    const url = new URL(request.url);
    if (url.searchParams.get("format") === "json") {
      return NextResponse.json({ receipt: record });
    }

    const payout = record.payouts[0];
    const payment = record.payments[0];
    const beneficiary = (record.beneficiarySnapshot || {}) as Record<string, string | null>;

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Exchora Receipt - ${escapeHtml(record.referenceCode)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #F7F9FA; color: #172B3A; padding: 32px; margin: 0; }
  .sheet { max-width: 720px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5EBEF; border-radius: 16px; padding: 36px; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E5EBEF; padding-bottom: 20px; margin-bottom: 24px; }
  .brand { font-size: 24px; font-weight: 800; color: #123B50; display: flex; align-items: center; gap: 10px; }
  .badge { background: #E6F7F5; color: #0F766E; border: 1px solid #B2E7E0; border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 700; }
  h1 { font-size: 18px; color: #123B50; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  td { padding: 10px 0; border-bottom: 1px solid #E5EBEF; font-size: 14px; }
  td:last-child { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
  .total td { border-top: 2px solid #123B50; border-bottom: none; font-size: 16px; font-weight: 700; color: #123B50; padding-top: 14px; }
  .footer { font-size: 12px; color: #718096; margin-top: 24px; padding-top: 16px; border-top: 1px solid #E5EBEF; }
  @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <img src="/brand/symbol.svg" alt="Exchora" width="32" height="32"/>
        <span>Exchora</span>
      </div>
      <span class="badge">${escapeHtml(REQUEST_STATUS_LABELS[record.status])}</span>
    </div>
    <h1>Transaction Receipt — ${escapeHtml(record.referenceCode)}</h1>
    <table>
      <tr><td>Customer</td><td>${escapeHtml(record.user.name)} (${escapeHtml(record.user.email)})</td></tr>
      <tr><td>Request Date</td><td>${escapeHtml(record.createdAt.toISOString())}</td></tr>
      <tr><td>Rate Locked At</td><td>${escapeHtml(record.rateLockedAt.toISOString())}</td></tr>
      <tr><td>USD Amount Submitted</td><td>$${record.usdAmount.toFixed(2)} USD</td></tr>
      <tr><td>Locked Exchange Rate</td><td>1 USD = ₹${record.exchangeRate.toFixed(4)} INR</td></tr>
      <tr><td>Gross INR</td><td>₹${record.grossInr.toFixed(2)}</td></tr>
      <tr><td>Service Charge (${escapeHtml(record.feeType)})</td><td>- ₹${record.serviceFee.toFixed(2)}</td></tr>
      <tr class="total"><td>Net INR Receivable / Payout</td><td>₹${record.netInr.toFixed(2)}</td></tr>
    </table>
    <table>
      <tr><td>Payment Status</td><td>${escapeHtml(record.paymentStatus)}</td></tr>
      <tr><td>Payment Reference</td><td>${escapeHtml(payment?.paymentReference || "Pending verification")}</td></tr>
      <tr><td>Payout Status</td><td>${escapeHtml(record.payoutStatus)}</td></tr>
      <tr><td>Payout Reference / Receipt</td><td>${escapeHtml(payout?.payoutReference || payout?.receiptNumber || "Pending")}</td></tr>
      <tr><td>Beneficiary</td><td>${escapeHtml(beneficiary.accountHolderName || "—")} ${beneficiary.bankName ? `(${escapeHtml(beneficiary.bankName)} ${escapeHtml(beneficiary.accountNumberMasked || "")})` : ""}</td></tr>
    </table>
    <div class="no-print" style="margin-top: 20px;">
      <button onclick="window.print()" style="background:#123B50;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:600;cursor:pointer;">Print / Save as PDF</button>
    </div>
    <div class="footer">
      Exchora — Your Dollars. Your Rupees. Simplified. Generated electronically for audit and compliance reference.
    </div>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="exchora-receipt-${record.referenceCode}.html"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

