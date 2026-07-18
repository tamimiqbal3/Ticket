import { PDFDocument, rgb, StandardFonts, PDFFont } from "pdf-lib";
import type { TicketLayer, TicketRenderData } from "@/types";

function hexToRgb(hex?: string) {
  if (!hex) return rgb(1, 1, 1);
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);
  const r = ((bigint >> 16) & 255) / 255;
  const g = ((bigint >> 8) & 255) / 255;
  const b = (bigint & 255) / 255;
  return rgb(r, g, b);
}

function resolveDynamicText(layer: TicketLayer, data: TicketRenderData): string | null {
  switch (layer.type) {
    case "eventName":
      return data.eventName;
    case "venue":
      return data.venue;
    case "eventDate":
      return data.date;
    case "eventTime":
      return data.time;
    case "userName":
      return `Attendee: ${data.userName}`;
    case "seatNumber":
      return data.seatNumber ? `Seat: ${data.seatNumber}` : null;
    case "ticketNumber":
      return `Ticket #: ${data.ticketNumber}`;
    case "text":
      return layer.content ?? null;
    default:
      return null;
  }
}

/**
 * Renders a single event's custom ticket template (as designed in the
 * drag-and-drop designer) into a one-page PDF, using the actual layer
 * positions/styles stored for that event plus the per-order dynamic data
 * (attendee name, seat, ticket number, QR code).
 */
export async function renderTicketPdf(
  layers: TicketLayer[],
  canvasWidth: number,
  canvasHeight: number,
  data: TicketRenderData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // PDF points ~= px here for simplicity; designer canvas is authored at this scale.
  const page = pdfDoc.addPage([canvasWidth, canvasHeight]);
  const font: PDFFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold: PDFFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const sorted = [...layers].sort(
    (a, b) => (a.style?.zIndex ?? 0) - (b.style?.zIndex ?? 0)
  );

  for (const layer of sorted) {
    // PDF origin is bottom-left; designer/canvas origin is top-left.
    const py = canvasHeight - layer.y - layer.height;

    if (layer.type === "background") {
      page.drawRectangle({
        x: layer.x,
        y: py,
        width: layer.width,
        height: layer.height,
        color: hexToRgb(layer.style?.backgroundColor ?? "#0B0E14"),
      });
      continue;
    }

    if (layer.type === "qrCode") {
      const pngBytes = Buffer.from(data.qrDataUrl.split(",")[1], "base64");
      const png = await pdfDoc.embedPng(pngBytes);
      page.drawImage(png, {
        x: layer.x,
        y: py,
        width: layer.width,
        height: layer.height,
      });
      continue;
    }

    if (
      layer.type === "logo" ||
      layer.type === "sponsorLogo" ||
      layer.type === "image" ||
      layer.type === "barcode"
    ) {
      if (!layer.imageUrl) continue;
      try {
        const res = await fetch(layer.imageUrl);
        const bytes = new Uint8Array(await res.arrayBuffer());
        const isPng = layer.imageUrl.toLowerCase().endsWith(".png");
        const img = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
        page.drawImage(img, { x: layer.x, y: py, width: layer.width, height: layer.height });
      } catch {
        // Skip missing/unreachable images rather than failing the whole ticket.
      }
      continue;
    }

    const text = resolveDynamicText(layer, data);
    if (text) {
      const size = layer.style?.fontSize ?? 14;
      const useBold = Number(layer.style?.fontWeight ?? 400) >= 600;
      page.drawText(text, {
        x: layer.x,
        y: py + layer.height / 2 - size / 2,
        size,
        font: useBold ? fontBold : font,
        color: hexToRgb(layer.style?.color ?? "#F5F3EE"),
      });
    }
  }

  return pdfDoc.save();
}
