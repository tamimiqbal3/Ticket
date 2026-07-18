import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.SMTP_FROM ?? "PitKatel <no-reply@pitkatel.com>";
const BRAND = { bg: "#0B0E14", paper: "#F5F3EE", gold: "#F2B705" };

function wrap(title: string, body: string) {
  return `
  <div style="background:${BRAND.bg};padding:32px 0;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#12161F;border-radius:12px;overflow:hidden;border:1px solid #242B3A;">
      <div style="padding:24px 28px;border-bottom:1px solid #242B3A;">
        <span style="color:${BRAND.gold};font-weight:700;font-size:20px;letter-spacing:0.02em;">PitKatel</span>
      </div>
      <div style="padding:28px;color:${BRAND.paper};">
        <h1 style="font-size:18px;margin:0 0 16px;color:${BRAND.paper};">${title}</h1>
        <div style="font-size:14px;line-height:1.6;color:#C9C4B8;">${body}</div>
      </div>
      <div style="padding:16px 28px;border-top:1px solid #242B3A;color:#6B7280;font-size:12px;">
        &copy; ${new Date().getFullYear()} PitKatel. All tickets are non-transferable unless stated otherwise.
      </div>
    </div>
  </div>`;
}

export async function sendVerificationEmail(to: string, name: string, verifyUrl: string) {
  await transporter.sendMail({
    from: FROM,
    to,
    subject: "Verify your PitKatel account",
    html: wrap(
      `Hi ${name}, confirm your email`,
      `Thanks for signing up. Click the button below to verify your email and activate your account.
      <div style="margin-top:20px;"><a href="${verifyUrl}" style="background:${BRAND.gold};color:#0B0E14;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Verify Email</a></div>
      <p style="margin-top:20px;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`
    ),
  });
}

export async function sendPaymentReceivedEmail(
  to: string,
  name: string,
  orderNumber: string,
  eventName: string,
  amount: string
) {
  await transporter.sendMail({
    from: FROM,
    to,
    subject: `Payment received — Order ${orderNumber}`,
    html: wrap(
      `Hi ${name}, we've received your payment`,
      `Your payment of <strong>${amount}</strong> for <strong>${eventName}</strong> (Order #${orderNumber}) has been received and is now pending approval. We'll email you as soon as it's confirmed.`
    ),
  });
}

export async function sendTicketApprovedEmail(
  to: string,
  name: string,
  eventName: string,
  attachments: { filename: string; content: Buffer; contentType: string }[]
) {
  await transporter.sendMail({
    from: FROM,
    to,
    subject: `Your ticket for ${eventName} is ready 🎟️`,
    html: wrap(
      `Hi ${name}, your ticket is confirmed`,
      `Your order for <strong>${eventName}</strong> has been approved. Your ticket is attached as a PDF, and is also available for download from your dashboard.`
    ),
    attachments,
  });
}

export async function sendTicketRejectedEmail(
  to: string,
  name: string,
  eventName: string,
  reason: string
) {
  await transporter.sendMail({
    from: FROM,
    to,
    subject: `Update on your order for ${eventName}`,
    html: wrap(
      `Hi ${name}, there's an issue with your order`,
      `Unfortunately your order for <strong>${eventName}</strong> could not be approved.<br/><br/><strong>Reason:</strong> ${reason}<br/><br/>Please contact support or place a new order.`
    ),
  });
}
