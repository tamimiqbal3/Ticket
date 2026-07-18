import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { verifyQrPayload } from "@/lib/qrcode";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { qrPayload, markAttendance } = await req.json();
  if (!qrPayload) {
    return NextResponse.json({ error: "Missing QR payload" }, { status: 400 });
  }

  const decoded = verifyQrPayload(qrPayload);
  if (!decoded) {
    return NextResponse.json({ valid: false, reason: "Signature invalid or forged" }, { status: 200 });
  }

  const ticket = await prisma.ticket.findUnique({
    where: { qrPayload },
    include: { order: { include: { event: true, user: true } } },
  });

  if (!ticket) {
    return NextResponse.json({ valid: false, reason: "Ticket not found" });
  }

  const result = {
    valid: ticket.order.status === "APPROVED",
    ticketId: ticket.ticketNumber,
    userName: ticket.order.user.fullName,
    event: ticket.order.event.name,
    status: ticket.order.status,
    isUsed: ticket.isUsed,
    usedAt: ticket.usedAt,
  };

  if (result.valid && markAttendance && !ticket.isUsed) {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { isUsed: true, usedAt: new Date() },
    });
    result.isUsed = true;
  }

  return NextResponse.json(result);
}
