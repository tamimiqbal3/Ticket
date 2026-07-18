import QRCode from "qrcode";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

export interface QrPayload {
  ticketId: string;
  ticketNumber: string;
}

/** Sign the ticket identity into a compact JWT so a scanned QR can't be forged. */
export function signQrPayload(payload: QrPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "5y" });
}

export function verifyQrPayload(token: string): QrPayload | null {
  try {
    return jwt.verify(token, SECRET) as unknown as QrPayload;
  } catch {
    return null;
  }
}

/** Renders the signed payload as a PNG data URL, ready to embed in a PDF or <img>. */
export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 400,
    color: { dark: "#0B0E14", light: "#F5F3EE" },
  });
}
