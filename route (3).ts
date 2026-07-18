import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { generateTicketNumber } from "@/lib/utils";
import { signQrPayload, generateQrDataUrl } from "@/lib/qrcode";
import { renderTicketPdf } from "@/lib/pdf";
import { sendTicketApprovedEmail } from "@/lib/email";
import type { TicketLayer } from "@/types";
import { format } from "date-fns";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { event: { include: { template: true } }, user: true, payment: true },
  });

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status === "APPROVED") {
    return NextResponse.json({ error: "Order already approved" }, { status: 409 });
  }
  if (!order.payment || order.payment.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "Cannot approve an order whose payment has not completed" },
      { status: 409 }
    );
  }

  const template = order.event.template;
  const layers = (template?.layersJson ?? []) as unknown as TicketLayer[];

  const pdfAttachments: { filename: string; content: Buffer; contentType: string }[] = [];

  const ticketsData = await Promise.all(
    Array.from({ length: order.quantity }).map(async (_, i) => {
      const ticketNumber = generateTicketNumber();
      const qrPayload = signQrPayload({ ticketId: ticketNumber, ticketNumber });
      const qrDataUrl = await generateQrDataUrl(qrPayload);

      const pdfBytes = await renderTicketPdf(
        layers,
        template?.width ?? 1000,
        template?.height ?? 400,
        {
          eventName: order.event.name,
          venue: order.event.venue,
          date: format(order.event.date, "EEEE, d MMMM yyyy"),
          time: order.event.time,
          userName: order.user.fullName,
          seatNumber: `${i + 1}`,
          ticketNumber,
          qrDataUrl,
        }
      );

      pdfAttachments.push({
        filename: `${ticketNumber}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
      });

      return { ticketNumber, qrPayload, seatNumber: `${i + 1}`, pdfBytes: Buffer.from(pdfBytes) };
    })
  );

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedBy: session.user.id,
      },
    }),
    prisma.ticket.createMany({
      data: ticketsData.map((t) => ({
        ticketNumber: t.ticketNumber,
        orderId: id,
        seatNumber: t.seatNumber,
        qrPayload: t.qrPayload,
      })),
    }),
  ]);

  await sendTicketApprovedEmail(
    order.user.email,
    order.user.fullName,
    order.event.name,
    pdfAttachments
  );

  return NextResponse.json({ message: "Order approved and tickets issued." });
}
