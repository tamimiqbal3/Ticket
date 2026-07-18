/**
 * Nagad "Checkout API" integration.
 * Docs distributed by Nagad after merchant onboarding — you need a
 * MERCHANT_ID plus an RSA keypair exchanged with Nagad (their public key to
 * encrypt/verify, your private key to sign). The flow:
 *   1. initialize (sensitive data encrypted with Nagad's public key, signed with yours)
 *   2. complete (submit order amount + callback, get a redirect URL)
 *   3. Nagad redirects back to callbackUrl with payment_ref_id + status
 */
import crypto from "crypto";

const BASE_URL = process.env.NAGAD_BASE_URL ?? "https://api.mynagad.com/api/dfs";
const MERCHANT_ID = process.env.NAGAD_MERCHANT_ID ?? "";
const MERCHANT_PRIVATE_KEY = process.env.NAGAD_PRIVATE_KEY ?? "";
const NAGAD_PUBLIC_KEY = process.env.NAGAD_PUBLIC_KEY ?? "";

function sign(data: string): string {
  const signer = crypto.createSign("SHA256");
  signer.update(data);
  signer.end();
  return signer.sign(
    `-----BEGIN PRIVATE KEY-----\n${MERCHANT_PRIVATE_KEY}\n-----END PRIVATE KEY-----`,
    "base64"
  );
}

function encryptWithNagadKey(data: string): string {
  return crypto
    .publicEncrypt(
      {
        key: `-----BEGIN PUBLIC KEY-----\n${NAGAD_PUBLIC_KEY}\n-----END PUBLIC KEY-----`,
        padding: crypto.constants.RSA_PKCS1_PADDING,
      },
      Buffer.from(data)
    )
    .toString("base64");
}

export async function initializeNagadPayment(params: {
  orderNumber: string;
  clientIp: string;
}) {
  const dateTime = new Date()
    .toISOString()
    .replace(/[-:T.Z]/g, "")
    .slice(0, 14);
  const sensitiveData = JSON.stringify({
    merchantId: MERCHANT_ID,
    datetime: dateTime,
    orderId: params.orderNumber,
    challenge: crypto.randomBytes(20).toString("hex"),
  });

  const payload = {
    accountNumber: process.env.NAGAD_MERCHANT_NUMBER,
    dateTime,
    sensitiveData: encryptWithNagadKey(sensitiveData),
    signature: sign(sensitiveData),
  };

  const res = await fetch(
    `${BASE_URL}/check-out/initialize/${MERCHANT_ID}/${params.orderNumber}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-KM-IP-V4": params.clientIp,
        "X-KM-Client-Type": "PC_WEB",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) throw new Error(`Nagad initialize failed: ${res.status}`);
  return res.json() as Promise<{ paymentReferenceId: string; challenge: string }>;
}

export async function completeNagadPayment(params: {
  paymentReferenceId: string;
  orderNumber: string;
  amount: number;
  callbackUrl: string;
  clientIp: string;
}) {
  const orderData = JSON.stringify({
    merchantId: MERCHANT_ID,
    orderId: params.orderNumber,
    currencyCode: "050",
    amount: params.amount.toFixed(2),
    challenge: params.paymentReferenceId,
  });

  const payload = {
    sensitiveData: encryptWithNagadKey(orderData),
    signature: sign(orderData),
    merchantCallbackURL: params.callbackUrl,
  };

  const res = await fetch(
    `${BASE_URL}/check-out/complete/${params.paymentReferenceId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-KM-IP-V4": params.clientIp,
        "X-KM-Client-Type": "PC_WEB",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) throw new Error(`Nagad complete failed: ${res.status}`);
  return res.json() as Promise<{ callBackUrl: string }>;
}
