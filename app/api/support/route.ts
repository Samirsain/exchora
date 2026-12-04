import { prisma } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { supportTicketSchema } from "@/lib/validations/schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { notifyAllAdmins } from "@/lib/notifications/service";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();

    const ip = getClientIp(request);
    const rl = checkRateLimit(`support:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return jsonError("Too many support submissions. Please try shortly.", 429);
    }

    const body = await request.json();
    const input = supportTicketSchema.parse(body);
    const session = await getCurrentSession();

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: session?.id ?? null,
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
      },
    });

    await notifyAllAdmins({
      title: `Support Request: ${input.subject}`,
      message: `${input.name} (${input.email}) submitted a support inquiry.`,
    });

    return jsonOk({ ticket }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

