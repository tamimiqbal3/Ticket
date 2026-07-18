import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { customAlphabet } from "nanoid";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const numeric = customAlphabet("0123456789", 8);
const alphaNumeric = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 10);

export function generateOrderNumber(): string {
  return `PK-${numeric()}`;
}

export function generateTicketNumber(): string {
  return `TKT-${alphaNumeric()}`;
}

export function formatMoney(amount: number | string): string {
  const n = typeof amount === "string" ? Number(amount) : amount;
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(n);
}
