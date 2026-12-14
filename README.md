# Help Care Foundation — NGO Website & Management Platform

*Together for Humanity.*

A bilingual (English / मराठी) NGO website plus a secure admin system, built with **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, MongoDB (Mongoose 9), Zod, React Hook Form and Framer Motion**.

- **Public website:** home, about, seven seva categories, projects (with search, filters and pagination), events with registration, gallery with lightbox, impact page, donations (Razorpay, bank transfer, or a labelled test mode), volunteer form, help-request form, contact page.
- **Admin dashboard (18 modules):** dashboard analytics, projects, categories, donations, beneficiaries, assistance and help requests, volunteers and applications, events and registrations, gallery, campaigns, expenses, reports (PDF/CSV), website pages (CMS), translations, users and roles, settings (including messages, newsletter and audit log), profile.

---

## 1. Folder structure

```
help-care-foundation/
├── public/
│   ├── fonts/                 self-hosted Inter, Fraunces, Noto Sans/Serif Devanagari (OFL)
│   ├── icons/ · icon.svg      foundation logo (leaf + hands + heart)
│   ├── images/demo/           labelled DEMO placeholder images used only by the seed script
│   └── uploads/               local dev uploads (git-ignored)
├── scripts/
│   ├── seed.ts                base setup + optional DEMO data / demo cleanup
│   ├── create-admin.ts        secure Super Admin bootstrap (CLI only)
│   └── _env.ts
├── src/
│   ├── app/
│   │   ├── [locale]/          public site (/en/…, /mr/…), its own root layout
│   │   ├── admin/             admin root layout, /admin/login, (panel)/… protected pages
│   │   ├── api/               route handlers (see §9)
│   │   ├── sitemap.ts · robots.ts · fonts.ts · globals.css
│   ├── components/{public,admin,ui}
│   ├── features/admin         resource registry (drives CRUD UI + API), server hooks, nav
│   ├── features/cms           CMS page definitions
│   ├── features/public        impact stat logic
│   ├── models/                Mongoose schemas (21 required collections + Counter, HelpRequest, Subscriber)
│   ├── services/              payments, donations, uploads, email, PDF, CSV, reports, settings, public data
│   ├── lib/                   db, auth, permissions, api wrappers, rate limit, money, seo, markdown
│   ├── i18n/                  dictionaries (en, mr), server loader, client provider
│   ├── validations/           Zod schemas shared by client and server
│   ├── hooks/ · config/ · types/ · utils/
│   └── proxy.ts               locale redirects + fast admin gate (Next 16 "proxy" = former middleware)
├── .env.example · next.config.ts · tsconfig.json · eslint.config.mjs · package.json
```

## 2. Installation

Requires **Node.js 20.9+** (22 LTS recommended).

```bash
npm install
cp .env.example .env.local     # then fill it in (see §3)
npm run setup                  # roles, seva categories, default settings
npm run create-admin           # first Super Admin (see §5)
npm run dev                    # http://localhost:3000
```

To explore with sample content, run `npm run seed` instead of `npm run setup`. Every sample record is marked **DEMO**, badged on the site, and excluded from all totals. Remove them before launch with `npm run seed -- --clear-demo`.

## 3. Environment setup

All variables are listed in `.env.example`. Secrets are read only on the server and never sent to the browser. `.env*.local` is git-ignored.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB Atlas connection string |
| `AUTH_SECRET` | yes | 32+ char random string for signing admin sessions: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `APP_URL` | yes (prod) | Public URL used for canonical URLs, the sitemap, receipt links and the CSRF origin check. **Set it before `npm run build`**: the sitemap and robots.txt are generated at build time. |
| `CLOUDINARY_*` | optional | Image/video/document uploads |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | optional | Online donations |
| `PAYMENT_TEST_MODE` | optional | `true` allows the labelled test simulation in production (keep `false` on a live site) |
| `EMAIL_SERVER_*`, `EMAIL_FROM` | optional | SMTP for receipts and notifications (logged to console if unset) |
| `ADMIN_EMAIL` | optional | Inbox for new donation, volunteer and help-request alerts |
| `BOOTSTRAP_ADMIN_*` | once | Used only by `npm run create-admin`; remove afterwards |

**What happens when optional services are missing:**
- **Razorpay missing:** donors see bank transfer. In development they also see a clearly marked **TEST MODE** simulation; test donations are flagged `isTest`, receipts are watermarked "NOT A VALID RECEIPT", and they never count towards totals.
- **Cloudinary missing:** uploads go to `public/uploads` (private documents go to `storage/private`, served only to authorised admins) in development. Uploads are refused in production.
- **Email missing:** messages are logged to the console instead of sent.
- **Database missing:** public pages still render, using the built-in seva content and empty states. Admin pages and forms return "Database is not configured".

## 4. MongoDB Atlas setup

1. Create a free M0 (or larger) cluster at <https://cloud.mongodb.com>.
2. **Database Access:** add a database user with a strong password and the *readWrite* role.
3. **Network Access:** allow your server's IP address (or `0.0.0.0/0` for serverless hosts, together with a strong password).
4. **Connect → Drivers:** copy the URI into `MONGODB_URI`, adding a database name, e.g. `…mongodb.net/helpcare?retryWrites=true&w=majority`.
5. Run `npm run setup`. Indexes are created automatically by Mongoose on first connection.

All money is stored as **integer paise**. Card numbers, UPI PINs and gateway secrets are never stored.

## 5. Admin bootstrap

There is no default password and no public setup URL. The first Super Admin is created from the command line:

```bash
BOOTSTRAP_ADMIN_NAME="Full Name" \
BOOTSTRAP_ADMIN_EMAIL="you@yourngo.org" \
BOOTSTRAP_ADMIN_PASSWORD='a-unique-Strong-passw0rd' \
npm run create-admin
```

- The password must be 12+ characters with upper-case, lower-case and a number.
- The script refuses to run if an active Super Admin already exists.
- To reset a lost Super Admin password: `npm run create-admin -- --reset-password` (with the same env vars). This also signs out all of that account's sessions.
- Sign in at `/admin/login`, then create the other accounts under **Admin › Users & Roles**. Only a Super Admin can create users or change roles.

**Roles:** Super Admin, Admin, Manager, Accountant, Volunteer Manager, Content Manager. The full permission matrix is shown on the Users page and defined in `src/lib/permissions.ts`. Permissions are enforced on the server in every admin API route and page; editing the database cannot escalate a role.

## 6. Razorpay configuration

1. In the Razorpay Dashboard, generate API keys (start in **Test Mode**). Put them in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
2. **Webhooks → Add:** URL `https://YOUR_DOMAIN/api/payments/webhook`. Choose a secret (put it in `RAZORPAY_WEBHOOK_SECRET`) and select the events `payment.captured`, `payment.failed` and `order.paid`.
3. **How a payment flows:**
   1. `POST /api/payments/create-order`: the server validates the request and creates a `Donation` record (status `created`) and a Razorpay order for the exact amount.
   2. The donor pays in Razorpay Checkout.
   3. `POST /api/payments/verify`: the server checks the HMAC signature, that the order belongs to this donation, and (by fetching the payment from Razorpay) that it is captured for the right amount. Only then is the donation marked **paid**.
   4. The webhook confirms independently, covering closed tabs.
   5. The paid transition is a conditional atomic update, so a payment is never counted twice. A gap-free receipt number is allocated and a PDF receipt is emailed.
4. When you switch to Live keys, test a ₹10 donation end to end.
5. **Monthly giving** (toggle in Settings) records the donor's monthly intent and charges the first payment. Automatic recurring debits need Razorpay Subscriptions, which you can add later.
6. **80G:** tax-benefit wording appears on the site and on receipts only after you tick "80G approval is active" in Settings and enter the registration number. Do this only with valid, verified approval.

## 7. Cloudinary configuration

1. Create an account at <https://cloudinary.com>. From the dashboard, copy *Cloud name*, *API Key* and *API Secret* into the `CLOUDINARY_*` variables.
2. Uploads are signed on the server; the API secret never reaches the browser. Files go into folders under `help-care-foundation/…`.
3. Images, videos and private documents are checked by **magic bytes** (not file extension) and size: images 8 MB, videos 80 MB, documents 8 MB. Beneficiary and help-request documents and invoices are uploaded with Cloudinary's `authenticated` delivery type.
4. **Photography:** the site has no stock photos. Every image slot shows a designed brand panel until you upload real photos (Admin › Gallery, Projects, Seva Categories, Website Pages). Use your own consented photos of your work, at least 2000 px wide for the hero. For stock photos, download them from Unsplash or Pexels under their licence and upload them, rather than hot-linking.

## 8. Run commands

```bash
npm run dev          # development server
npm run typecheck    # TypeScript
npm run lint         # ESLint (next/core-web-vitals + typescript)
npm test             # unit tests (payments, validation, RBAC, sessions, CSV/PDF, honesty rules)
npm run build        # production build
npm start            # serve the production build
```

## 9. API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/password` · `PUT /api/auth/profile` |
| Projects | `GET /api/projects` (public) · `POST` (admin) · `GET /api/projects/[id or slug]` · `PUT/DELETE /api/projects/[id]` |
| Donations | `GET /api/donations` (admin) · `POST /api/donations` (public, starts a donation) · `GET /api/donations/[id]` · `GET /api/donations/[donationId]/receipt?token=` |
| Payments | `POST /api/payments/create-order` · `POST /api/payments/verify` · `POST /api/payments/webhook` |
| Beneficiaries | `GET/POST /api/beneficiaries` · `PUT/DELETE /api/beneficiaries/[id]` (admin only) |
| Volunteers | `GET /api/volunteers` (admin) · `POST` (public application) · `PUT /api/volunteers/[id]` |
| Events | `GET /api/events` · `POST` · `PUT/DELETE /api/events/[id]` · `POST /api/events/[id]/register` |
| Gallery | `GET /api/gallery` · `POST` · `PUT/DELETE /api/gallery/[id]` |
| Expenses | `GET/POST /api/expenses` · `PUT /api/expenses/[id]` |
| Reports | `GET /api/reports/{donations, donations-yearly, donations-category, projects, expenses, beneficiaries, volunteers, events, annual, impact}?year=&format=json, csv or pdf` |
| Public forms | `POST /api/contact` · `/api/newsletter` · `/api/help-requests` · `/api/public-uploads` |
| Admin generic | `GET/POST /api/admin/[resource]` · `GET/PUT/PATCH/DELETE /api/admin/[resource]/[id]` · `GET /api/admin/[resource]/export` · `GET /api/admin/options/[resource]` |
| Admin other | `/api/uploads` · `/api/admin/settings` · `/api/admin/pages/[key]` · `/api/admin/notifications` · `/api/admin/files/…` |

Every request body is validated with Zod. Admin routes check the session, the user's live status and session version, the role's permission for the module, and the request origin.

## 10. Security summary

- bcrypt (cost 12) password hashing.
- Sessions are HS256 JWTs in an `HttpOnly`, `SameSite=Strict` cookie (`Secure` in production), valid for 8 hours. Each request re-checks that the user is active and that the token's session version is current, so deactivating a user, changing their role or changing a password revokes sessions immediately.
- After 5 failed logins an account locks for 15 minutes. Login timing is equalised so it doesn't reveal which emails exist.
- CSRF protection: `SameSite=Strict` plus an Origin check on every state-changing request.
- Every public form and login is rate-limited. The limiter is in-memory; swap it for Redis/Upstash if you run more than one instance.
- Beneficiary data, help requests and private documents are reachable only through admin routes with permission checks. Public queries select only safe fields.
- Every create, update, delete, export, login and password change is written to the audit log.
- Error messages are safe to show; stack traces stay on the server. Security headers are set, CMS content is rendered as escaped Markdown (no raw HTML), and CSV exports are protected against formula injection.

## 11. Bilingual content

- Routes: `/en/...` and `/mr/...`. Visiting `/` redirects using the language cookie, then the browser's `Accept-Language`. The header switcher remembers the choice.
- UI strings live in `src/i18n/dictionaries/{en,mr}.ts`. Admins can override any key (e.g. `home.heroTitle`) under **Admin › Translations** without a deploy.
- Records (projects, categories, events, pages) have separate English and Marathi fields.
- **The included Marathi copy should be reviewed by a native speaker before launch.** Don't publish machine-translated text for official claims.
- Fonts are self-hosted: Noto Sans/Serif Devanagari render Marathi correctly, and Inter and Fraunces are used for English.

## 12. Production build & deployment

**Vercel (recommended)**
1. Push the repo to GitHub and import it in Vercel.
2. Add every env var from §3 (Production and Preview). Set `APP_URL` to your domain.
3. Set up Cloudinary; serverless disks are temporary, so local uploads won't work there.
4. Deploy. Then run `npm run setup` and `npm run create-admin` once from your machine against the production `MONGODB_URI`.
5. Add the Razorpay webhook URL (§6).

**VPS / Docker / Node host**
```bash
npm ci && npm run build
NODE_ENV=production npm start         # behind Nginx/Caddy with HTTPS
```
Use a process manager (pm2/systemd) and serve over HTTPS. `Secure` cookies require it.

**Before going live:** remove demo data (`npm run seed -- --clear-demo`), fill in Settings (contact details, legal, bank), upload real photos, have the Marathi text reviewed, switch Razorpay to Live keys, and set `PAYMENT_TEST_MODE=false`.

## 13. What you need to supply

These are deliberately left blank or labelled as placeholders. Nothing is invented:
- The founder's profile and photo, organisation story, journey milestones and testimonials (Admin › Website Pages).
- Address, phone, email, WhatsApp, map and social links (Admin › Settings).
- Registration, PAN and 80G/12A details (Settings; only if valid).
- Real impact figures (Settings › Impact metrics, tick **Verified**), or let them build up from your records.
- Real photographs.
