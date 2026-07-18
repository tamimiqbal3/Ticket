import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeBkashPayment } from "@/lib/payments/bkash";
import { sendPaymentReceivedEmail } from "@/lib/email";
import { formatMoney } from "@/lib/utils";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const paymentID = searchParams.get("paymentID");
  const status = searchParams.get("status"); // "success" | "failure" | "cancel"

  const appUrl = process.env.APP_URL;

  if (!paymentID || status !== "success") {
    // Release the reserved seats if the user abandoned/cancelled payment.
    if (paymentID) {
      const payment = await prisma.payment.findFirst({ where: { providerRef: paymentID } });
      if (payment) {
        const order = await prisma.order.findUnique({ where: { id: payment.orderId } });
        if (order) {
          await prisma.$transaction([
            prisma.payment.update({ where: { id: payment.id }, data: { status: "CANCELLED" } }),
            prisma.event.update({
              where: { id: order.eventId },
              data: { availableSeats: { increment: order.quantity } },
            }),
          ]);
        }
      }
    }
    return NextResponse.redirect(`${appUrl}/dashboard?payment=failed`);
  }

  const executed = await executeBkashPayment(paymentID);
  const payment = await prisma.payment.findFirst({
    where: { providerRef: paymentID },
    include: { order: { include: { event: true, user: true } } },
  });

  if (!payment) return NextResponse.redirect(`${appUrl}/dashboard?payment=error`);

  const success = executed.statusCode === "0000";

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: success ? "COMPLETED" : "FAILED",
      rawResponse: executed as unknown as object,
    },
  });

  if (success) {
    await sendPaymentReceivedEmail(
      payment.order.user.email,
      payment.order.user.fullName,
      payment.order.orderNumber,
      payment.order.event.name,
      formatMoney(payment.amount.toString())
    );
    return NextResponse.redirect(`${appUrl}/dashboard?payment=success`);
  }

  return NextResponse.redirect(`${appUrl}/dashboard?payment=failed`);
}
