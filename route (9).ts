import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPaymentReceivedEmail } from "@/lib/email";
import { formatMoney } from "@/lib/utils";

// Nagad redirects the browser here with query params including
// payment_ref_id, status, and order_id after the user completes/cancels
// the mobile-banking flow.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const paymentRefId = searchParams.get("payment_ref_id");
  const status = searchParams.get("status");
  const appUrl = process.env.APP_URL;

  if (!paymentRefId) return NextResponse.redirect(`${appUrl}/dashboard?payment=error`);

  const payment = await prisma.payment.findFirst({
    where: { providerRef: paymentRefId },
    include: { order: { include: { event: true, user: true } } },
  });
  if (!payment) return NextResponse.redirect(`${appUrl}/dashboard?payment=error`);

  const success = status === "Success";

  if (!success) {
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } }),
      prisma.event.update({
        where: { id: payment.order.eventId },
        data: { availableSeats: { increment: payment.order.quantity } },
      }),
    ]);
    return NextResponse.redirect(`${appUrl}/dashboard?payment=failed`);
  }

  await prisma.payment.update({ where: { id: payment.id }, data: { status: "COMPLETED" } });

  await sendPaymentReceivedEmail(
    payment.order.user.email,
    payment.order.user.fullName,
    payment.order.orderNumber,
    payment.order.event.name,
    formatMoney(payment.amount.toString())
  );

  return NextResponse.redirect(`${appUrl}/dashboard?payment=success`);
}
