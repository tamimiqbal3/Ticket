import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { generateQrDataUrl } from "@/lib/qrcode";
import { renderTicketPdf } from "@/lib/pdf";
import type { TicketLayer } from "@/types";
import { format } from "date-fns";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      order: {
        include: { event: { include: { template: true } }, user: true },
      },
    },
  });

  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

  const isOwner = ticket.order.userId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (ticket.order.status !== "APPROVED") {
    return NextResponse.json({ error: "Ticket is not yet approved" }, { status: 409 });
  }

  const template = ticket.order.event.template;
  const layers = (template?.layersJson ?? []) as unknown as TicketLayer[];
  const qrDataUrl = await generateQrDataUrl(ticket.qrPayload);

  const pdfBytes = await renderTicketPdf(
    layers,
    template?.width ?? 1000,
    template?.height ?? 400,
    {
      eventName: ticket.order.event.name,
      venue: ticket.order.event.venue,
      date: format(ticket.order.event.date, "EEEE, d MMMM yyyy"),
      time: ticket.order.event.time,
      userName: ticket.order.user.fullName,
      seatNumber: ticket.seatNumber ?? "",
      ticketNumber: ticket.ticketNumber,
      qrDataUrl,
    }
  );

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${ticket.ticketNumber}.pdf"`,
    },
  });
}
