import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createRocketPayment } from "@/lib/payments/rocket";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await req.json();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });
  if (!order || order.userId !== session.user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const appUrl = process.env.APP_URL;

  try {
    const result = await createRocketPayment({
      orderNumber: order.orderNumber,
      amount: Number(order.totalAmount),
      customerName: order.user.fullName,
      customerEmail: order.user.email,
      successUrl: `${appUrl}/api/payments/rocket/callback?status=success`,
      failUrl: `${appUrl}/api/payments/rocket/callback?status=fail`,
      cancelUrl: `${appUrl}/api/payments/rocket/callback?status=cancel`,
    });

    if (result.status !== "SUCCESS" || !result.GatewayPageURL) {
      return NextResponse.json(
        { error: result.failedreason ?? "Could not initiate Rocket payment" },
        { status: 502 }
      );
    }

    await prisma.payment.upsert({
      where: { orderId },
      create: {
        orderId,
        provider: "ROCKET",
        providerRef: order.orderNumber,
        amount: order.totalAmount,
        status: "INITIATED",
        rawResponse: result,
      },
      update: {
        providerRef: order.orderNumber,
        status: "INITIATED",
        rawResponse: result,
      },
    });

    return NextResponse.json({ redirectUrl: result.GatewayPageURL });
  } catch (err) {
    return NextResponse.json(
      { error: "Could not initiate Rocket payment", detail: (err as Error).message },
      { status: 502 }
    );
  }
}
