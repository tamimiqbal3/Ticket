import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/utils";

const createOrderSchema = z.object({
  eventId: z.string(),
  quantity: z.number().int().min(1).max(10),
  couponCode: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin = session.user.role === "ADMIN";
  const orders = await prisma.order.findMany({
    where: isAdmin ? {} : { userId: session.user.id },
    include: { event: true, payment: true, tickets: true, user: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { eventId, quantity, couponCode } = parsed.data;

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !event.isPublished) {
    return NextResponse.json({ error: "Event not available" }, { status: 404 });
  }
  if (event.availableSeats < quantity) {
    return NextResponse.json({ error: "Not enough seats available" }, { status: 409 });
  }

  const unitPrice = Number(event.ticketPrice);
  let discountAmount = 0;
  let couponId: string | undefined;

  if (couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
    if (
      !coupon ||
      !coupon.isActive ||
      coupon.expiresAt < new Date() ||
      coupon.usedCount >= coupon.usageLimit ||
      (coupon.eventId && coupon.eventId !== eventId)
    ) {
      return NextResponse.json({ error: "Invalid or expired coupon" }, { status: 400 });
    }
    const subtotal = unitPrice * quantity;
    discountAmount =
      coupon.discountType === "PERCENTAGE"
        ? (subtotal * Number(coupon.amount)) / 100
        : Number(coupon.amount);
    discountAmount = Math.min(discountAmount, subtotal);
    couponId = coupon.id;
  }

  const totalAmount = unitPrice * quantity - discountAmount;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: session.user.id,
        eventId,
        quantity,
        unitPrice,
        discountAmount,
        totalAmount,
        couponId,
        status: "PENDING",
      },
      include: { event: true },
    });

    // Reserve seats immediately so two buyers can't oversell the same seats
    // while payment is in flight. Seats are released if payment fails.
    await tx.event.update({
      where: { id: eventId },
      data: { availableSeats: { decrement: quantity } },
    });

    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    return created;
  });

  return NextResponse.json({ order }, { status: 201 });
}
