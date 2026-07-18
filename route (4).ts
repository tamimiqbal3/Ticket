import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { sendTicketRejectedEmail } from "@/lib/email";

const bodySchema = z.object({ reason: z.string().min(3) });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "A rejection reason is required." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { event: true, user: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: { status: "REJECTED", rejectionReason: parsed.data.reason },
    }),
    // Release the seats that were reserved at checkout time.
    prisma.event.update({
      where: { id: order.eventId },
      data: { availableSeats: { increment: order.quantity } },
    }),
  ]);

  await sendTicketRejectedEmail(
    order.user.email,
    order.user.fullName,
    order.event.name,
    parsed.data.reason
  );

  return NextResponse.json({ message: "Order rejected." });
}
