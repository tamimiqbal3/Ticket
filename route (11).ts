import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateRocketTransaction } from "@/lib/payments/rocket";
import { sendPaymentReceivedEmail } from "@/lib/email";
import { formatMoney } from "@/lib/utils";

export async function POST(req: Request) {
  const form = await req.formData();
  const valId = form.get("val_id") as string | null;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const appUrl = process.env.APP_URL;

  if (status !== "success" || !valId) {
    return NextResponse.redirect(`${appUrl}/dashboard?payment=failed`, { status: 303 });
  }

  const validated = await validateRocketTransaction(valId);
  const payment = await prisma.payment.findFirst({
    where: { providerRef: validated.tran_id },
    include: { order: { include: { event: true, user: true } } },
  });

  if (!payment || validated.status !== "VALID") {
    return NextResponse.redirect(`${appUrl}/dashboard?payment=failed`, { status: 303 });
  }

  await prisma.payment.update({ where: { id: payment.id }, data: { status: "COMPLETED" } });

  await sendPaymentReceivedEmail(
    payment.order.user.email,
    payment.order.user.fullName,
    payment.order.orderNumber,
    payment.order.event.name,
    formatMoney(payment.amount.toString())
  );

  return NextResponse.redirect(`${appUrl}/dashboard?payment=success`, { status: 303 });
}
