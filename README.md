# Restaurant Pro – Online Ordering, Reservations & Admin Dashboard

Full-stack restaurant website: **Next.js 14 (App Router) · TypeScript · Tailwind CSS · MongoDB Atlas (Mongoose) · Recharts · Framer Motion · Cloudinary · Razorpay · Meta Pixel**, deployable on **Vercel**. No separate backend – everything is Next.js route handlers.

## Features

**Customer site** – home (CMS-driven sections), about, advanced menu (search, category, veg/non-veg, price, featured/popular/new, portions, add-ons, customisations), cart, checkout (delivery/takeaway, coupons, tax, delivery charge), order tracking, table reservations with live availability, offers, gallery, contact (+WhatsApp), reviews (admin-approved only), customer accounts (register, login, addresses, order & reservation history), light/dark mode, responsive mobile menu.

**Admin `/admin`** – dashboard KPIs · 16 Recharts analytics with 8 date filters · orders (live polling + sound, status flow, refunds, receipt print, CSV) · menu/categories/add-ons with Cloudinary upload · reservations (approve/reject/modify, tables, timings, overlap checks) · customers (PII restricted to manager+) · coupons · reviews moderation · messages · website CMS · gallery/media · Meta Pixel settings · storage monitor (live Cloudinary + Atlas figures) · reports (CSV) · settings.

## Quick start (local)

```bash
npm install
cp .env.example .env.local        # then fill it in (see below)
npm run seed                      # demo data + first admin (optional but recommended)
npm run dev                       # http://localhost:3000   admin: /admin
```

Minimum to run: `MONGODB_URI` and `AUTH_SECRET` (`openssl rand -base64 48`).
Without seeding, create the admin with `npm run create-admin` (uses `ADMIN_EMAIL`, `ADMIN_PASSWORD` ≥ 10 chars; **remove the password from env afterwards**).

> **Demo data:** every seeded record has `isDemo: true`. With **Settings → Demo mode ON** the site/admin show only demo data; with it **OFF** demo records are excluded from the site, orders, revenue, analytics and reports – demo revenue never mixes with real revenue. `npm run seed:reset` deletes demo data only. Seeded photos are neutral placeholders – upload your own in the admin.

## Troubleshooting
- **`MONGODB_URI is not set`** – the file must be named exactly `.env.local` (not `.env.local.txt`, not `.env.example`) and sit in the project root next to `package.json`; the line must be `MONGODB_URI=mongodb+srv://...` (no spaces around `=`).
- **Atlas password with special characters** (`@ : / ? # %`) must be URL-encoded in the URI (`@` → `%40`).
- **`MongooseServerSelectionError`** – add your IP in Atlas → Network Access.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | ✅ | Atlas connection string |
| `AUTH_SECRET` | ✅ | JWT signing secret (≥ 32 chars) |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL / metadata |
| `RESTAURANT_TZ` | optional | Timezone for reports & reservations (default `Asia/Kolkata`) |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET/FOLDER` | for uploads | Image storage |
| `RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET` | for online pay | Razorpay |
| `META_CAPI_ACCESS_TOKEN` | optional | Server-side Conversions API (never exposed to browser) |
| `ATLAS_STORAGE_LIMIT_MB` | optional | Tier limit used for storage warnings (M0 = 512) |
| `ADMIN_EMAIL/PASSWORD/NAME` | setup only | First admin |

## MongoDB Atlas setup
1. Create a cluster → **Database Access**: create a user → **Network Access**: allow your IP (for Vercel add `0.0.0.0/0` or use Atlas's Vercel integration/private networking).
2. Copy the connection string into `MONGODB_URI` (include a database name, e.g. `/restaurant`).
3. Atlas clusters are replica sets, so order creation runs inside a **transaction** (order + items + payment + coupon claim atomically). On a standalone server the code safely falls back to non-transactional writes.
4. Indexes are declared in the Mongoose schemas and are built automatically on first connection.

## Cloudinary setup
1. Sign up → Dashboard → copy **Cloud name, API key, API secret** into env.
2. Uploads go **browser → Cloudinary directly** using a short-lived signature issued by `/api/admin/media/sign` (bypasses Vercel's 4.5 MB request limit; the secret never leaves the server).
3. `/admin/storage` shows real usage from the Cloudinary Admin API (`usage`, search counts). Fields the plan doesn't report are shown as "—".

## Razorpay setup
1. Razorpay Dashboard → API Keys → put `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in env (use **test** keys first).
2. Webhooks → add `https://YOUR-DOMAIN/api/payments/razorpay/webhook`, events `payment.captured`, `payment.failed`, `refund.processed`; copy the secret to `RAZORPAY_WEBHOOK_SECRET`.
3. Admin → Settings → Payments → enable Razorpay.
4. Flow: server prices the cart → creates a Razorpay order for the **server-computed** amount → checkout widget → `/api/payments/razorpay/verify` checks the HMAC-SHA256 signature on the server. **An order is only marked paid after verification** (the webhook is a backup). Card details never touch this app.
5. Refunds from the order screen call Razorpay's refund API.

## Meta Pixel setup
1. Admin → **Meta Pixel** → enter Pixel ID → tick Enable → Save. Use **Test integration** / **Test in browser**, then verify in Events Manager → *Test events*.
2. Events: PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase, Contact, Lead – with `value` + `currency` on commerce events.
3. **Purchase** fires only for a Razorpay-verified payment, or (COD / pay-at-restaurant) per *Settings → Payments → Purchase rule*. The server atomically claims the event once per order, so refreshes and revisits cannot duplicate it; the same `eventID` is used for Conversions API de-duplication.
4. **Consent:** with "Require consent" on (default) the pixel script is not loaded until the visitor accepts the cookie banner.
5. **Conversions API (optional):** set `META_CAPI_ACCESS_TOKEN` (Events Manager → Settings → Conversions API → generate token) in the server env, tick *Send Purchase via Conversions API*. Email/phone are SHA-256 hashed before sending. The token is never sent to the browser.

## Admin roles
`owner` (everything, settings, pixel, refunds) · `manager` (menu, customers, analytics, reports, coupons, refunds) · `staff` (orders, reservations, reviews, messages). Every admin API verifies the session and role itself, in addition to the middleware gate. Admin cookie: HttpOnly, SameSite=Lax, 12 h, origin-checked on writes.

## Before going live – checklist
- [ ] Settings → **Demo mode OFF** (or `npm run seed:reset`)
- [ ] Add **Tables** (Admin → Reservations → Tables) – reservations need at least one table
- [ ] Add real dishes, categories, photos, opening hours, tax, delivery charge
- [ ] Configure Razorpay (live keys + webhook) and Cloudinary
- [ ] Change admin password; remove `ADMIN_PASSWORD` from env
- [ ] Add privacy policy / terms pages as required in your country

## GitHub
```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USER/restaurant-pro.git
git push -u origin main
```
`.env*` files are git-ignored – never commit secrets.

## Deploy to Vercel
1. Push to GitHub → Vercel → **Add New Project** → import the repo (framework auto-detected).
2. Add the environment variables above (Production + Preview).
3. Deploy. Then run `npm run seed` / `npm run create-admin` **locally** with the production `MONGODB_URI` once (scripts connect straight to Atlas).
4. Add your domain; set `NEXT_PUBLIC_SITE_URL`; point the Razorpay webhook at it.

## Architecture notes & honest limits
- **Real-time orders:** efficient 12-second polling of `/api/admin/notifications` (Vercel serverless can't hold change-stream connections). Pauses when the tab is hidden; plays a sound and toast on new orders/reservations.
- **Rate limiting** is in-memory per serverless instance (best-effort). For strict global limits swap the store in `src/lib/rate-limit.ts` for Upstash Redis / Vercel KV.
- **Spam protection:** honeypot field + rate limits on public forms. Add Cloudflare Turnstile/reCAPTCHA if you see targeted abuse.
- **Analytics:** first-party, no IPs stored, anonymous random visitor id; "unique visitors" is an estimate (cookie/localStorage based); bots are filtered by user-agent.
- **Storage limits:** Atlas doesn't expose your tier limit to the driver; set `ATLAS_STORAGE_LIMIT_MB`. Nothing is invented – unknown values display "—".
- **Net revenue** = gross sales − discounts − refunds. Taxes and delivery charges are reported separately. Unverified online payments and cancelled orders are excluded.
- Menu pages load via API (client-side filtering); add `generateStaticParams`/ISR if you need pre-rendered dish pages for SEO.

## Scripts
`npm run dev | build | start | typecheck | seed | seed:reset | create-admin`

## Project layout
```
src/app/(site)/…        public pages          src/app/admin/…     admin panel
src/app/api/…           route handlers        src/models/index.ts all 20 collections
src/lib/…               auth, pricing, payments, metrics, validators, rate-limit
scripts/                seed + create-admin
```
