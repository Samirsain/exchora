import nodemailer from "nodemailer";
import { NotificationType } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";

interface SendNotificationParams {
  userId: string;
  email?: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedRequestId?: string;
}

function escapeEmailHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendSmtpEmail(to: string, subject: string, bodyText: string): Promise<boolean> {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) {
    return false;
  }

  try {
    const port = Number(process.env.SMTP_PORT || "587");
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || "Exchora <no-reply@exchora.com>",
      to,
      subject: `[Exchora] ${subject}`,
      text: bodyText,
      html: `
        <div style="font-family: 'Manrope', -apple-system, sans-serif; background:#F7F9FA; padding:32px; color:#172B3A;">
          <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #E5EBEF; border-radius:16px; padding:32px;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:24px;">
              <strong style="font-size:20px; color:#123B50;">Exchora</strong>
              <span style="color:#18A999; font-size:12px; font-weight:700;">USD → INR</span>
            </div>
            <h2 style="margin:0 0 12px; font-size:18px; color:#123B50;">${escapeEmailHtml(subject)}</h2>
            <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#172B3A;">${escapeEmailHtml(bodyText)}</p>
            <hr style="border:none; border-top:1px solid #E5EBEF; margin:24px 0;"/>
            <p style="margin:0; font-size:12px; color:#718096;">
              Your Dollars. Your Rupees. Simplified. — Track updates in your Exchora dashboard.
            </p>
          </div>
        </div>
      `,
    });
    return true;
  } catch {
    return false;
  }
}

export async function createNotification(params: SendNotificationParams) {
  if (!isDatabaseConfigured()) return null;

  const settings = await prisma.platformSetting
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  const isAdminAlert = params.type === "ADMIN_ALERT";
  if (settings) {
    if (isAdminAlert && !settings.adminNotificationsEnabled) return null;
    if (!isAdminAlert && !settings.customerNotificationsEnabled) return null;
  }

  let emailSent = false;
  if (settings?.emailNotificationsEnabled !== false && params.email) {
    emailSent = await sendSmtpEmail(params.email, params.title, params.message);
  }

  return prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      relatedRequestId: params.relatedRequestId,
      emailSent,
    },
  });
}

export async function notifyAllAdmins(params: {
  title: string;
  message: string;
  relatedRequestId?: string;
}) {
  if (!isDatabaseConfigured()) return;
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN", accountStatus: "ACTIVE" },
    select: { id: true, email: true },
  });

  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin.id,
        email: admin.email,
        title: params.title,
        message: params.message,
        type: "ADMIN_ALERT",
        relatedRequestId: params.relatedRequestId,
      })
    )
  );
}

