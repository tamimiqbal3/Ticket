import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { initializeNagadPayment, completeNagadPayment } from "@/lib/payments/nagad";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await req.json();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== session.user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const callbackUrl = `${process.env.APP_URL}/api/payments/nagad/callback`;

  try {
    const init = await initializeNagadPayment({ orderNumber: order.orderNumber, clientIp });
    const complete = await completeNagadPayment({
      paymentReferenceId: init.paymentReferenceId,
      orderNumber: order.orderNumber,
      amount: Number(order.totalAmount),
      callbackUrl,
      clientIp,
    });

    await prisma.payment.upsert({
      where: { orderId },
      create: {
        orderId,
        provider: "NAGAD",
        providerRef: init.paymentReferenceId,
        amount: order.totalAmount,
        status: "INITIATED",
        rawResponse: { init, complete },
      },
      update: {
        providerRef: init.paymentReferenceId,
        status: "INITIATED",
        rawResponse: { init, complete },
      },
    });

    return NextResponse.json({ redirectUrl: complete.callBackUrl });
  } catch (err) {
    return NextResponse.json(
      { error: "Could not initiate Nagad payment", detail: (err as Error).message },
      { status: 502 }
    );
  }
}
