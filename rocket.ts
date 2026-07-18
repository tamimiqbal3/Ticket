/**
 * Rocket (DBBL) does not publish a direct public merchant API the way bKash
 * and Nagad do. In practice, Bangladeshi merchants accept Rocket payments
 * through a licensed payment aggregator that already has a Rocket
 * integration — most commonly SSLCommerz, ShurjoPay, or AamarPay — which
 * exposes Rocket as one of the mobile-banking options in their hosted
 * checkout. This module implements that pattern against SSLCommerz's API
 * (the most common choice), so switching aggregators means changing the
 * request/response shape here, not anything upstream.
 *
 * If you already have a direct bilateral agreement with DBBL for Rocket,
 * replace the two functions below with calls to the API DBBL gives you —
 * the Order/Payment/callback plumbing elsewhere in the app does not change.
 */

const BASE_URL = process.env.ROCKET_AGGREGATOR_BASE_URL ?? "https://sandbox.sslcommerz.com";
const STORE_ID = process.env.ROCKET_AGGREGATOR_STORE_ID ?? "";
const STORE_PASSWORD = process.env.ROCKET_AGGREGATOR_STORE_PASSWORD ?? "";

export async function createRocketPayment(params: {
  orderNumber: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
}) {
  const body = new URLSearchParams({
    store_id: STORE_ID,
    store_passwd: STORE_PASSWORD,
    total_amount: params.amount.toFixed(2),
    currency: "BDT",
    tran_id: params.orderNumber,
    success_url: params.successUrl,
    fail_url: params.failUrl,
    cancel_url: params.cancelUrl,
    cus_name: params.customerName,
    cus_email: params.customerEmail,
    cus_add1: "N/A",
    cus_phone: "N/A",
    shipping_method: "NO",
    product_name: "Event Ticket",
    product_category: "Ticket",
    product_profile: "general",
    // Restrict the hosted checkout to Rocket's mobile-banking option only.
    multi_card_name: "mobilebankqcash",
  });

  const res = await fetch(`${BASE_URL}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) throw new Error(`Rocket (aggregator) session create failed: ${res.status}`);
  return res.json() as Promise<{ status: string; GatewayPageURL?: string; failedreason?: string }>;
}

export async function validateRocketTransaction(valId: string) {
  const res = await fetch(
    `${BASE_URL}/validator/api/validationserverAPI.php?val_id=${valId}&store_id=${STORE_ID}&store_passwd=${STORE_PASSWORD}&format=json`
  );
  if (!res.ok) throw new Error(`Rocket (aggregator) validation failed: ${res.status}`);
  return res.json() as Promise<{ status: string; tran_id: string; amount: string }>;
}
