// The JSON shape stored in TicketTemplate.layersJson.
// Each event's ticket is rendered by walking this layer list — this is what
// the drag-and-drop designer reads and writes, and what the PDF generator
// draws onto the page. Coordinates are in px within (template.width x template.height).

export type TicketLayerType =
  | "background"
  | "logo"
  | "sponsorLogo"
  | "qrCode"
  | "barcode"
  | "userName"
  | "seatNumber"
  | "ticketNumber"
  | "eventDate"
  | "eventTime"
  | "venue"
  | "eventName"
  | "text"
  | "image";

export interface TicketLayerStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  color?: string;
  align?: "left" | "center" | "right";
  backgroundColor?: string;
  borderRadius?: number;
  opacity?: number;
  zIndex?: number;
}

export interface TicketLayer {
  id: string;
  type: TicketLayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  // Static text for "text" layers; ignored for dynamic/data-bound layers.
  content?: string;
  // For "image"/"logo"/"sponsorLogo"/"background" layers.
  imageUrl?: string;
  style?: TicketLayerStyle;
  locked?: boolean;
}

export interface TicketRenderData {
  eventName: string;
  venue: string;
  date: string;
  time: string;
  userName: string;
  seatNumber: string;
  ticketNumber: string;
  qrDataUrl: string; // base64 PNG data URL of the generated QR code
}

export const EMPTY_TEMPLATE_LAYERS: TicketLayer[] = [
  {
    id: "bg",
    type: "background",
    x: 0,
    y: 0,
    width: 1000,
    height: 400,
    style: { backgroundColor: "#0B0E14", zIndex: 0 },
  },
  {
    id: "eventName",
    type: "eventName",
    x: 40,
    y: 40,
    width: 600,
    height: 60,
    style: { fontSize: 32, fontWeight: 700, color: "#F5F3EE", zIndex: 2 },
  },
  {
    id: "venue",
    type: "venue",
    x: 40,
    y: 110,
    width: 500,
    height: 30,
    style: { fontSize: 16, color: "#C9C4B8", zIndex: 2 },
  },
  {
    id: "date",
    type: "eventDate",
    x: 40,
    y: 150,
    width: 250,
    height: 26,
    style: { fontSize: 14, color: "#C9C4B8", zIndex: 2 },
  },
  {
    id: "time",
    type: "eventTime",
    x: 300,
    y: 150,
    width: 200,
    height: 26,
    style: { fontSize: 14, color: "#C9C4B8", zIndex: 2 },
  },
  {
    id: "userName",
    type: "userName",
    x: 40,
    y: 220,
    width: 400,
    height: 30,
    style: { fontSize: 18, color: "#F2B705", fontWeight: 600, zIndex: 2 },
  },
  {
    id: "seatNumber",
    type: "seatNumber",
    x: 40,
    y: 260,
    width: 200,
    height: 26,
    style: { fontSize: 14, color: "#F5F3EE", zIndex: 2 },
  },
  {
    id: "ticketNumber",
    type: "ticketNumber",
    x: 40,
    y: 330,
    width: 300,
    height: 24,
    style: { fontSize: 12, color: "#6B7280", zIndex: 2 },
  },
  {
    id: "qr",
    type: "qrCode",
    x: 820,
    y: 60,
    width: 140,
    height: 140,
    style: { zIndex: 2 },
  },
];
