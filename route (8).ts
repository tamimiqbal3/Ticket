import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createBkashPayment } from "@/lib/payments/bkash";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await req.json();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== session.user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const callbackUrl = `${process.env.APP_URL}/api/payments/bkash/callback`;

  try {
    const result = await createBkashPayment({
      amount: Number(order.totalAmount),
      orderNumber: order.orderNumber,
      callbackUrl,
    });

    await prisma.payment.upsert({
      where: { orderId },
      create: {
        orderId,
        provider: "BKASH",
        providerRef: result.paymentID,
        amount: order.totalAmount,
        status: "INITIATED",
        rawResponse: result,
      },
      update: {
        providerRef: result.paymentID,
        status: "INITIATED",
        rawResponse: result,
      },
    });

    return NextResponse.json({ redirectUrl: result.bkashURL });
  } catch (err) {
    return NextResponse.json(
      { error: "Could not initiate bKash payment", detail: (err as Error).message },
      { status: 502 }
    );
  }
}
