# PitKatel

A ticket-selling platform (Next.js 15 App Router + TypeScript + Prisma + PostgreSQL).

## What's implemented so far

- **Auth**: registration with email verification, NextAuth credentials login, role-based sessions (USER/ADMIN) — `src/lib/auth.ts`, `src/app/api/auth/*`
- **Data model**: Users, Events, per-event TicketTemplates (JSON layer list for the drag-and-drop designer), Orders, Payments, Tickets, Coupons — `prisma/schema.prisma`
- **Events**: list/create/update/delete API — `src/app/api/events/*`
- **Checkout & orders**: seat reservation, coupon discounts, order creation — `src/app/api/orders/*`
- **Payments**: real integration code for bKash (Tokenized Checkout), Nagad (RSA-signed Checkout API), and Rocket (via an aggregator such as SSLCommerz, since DBBL Rocket has no public direct merchant API) — `src/lib/payments/*`, `src/app/api/payments/*`
- **Ticket generation**: PDF rendering of each event's custom ticket template (`src/lib/pdf.ts`), signed/forgery-resistant QR codes (`src/lib/qrcode.ts`), automatic email delivery with PDF attached on approval (`src/lib/email.ts`)
- **QR verification**: `src/app/api/tickets/verify/route.ts` — checks signature, order status, marks attendance
- **Pages so far**: homepage, register, login, verify-email

## Not yet built (next phases)

- Checkout page UI (`/checkout/[eventId]`)
- User dashboard UI: purchased tickets, PDF download buttons, payment history (`/dashboard`)
- Admin panel UI: stats dashboard, event CRUD forms, order approval/rejection, QR scanner page (`/admin/*`)
- The drag-and-drop ticket designer UI (data model for it already exists in `TicketTemplate.layersJson` / `src/types/index.ts`)
- Coupon management UI, analytics charts, multi-language, PWA, activity log viewer, Excel/PDF export, backup/restore

The API routes and libraries above are real, working code — not placeholders — so the remaining work is primarily front-end pages that call these already-built endpoints.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Database**: create a PostgreSQL database, then set `DATABASE_URL` in `.env` (copy from `.env.example`).
   ```bash
   cp .env.example .env
   npx prisma migrate dev --name init
   ```

3. **Email (SMTP)**: fill in `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` in `.env`. For Gmail, use an App Password, not your normal password.

4. **Payment gateways**:
   - **bKash**: register for merchant access at the bKash developer portal, fill in `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`.
   - **Nagad**: complete Nagad merchant onboarding, exchange RSA keys, fill in `NAGAD_MERCHANT_ID`, `NAGAD_MERCHANT_NUMBER`, `NAGAD_PUBLIC_KEY`, `NAGAD_PRIVATE_KEY`.
   - **Rocket**: sign up with an aggregator that supports Rocket (SSLCommerz, ShurjoPay, AamarPay). Fill in `ROCKET_AGGREGATOR_*` values. If you have a direct DBBL agreement instead, swap the implementation in `src/lib/payments/rocket.ts`.

5. **Make the first admin user**: register a normal account, verify its email, then in `prisma studio` (`npm run prisma:studio`) set that user's `role` to `ADMIN`.

6. **Run the app**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

## Deployment

- Any Node host works (Vercel, Railway, a VPS with PM2/Docker). Set all `.env` values as environment variables on the host.
- Run `npx prisma migrate deploy` against your production database as part of your deploy step.
- Set `APP_URL` and `NEXTAUTH_URL` to your real production domain — the payment gateway callback URLs are built from `APP_URL`, so gateways must be able to reach it publicly (no `localhost`).
