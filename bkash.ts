/**
 * bKash "Tokenized Checkout" (Merchant PGW) integration.
 * Docs: https://developer.bka.sh — you must register for merchant access and
 * get APP_KEY / APP_SECRET / USERNAME / PASSWORD from bKash to use this for
 * real payments. The flow below matches bKash's v1.2.0-beta REST API:
 *   1. grantToken        -> id_token
 *   2. createPayment     -> bkashURL (redirect the user here)
 *   3. executePayment    -> called from the callback route after redirect
 */

const BASE_URL = process.env.BKASH_BASE_URL ?? "https://tokenized.sandbox.bka.sh/v1.2.0-beta";

let cachedToken: { token: string; expiresAt: number } | null = null;

async function grantToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.token;

  const res = await fetch(`${BASE_URL}/tokenized/checkout/token/grant`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      username: process.env.BKASH_USERNAME ?? "",
      password: process.env.BKASH_PASSWORD ?? "",
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY,
      app_secret: process.env.BKASH_APP_SECRET,
    }),
  });

  if (!res.ok) throw new Error(`bKash grantToken failed: ${res.status}`);
  const data = await res.json();
  if (!data.id_token) throw new Error(`bKash grantToken error: ${JSON.stringify(data)}`);

  cachedToken = {
    token: data.id_token,
    // bKash tokens expire in ~1 hour; refresh a little early.
    expiresAt: Date.now() + (Number(data.expires_in ?? 3600) - 60) * 1000,
  };
  return cachedToken.token;
}

export async function createBkashPayment(params: {
  amount: number;
  orderNumber: string;
  callbackUrl: string;
}) {
  const token = await grantToken();
  const res = await fetch(`${BASE_URL}/tokenized/checkout/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
      "X-App-Key": process.env.BKASH_APP_KEY ?? "",
    },
    body: JSON.stringify({
      mode: "0011",
      payerReference: params.orderNumber,
      callbackURL: params.callbackUrl,
      amount: params.amount.toFixed(2),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: params.orderNumber,
    }),
  });

  if (!res.ok) throw new Error(`bKash createPayment failed: ${res.status}`);
  return res.json() as Promise<{ paymentID: string; bkashURL: string }>;
}

export async function executeBkashPayment(paymentID: string) {
  const token = await grantToken();
  const res = await fetch(`${BASE_URL}/tokenized/checkout/execute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
      "X-App-Key": process.env.BKASH_APP_KEY ?? "",
    },
    body: JSON.stringify({ paymentID }),
  });

  if (!res.ok) throw new Error(`bKash executePayment failed: ${res.status}`);
  return res.json() as Promise<{
    statusCode: string;
    statusMessage: string;
    trxID?: string;
    paymentID: string;
    amount: string;
  }>;
}
