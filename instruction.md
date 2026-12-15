# NexaTech build prompt for Claude Code (MongoDB edition)

Paste this whole document into Claude Code in an empty folder. Then say "Start Phase 1", and after each phase passes its checks, "Start the next phase". Replace anything in [square brackets] first.

What changed from the PostgreSQL version: the backend is now a separate Node.js API (Express + Mongoose) on MongoDB Atlas, the frontend is a Next.js app that talks to that API, and both live in one monorepo with shared TypeScript types and Zod schemas.

---

## 1. Role, goal and product

You are a senior full-stack engineer. Build NexaTech: a production-ready monorepo with a Next.js frontend and an Express + MongoDB backend that together serve two products:

1. Portfolio for Adeko Ayomide James, a full-stack developer: home, projects, case studies, about, blog and contact.
2. NexaTech Institute, an online tech academy and instructor marketplace. Approved instructors sell courses and teach live classes inside the app. Learners pay with Paystack. Each payment is split automatically: the platform keeps a commission and the instructor's share goes to their bank.

### Users and roles

| Role | Can do |
| --- | --- |
| Visitor | Browse portfolio, blog, course catalogue and course pages; use the contact form; verify certificates |
| Learner | Enroll and pay, watch lessons, join live classes, submit assignments, take quizzes, earn certificates |
| Instructor | Apply, get approved, create courses and cohorts, schedule and run live classes, grade work, see earnings and payouts |
| Admin | Everything: approve instructors, manage courses and users, see payments and commission, record manual bank transfers, edit portfolio content |

### Non-negotiables

- Mobile-first: most learners are in Nigeria on phones and 4G. Every page works at 375 px wide.
- The browser never decides who has paid or who may watch. The API, the payment webhook and the database do.
- TypeScript strict mode in every package. No `any`, no unused code, no TODOs left in finished phases.
- Accessible to WCAG 2.2 AA: real buttons and links, labels on every input, visible focus, 4.5:1 text contrast.
- One source of truth for data shapes: Zod schemas in `packages/shared`, used by the API to validate and by the web app to type and validate forms.

---

## 2. Tech stack and project structure

Use the latest stable version of each tool. Use pnpm workspaces + Turborepo.

| Layer | Use |
| --- | --- |
| Monorepo | pnpm workspaces, Turborepo, shared `tsconfig` and ESLint presets |
| Frontend | Next.js (App Router, React Server Components), TypeScript strict |
| UI | Tailwind CSS, shadcn/ui (restyled to section 3 tokens), Framer Motion, lucide-react |
| Client data | TanStack Query for interactive client-side data and mutations; server components fetch directly from the API |
| Forms | React Hook Form + Zod schemas from `packages/shared` |
| Backend | Node.js + Express, TypeScript strict, organised by feature module |
| Database | MongoDB Atlas (replica set, so multi-document transactions work) with Mongoose ODM |
| Search | Atlas Search index on courses; a MongoDB `$text` index as the local-development fallback |
| Auth | Built into the API: email + password (argon2id), email magic link, Google and GitHub OAuth (Arctic library), short-lived access JWT + rotating refresh token, both in httpOnly cookies |
| Payments | Paystack (NGN, subaccounts and split payments, transfers); Stripe Connect Express for USD (Phase 8) |
| Live classes | LiveKit Cloud (`livekit-server-sdk` in the API, `@livekit/components-react` in the web app), recording via LiveKit Egress to Cloudflare R2 |
| Recorded video | Bunny Stream with signed playback URLs |
| Files | Cloudflare R2 (S3 API) for resources, avatars, certificate PDFs |
| Email | Resend + React Email (templates live in the API) |
| Background jobs | Inngest (Express adapter) |
| Rate limiting | Upstash Redis + `@upstash/ratelimit` |
| PDF certificates | `@react-pdf/renderer` (in the API) |
| Content | MDX files for blog posts and case studies (in the web app) |
| Logging | pino + pino-http in the API |
| Testing | Vitest + Supertest + `mongodb-memory-server` (replica-set mode) for the API; Vitest + Testing Library for web; Playwright end to end |
| Monitoring | Sentry (web and API), PostHog (web) |
| Hosting | Web on Vercel; API on Render, Railway or Fly.io (a long-running Node server); database on MongoDB Atlas in the region closest to Nigeria |

### Folder structure

```
nexatech/
├─ apps/
│  ├─ web/                                # Next.js frontend
│  │  ├─ content/
│  │  │  ├─ blog/*.mdx
│  │  │  └─ projects/*.mdx                # case studies (SmartBudget, NexaTech platform)
│  │  ├─ public/
│  │  ├─ src/
│  │  │  ├─ app/
│  │  │  │  ├─ (portfolio)/               # /, /projects, /projects/[slug], /about, /blog, /contact
│  │  │  │  ├─ (academy)/                 # /academy, /courses, /courses/[slug], /checkout/[courseId], /checkout/return, /teach, /verify/[serial]
│  │  │  │  ├─ (auth)/                    # /signup, /login, /reset-password, /verify-email, /auth/callback
│  │  │  │  ├─ (learn)/                   # /dashboard, /learn/[course]/[lesson], /live/[sessionId], /certificates
│  │  │  │  ├─ (instructor)/              # /instructor, /instructor/courses/[id], /instructor/grading, /instructor/earnings
│  │  │  │  ├─ (admin)/                   # /admin, /admin/instructors, /admin/courses, /admin/payments, /admin/users, /admin/coupons
│  │  │  │  ├─ layout.tsx, not-found.tsx, error.tsx
│  │  │  │  └─ globals.css                # design tokens (section 3)
│  │  │  ├─ components/
│  │  │  │  ├─ ui/                        # design-system primitives (Button, Input, Tabs, Badge…)
│  │  │  │  ├─ shared/                    # Logo, SiteNav, AcademyNav, AppSidebar, Footer
│  │  │  │  ├─ portfolio/                 # CodeWindow, ProjectCard, GitHubActivity
│  │  │  │  ├─ academy/                   # CourseCard, TrackTile, EnrollCard, Syllabus
│  │  │  │  ├─ learn/                     # LiveBanner, LessonOutline, VideoPlayer, Certificate
│  │  │  │  ├─ live/                      # Lobby, Stage, ParticipantStrip, ChatPanel, ControlBar
│  │  │  │  ├─ instructor/                # CourseBuilder, GradingQueue, EarningsChart
│  │  │  │  └─ admin/                     # ApplicationsList, PaymentsTable
│  │  │  ├─ features/                     # TanStack Query hooks per domain: useCourses, useCheckout, useProgress…
│  │  │  ├─ lib/
│  │  │  │  ├─ api.ts                     # typed fetch client (server + browser), forwards cookies, handles refresh
│  │  │  │  ├─ session.ts                 # getSession() from GET /v1/auth/me, cached per request
│  │  │  │  ├─ env.ts                     # Zod-validated public + server env
│  │  │  │  └─ mdx.ts, utils.ts
│  │  │  └─ middleware.ts                 # redirects signed-out users from (learn), (instructor), (admin)
│  │  ├─ next.config.ts, tailwind.config.ts
│  │  └─ .env.example
│  │
│  └─ api/                                # Express + Mongoose backend
│     ├─ src/
│     │  ├─ server.ts                     # starts HTTP server, connects DB, graceful shutdown
│     │  ├─ app.ts                        # express app: helmet, cors, cookies, pino-http, routes, error handler
│     │  ├─ config/
│     │  │  ├─ env.ts                     # Zod-validated env, fails fast
│     │  │  ├─ db.ts                      # mongoose.connect, sanitizeFilter, strictQuery
│     │  │  └─ logger.ts
│     │  ├─ middleware/
│     │  │  ├─ authenticate.ts            # reads access cookie, attaches req.user
│     │  │  ├─ requireRole.ts
│     │  │  ├─ requireEnrollment.ts
│     │  │  ├─ validate.ts                # validates body, query, params with shared Zod schemas
│     │  │  ├─ rateLimit.ts
│     │  │  ├─ rawBody.ts                 # raw body for webhook signature checks
│     │  │  └─ errorHandler.ts            # AppError → { ok:false, error }
│     │  ├─ modules/
│     │  │  ├─ auth/                      # signup, login, magic link, OAuth, refresh, logout, reset
│     │  │  ├─ users/                     # profile, delete account
│     │  │  ├─ portfolio/                 # contact messages, testimonials, portfolio content
│     │  │  ├─ catalog/                   # tracks, courses, cohorts, reviews, search
│     │  │  ├─ learning/                  # enrollments, lesson content, progress, notes, quizzes, submissions
│     │  │  ├─ live/                      # sessions, tokens, attendance, recordings
│     │  │  ├─ billing/
│     │  │  │  ├─ providers/              # PaymentProvider interface, paystack.ts, stripe.ts
│     │  │  │  ├─ checkout.service.ts
│     │  │  │  ├─ webhooks.controller.ts
│     │  │  │  ├─ coupons.*, payouts.*
│     │  │  ├─ instructors/               # applications, subaccounts, earnings
│     │  │  ├─ certificates/              # PDF generation, verification
│     │  │  └─ admin/                     # dashboards, audit log
│     │  │     (each module: *.model.ts, *.service.ts, *.controller.ts, *.routes.ts, *.test.ts, index.ts)
│     │  ├─ jobs/                         # Inngest functions
│     │  ├─ emails/                       # React Email templates
│     │  ├─ lib/                          # paystack, livekit, bunny, r2, redis, mailer, pdf, money, ids
│     │  └─ routes.ts                     # mounts every module under /v1
│     ├─ scripts/
│     │  ├─ seed.ts                       # admin, tracks, sample courses, sample instructor
│     │  └─ sync-indexes.ts               # Model.syncIndexes() for every model + Atlas Search definition
│     ├─ tests/
│     └─ .env.example
│
├─ packages/
│  ├─ shared/                             # used by web AND api
│  │  └─ src/
│  │     ├─ schemas/                      # Zod: auth, course, checkout, submission, application…
│  │     ├─ types/                        # DTOs inferred from schemas (CourseCard, CourseDetail, Me…)
│  │     ├─ enums.ts                      # Role, CourseFormat, PaymentStatus… (single definition)
│  │     ├─ money.ts                      # kobo/cents helpers and formatting
│  │     └─ api-result.ts                 # { ok: true, data } | { ok: false, error }
│  └─ config/                             # tsconfig bases, eslint config, prettier
│
├─ e2e/                                   # Playwright tests across web + api
├─ docker-compose.yml                     # local MongoDB as a single-node replica set (rs0)
├─ turbo.json, pnpm-workspace.yaml
└─ README.md
```

Module rules (API): routes → controller (HTTP only) → service (business rules) → model. A service may call another module's exported service functions, but never imports another module's model directly. Controllers never contain business logic.

Frontend rules: pages stay thin. Server components call `api.ts` with the incoming cookies forwarded; client components use the TanStack Query hooks in `features/`. The web app never talks to MongoDB, Paystack secrets, LiveKit secrets or R2 secrets directly.

---

## 3. Design system

Unchanged. Match the approved designs: dark-first, editorial, calm. Lime marks portfolio actions and primary buttons; violet marks anything academy. Put these tokens in `apps/web/tailwind.config.ts` and CSS variables, and never hard-code colors in components.

```ts
colors: {
  bg:        '#0B0D12',  // page
  surface:   '#141821',  // cards
  surface2:  '#10131A',  // insets, code
  line:      '#232836',  // borders
  lineStrong:'#3A4256',
  text:      '#F4F5F7',
  textSoft:  '#C9CEDA',
  textMuted: '#A3ABBD',  // passes 4.5:1 on bg and surface
  lime:      '#C6F432',  // primary CTA, text on it is bg
  violet:    '#8B7CFF',  // academy accent, text on it is bg
  violetBg:  '#151231', violetSurface: '#1D1940', violetLine: '#2E2766',
  danger:    '#FF6B6B', warning: '#F2A86B', info: '#6BD3F2',
}
fontFamily: { display: ['Space Grotesk'], sans: ['Inter'], mono: ['JetBrains Mono'] }
borderRadius: { card: '20px', input: '12px', pill: '999px' }
```

Rules

- Load fonts with `next/font/google`. Display headings 40–96 px with tight tracking; body 16–18 px, line height 1.6.
- Buttons are pills. Primary: lime background, dark text. Secondary: 1 px lineStrong border, textSoft text. Academy primary: violet.
- Logo: a rounded square (10 px radius) with an "N" drawn as one stroke path (`M11 23V11l12 12V11` in a 34×34 box), next to the wordmark "NexaTech" and the small caps label "Institute". Lime square on the portfolio, violet on the academy. One `<Logo variant="portfolio" | "academy" />` component.
- Shared layout components: SiteNav, AcademyNav (props: `active`; signed-in state from the session), AppSidebar (props: `role`, `active`), Footer.
- Touch targets at least 44 px. Inputs have visible labels. Focus ring: 3 px violet at 25% opacity.
- Motion: 200–400 ms, transform and opacity only, and none when `prefers-reduced-motion` is set.
- Performance budget: Largest Contentful Paint under 2.5 s on 4G; use `next/image`; no client JavaScript on static portfolio pages unless needed.

---

## 4. Data model (MongoDB)

### 4.1 How to use MongoDB well in this app

Design collections around how each screen reads data, not around tables:

1. **Embed what is read together and stays small.** A course's outline (modules → lesson titles and types) is shown on the course page and in the lesson sidebar every time, and a course has at most a few hundred lessons, so it is embedded in the course document. The instructor profile is 1:1 with the user, so it is embedded in the user.
2. **Give anything that grows without limit its own collection.** Enrollments, submissions, attendance, payments, reviews, notes and audit logs grow forever, so they are separate collections linked by `ObjectId`. Never let an array grow without a cap.
3. **Keep heavy or protected content apart.** Lesson bodies, quiz answers and resource links live in `lessonContents`, so catalogue queries stay light and protected content can only be read through an enrollment check.
4. **Denormalise counters you display a lot**, such as `course.stats.ratingAvg`, `course.stats.enrollments` and `cohort.seatsTaken`. Update them with atomic `$inc` in the same write that changes the source.
5. **Use transactions only where money or access changes.** Payment activation, refunds and instructor approval touch several collections, so they run inside `session.withTransaction()`. Atlas clusters are replica sets, so transactions work. Locally, run MongoDB as a single-node replica set (docker-compose) and use `MongoMemoryReplSet` in tests.
6. **Use unique indexes for idempotency.** `payments.reference`, `webhookEvents.eventId` and `enrollments (userId, courseId)` are unique, so a repeated webhook or a double click cannot create duplicates.
7. **Make guarded updates atomic.** Claim a cohort seat with `findOneAndUpdate({ _id, seatsTaken: { $lt: capacity } }, { $inc: { seatsTaken: 1 } })` and redeem a coupon the same way. If nothing matched, the seat or coupon is gone.
8. **Expire temporary data with TTL indexes.** Verification tokens, password reset tokens, refresh tokens and processed webhook IDs delete themselves.
9. **Use aggregation pipelines for dashboards.** Instructor earnings by month, admin KPIs and course completion rates come from `$match` → `$unwind` → `$group` pipelines on payments and enrollments, with indexes that match the `$match` stage.
10. **Store money as integers** (kobo for NGN, cents for USD). Never use floating-point numbers for money.

### 4.2 Collections

Use Mongoose with `timestamps: true`, `strict: true` and `versionKey` on every schema. Use `.lean()` for reads and select only the fields a screen needs. `passwordHash` is `select: false`.

| Collection | Shape (key fields) | Indexes |
| --- | --- | --- |
| `users` | `name`, `email`, `emailVerifiedAt`, `passwordHash` (select:false), `image`, `role` (LEARNER, INSTRUCTOR, ADMIN), `publicSlug`, `oauth: [{ provider, providerId }]` (max 2), `instructor?: { headline, bio, paystackSubaccount, stripeAccountId, commissionBps, approvedAt }`, `deletedAt?` | unique `email`; unique sparse `publicSlug`; unique sparse `oauth.provider + oauth.providerId`; `role` |
| `authTokens` | `userId?`, `email`, `purpose` (VERIFY_EMAIL, RESET_PASSWORD, MAGIC_LINK), `tokenHash`, `expiresAt`, `usedAt?` | unique `tokenHash`; TTL on `expiresAt` |
| `refreshTokens` | `userId`, `tokenHash`, `family`, `userAgent`, `ip`, `expiresAt`, `revokedAt?` | unique `tokenHash`; `userId`; TTL on `expiresAt` |
| `instructorApplications` | `userId`, `headline`, `bio`, `portfolioUrl`, `topics[]`, `courseIdea`, `sampleVideoUrl`, `bank: { code, name, last4, accountName }`, `status` (PENDING, APPROVED, DECLINED), `reviewedBy?`, `reviewedAt?` | unique `userId`; `status, createdAt` |
| `tracks` | `name`, `slug`, `order` | unique `slug` |
| `courses` | `slug`, `title`, `summary`, `description`, `outcomes[]`, `level`, `format` (LIVE_COHORT, SELF_PACED), `status` (DRAFT, IN_REVIEW, PUBLISHED, ARCHIVED), `price: { ngn, usd? }`, `coverUrl`, `trackId`, `instructorId` (users._id), `ownedByPlatform`, `modules: [{ _id, title, order, lessons: [{ _id, title, type (VIDEO, TEXT, QUIZ, ASSIGNMENT, LIVE, REPLAY), order, durationMin, isFreePreview, videoId?, dueAt?, required }] }]`, `stats: { enrollments, ratingAvg, ratingCount }`, `publishedAt` | unique `slug`; `status, trackId, publishedAt`; `instructorId, status`; Atlas Search index `courses_search` on title, summary, outcomes, track name (local fallback: `$text` on title + summary) |
| `lessonContents` | `courseId`, `lessonId`, `body` (MDX), `resources: [{ label, url, kind }]`, `quiz?: { questions: [{ prompt, options[], answerIndex }] }` | unique `lessonId`; `courseId` |
| `cohorts` | `courseId`, `startsAt`, `endsAt`, `capacity`, `seatsTaken`, `status` | `courseId, startsAt` |
| `enrollments` | `userId`, `courseId`, `cohortId?`, `status` (PENDING, ACTIVE, COMPLETED, REFUNDED, CANCELLED), `paymentId?`, `progress: { lessons: [{ lessonId, completedAt?, watchSeconds, quizScore? }], percent, lastLessonId }`, `completedAt?` | unique `userId, courseId`; `userId, status`; `courseId, status`; `cohortId` |
| `notes` | `userId`, `lessonId`, `courseId`, `body` | unique `userId, lessonId` |
| `submissions` | `userId`, `courseId`, `lessonId`, `instructorId`, `repoUrl`, `liveUrl?`, `status` (SUBMITTED, PASSED, NEEDS_WORK), `feedback?`, `gradedBy?`, `gradedAt?` | `instructorId, status, createdAt` (grading queue); `userId, lessonId` |
| `liveSessions` | `cohortId`, `courseId`, `instructorId`, `title`, `startsAt`, `durationMin`, `roomName`, `status` (SCHEDULED, LIVE, ENDED, CANCELLED), `egressId?`, `recordingUrl?`, `remindersSent: { day, quarterHour }` | unique `roomName`; `cohortId, startsAt`; `status, startsAt` |
| `attendance` | `sessionId`, `userId`, `joinedAt`, `leftAt?`, `minutes` | unique `sessionId, userId` |
| `payments` | `reference`, `userId`, `courseId`, `cohortId?`, `provider` (PAYSTACK, STRIPE, MANUAL), `amount`, `currency` (NGN, USD), `status` (PENDING, PAID, FAILED, REFUNDED), `coupon?: { code, percentOff }`, `split?: { instructorId, subaccount, commissionBps }`, `ledger: [{ type (GROSS, PROVIDER_FEE, PLATFORM_COMMISSION, INSTRUCTOR_SHARE, REFUND), amount, party }]`, `providerData`, `paidAt?`, `refundedAt?` | unique `reference`; `userId, createdAt`; `status, paidAt`; `split.instructorId, status, paidAt` |
| `webhookEvents` | `provider`, `eventId`, `type`, `receivedAt` | unique `provider, eventId`; TTL 30 days on `receivedAt` |
| `payouts` | `instructorId`, `amount`, `currency`, `reference`, `status`, `settledAt` | unique `reference`; `instructorId, settledAt` |
| `coupons` | `code`, `percentOff`, `maxUses?`, `used`, `expiresAt?`, `courseId?`, `active` | unique `code` |
| `certificates` | `serial`, `userId`, `courseId`, `courseTitle`, `learnerName`, `pdfUrl`, `issuedAt` | unique `serial`; unique `userId, courseId` |
| `counters` | `_id` (e.g. `certificate-2026`), `seq` | — (atomic `$inc` with upsert for serial numbers) |
| `reviews` | `userId`, `courseId`, `rating` (1–5), `comment` | unique `userId, courseId`; `courseId, createdAt` |
| `contactMessages` | `name`, `email`, `kind`, `budget?`, `message`, `ip` | `createdAt` |
| `notifications` | `userId`, `type`, `title`, `link`, `readAt?` | `userId, readAt, createdAt`; TTL 90 days |
| `auditLogs` | `actorId`, `action`, `target: { kind, id }`, `meta` | `actorId, createdAt`; `target.kind, target.id` |

Why the ledger is embedded in `payments`: it always has 4–5 entries and is written at the same moment as the payment status, so it is one atomic document update. Instructor earnings are an aggregation: `$match { 'split.instructorId': id, status: 'PAID' }` → `$unwind: '$ledger'` → `$match { 'ledger.type': 'INSTRUCTOR_SHARE' }` → `$group` by month.

Why progress is embedded in `enrollments`: it is bounded by the number of lessons in one course, it is always read with the enrollment, and updating one lesson is a single `$set` with `arrayFilters` (add the lesson entry with `$push` the first time).

### 4.3 Security rules for MongoDB

- Call `mongoose.set('sanitizeFilter', true)` and `mongoose.set('strictQuery', true)`, and validate every request with strict Zod schemas (unknown keys rejected), so operator injection like `{ "$gt": "" }` can't reach a query.
- Validate every id parameter as an ObjectId before querying.
- Never return documents straight from the database: map them to the DTOs in `packages/shared` so fields like `passwordHash`, quiz answers and `providerData` never leak.
- The Atlas database user for the API has `readWrite` on the app database only. Use IP access lists or private networking for the API host, and turn on Atlas backups.
- Never store full bank account numbers or card data. Paystack holds the account; store only the subaccount code and the last 4 digits.

### 4.4 Index management

`scripts/sync-indexes.ts` runs `Model.syncIndexes()` for every model and prints the Atlas Search index definition to create. Run it in CI before deploying the API. Set `autoIndex: false` in production.

---

## 5. Auth, roles and security

### Auth (lives in the API)

- Email + password (argon2id, at least 8 characters including a number), email magic link (Resend), Google and GitHub OAuth with the Arctic library (PKCE and state checked).
- On sign-in, the API sets two cookies on the shared parent domain (`.[your-domain]`): `nt_access` (JWT, 15 minutes) and `nt_refresh` (opaque random token, 30 days, rotated on every use, stored hashed in `refreshTokens`). Both are `httpOnly`, `Secure`, `SameSite=Lax`. If a refresh token is reused, revoke the whole token family.
- `GET /v1/auth/me` returns the current user DTO. The web app's `lib/session.ts` calls it once per request and passes the result to layouts.
- The web `api.ts` client retries once after calling `POST /v1/auth/refresh` when it gets a 401.
- Email must be verified before checkout. Reset and magic-link tokens expire in 30 minutes, are single use, and are stored hashed.
- Sign-up has a "learn / teach" switch. Teach creates a LEARNER account and sends the user to `/teach` to apply. Only an admin approval turns a user into an INSTRUCTOR.
- `scripts/seed.ts` creates one ADMIN from `ADMIN_EMAIL`.
- In development, run the web app on `localhost:3000` and the API on `localhost:4000`. Cookies are set for `localhost`, and CORS allows only `WEB_ORIGIN` with credentials.

### Access rules (enforced in the API, in one place)

- Middleware `authenticate`, `requireRole('INSTRUCTOR' | 'ADMIN')` and `requireEnrollment(courseIdParam)`. Every protected route uses them.
- The web `middleware.ts` redirects signed-out users away from (learn), (instructor) and (admin), but it is a convenience only; the API is the real check.
- Lesson content, video playback URLs, live room tokens and resources are only returned for an ACTIVE enrollment, the course's instructor, or an admin. Free-preview lessons are the exception.
- Instructors can only read and change their own courses, cohorts, sessions and submissions; services filter by `instructorId: req.user.id`.

### Security checklist

- Validate every input with shared Zod schemas in the API, even when the web app validated it.
- Rate limit with Upstash: login and magic link (5 per 15 min per IP + email), signup, password reset, contact form, checkout, bank resolve, live token.
- Verify webhook signatures before parsing: Paystack `x-paystack-signature` (HMAC SHA-512 of the raw body), Stripe signing secret, LiveKit `WebhookReceiver`. Webhook routes use the raw body parser.
- API: `helmet`, strict CORS (`WEB_ORIGIN` only, credentials true), CSRF protection by requiring a custom header (`X-Requested-With: nexatech`) on every state-changing request plus `SameSite=Lax` cookies, request size limits, pino logs without secrets or tokens.
- Web: Content-Security-Policy allowing only the API, Paystack, LiveKit, Bunny, R2 and PostHog domains; HSTS; `Permissions-Policy` with camera and microphone only on `/live/*`.
- Secrets only in environment variables, loaded through Zod-validated `env.ts` files that fail fast if one is missing.
- Write an `auditLogs` entry for admin actions: approvals, manual enrollments, refunds, role changes, coupon changes.
- Privacy and terms pages, and `DELETE /v1/users/me`: anonymise the user (keep payments for accounting with the name and email removed), delete notes, submissions, reviews and tokens.

---

## 6. Payments and instructor payouts

Put all payment logic in `apps/api/src/modules/billing` behind a `PaymentProvider` interface (`initialize`, `verify`, `refund`, `parseWebhook`) with `PaystackProvider` and, in Phase 8, `StripeProvider`. Read the current Paystack API docs before writing calls; do not guess endpoints.

### Instructor onboarding (admin approval, one transaction)

1. Resolve the bank account with Paystack's account-resolve endpoint and show the returned account name to the admin.
2. Create a Paystack subaccount with the instructor's bank details and `percentage_charge` equal to the platform commission (`commissionBps / 100`).
3. In a transaction: set `users.role = INSTRUCTOR`, fill `users.instructor`, set the application to APPROVED, and write an `auditLogs` entry. Then email the instructor.

### Checkout flow

1. `POST /v1/checkout` with `courseId`, `cohortId`, `currency`, optional `coupon`. Require a verified, signed-in user with no ACTIVE enrollment for that course.
2. Compute the price in the API from the course document and apply the coupon (validate only here; redeem it in the webhook).
3. In one transaction: claim a cohort seat with a guarded `$inc` (fail with "Cohort is full" if no match), then create the `payments` document (PENDING, unique `reference` like `NXT-<ulid>`) and upsert the `enrollments` document (PENDING).
4. Call Paystack initialize with amount, email, reference, `callback_url = WEB_URL/checkout/return`, and `subaccount` set to the instructor's code when the course is not platform-owned.
5. Return `{ authorizationUrl, reference }`. The web app redirects. On return it shows "Confirming payment…" and polls `GET /v1/checkout/status?ref=`; the webhook decides the result, not the return page.
6. A scheduled job releases seats for payments still PENDING after 30 minutes.

### Webhook `POST /v1/webhooks/paystack`

1. Use the raw body, verify the HMAC SHA-512 signature, and reject if it fails.
2. Insert `{ provider: 'PAYSTACK', eventId }` into `webhookEvents`. A duplicate-key error means the event was already handled: return 200 and stop.
3. On `charge.success`: call Paystack verify for that reference, then check amount and currency match the payment.
4. In one transaction: `findOneAndUpdate({ reference, status: 'PENDING' }, { status: 'PAID', paidAt, ledger: [...] })`; if it matched, set the enrollment to ACTIVE, redeem the coupon with a guarded `$inc`, and `$inc` `courses.stats.enrollments`.
5. After the commit, send the Inngest event `enrollment/activated` for emails and calendar invites.
6. On `refund.processed`: in a transaction set the payment and enrollment to REFUNDED, push a REFUND ledger entry, and free the cohort seat.
7. Always return 200 quickly after a verified event, and do slow work in Inngest.

### Other rules

- Free courses skip payment: `POST /v1/enrollments/free` creates an ACTIVE enrollment directly.
- Admins can record a manual bank transfer (`provider: MANUAL`) that activates an enrollment, in a transaction, with an audit log entry.
- Refund policy: [your policy, e.g. full refund before the first live session]. Admin triggers refunds from `/admin/payments`.
- The instructor earnings page uses the aggregation in section 4.2. Paystack settlements to their bank are shown as `payouts` documents synced by a daily job.
- Never show or handle card numbers. All card entry happens on Paystack's page or popup.

---

## 7. Live classroom, video, email and jobs

### Live classroom (`/live/[sessionId]`)

- Instructors schedule `liveSessions` for a cohort. Each gets a unique `roomName`.
- `POST /v1/live/:sessionId/token`: check access (ACTIVE enrollment in the cohort, the course's instructor, or admin) and that the session starts within 15 minutes or is LIVE. Return a LiveKit access token valid for 2 hours plus the LiveKit URL. Instructors get publish, screen-share and room-admin grants. Learners get publish (camera and mic) but no room admin.
- Lobby screen first: camera preview, mic and camera toggles, low-data mode (audio and screen share only), then Join class.
- In class: main stage (screen share or active speaker), participant strip, chat and people tabs (LiveKit data messages), raise hand, mute/remove participant for the instructor, leave. Use `@livekit/components-react` and restyle it to the design tokens.
- When the instructor joins, set the session LIVE and start LiveKit Egress room-composite recording to R2. `POST /v1/webhooks/livekit` upserts `attendance` minutes and, when the recording is ready, saves `recordingUrl` and pushes a REPLAY lesson into the course's module (a single `$push` on the course document).
- Use adaptive streaming and simulcast so learners on weak networks stay connected.

### Recorded video

- Instructors upload lesson videos to Bunny Stream with credentials from `POST /v1/uploads/video` (instructor of that course only). Save `videoId` on the embedded lesson.
- `GET /v1/lessons/:lessonId/playback` returns a signed Bunny URL that expires in 4 hours, after the enrollment check.
- Track `watchSeconds` (`POST /v1/progress`, at most every 15 s) and mark a lesson complete at 90% watched or when the learner clicks Mark complete. Recalculate `progress.percent` in the same update.

### Email (Resend + React Email, NexaTech branding, in the API)

Welcome and verify email, magic link, password reset, enrollment receipt, live class reminders (24 hours and 15 minutes before, with an .ics file), assignment graded, certificate issued, instructor application received, approved or declined, and new contact message (to admin).

### Background jobs (Inngest, served from `/v1/inngest`)

- `enrollment/activated`: receipt email, welcome to cohort, calendar invites, notification.
- `live/reminders`: cron every 5 minutes; finds sessions needing a reminder (`remindersSent` flags) and sends them.
- `checkout/release-stale`: cron every 10 minutes; payments PENDING over 30 minutes become FAILED and free their seats.
- `course/completed`: when every required lesson is complete and the final project PASSED, get the next serial from `counters` (`NXT-<year>-<0001>`), generate the certificate PDF (landscape, design from the canvas), upload it to R2, insert the `certificates` document, and email it.
- `payouts/sync`: daily, fetch Paystack settlements and upsert `payouts`.
- All jobs are idempotent and retry safely (use unique indexes and guarded updates, not "check then write").

---

## 8. Screens and routes

Build every screen below in `apps/web` to match the approved design canvas ([paste your NexaTech portfolio screens link here]). If you can't open it, follow the descriptions here and the tokens in section 3. Every page needs loading, empty and error states, and must work at 375 px.

| Route | Screen | Key contents | API it uses |
| --- | --- | --- | --- |
| `/` | Portfolio home | Sticky nav, hero with code card and two CTAs, stack badges, bento grid (about, location, GitHub activity, now teaching), selected work, academy band with 3 courses, services, testimonials, latest posts, "Have a project in mind?" band, footer | `GET /v1/courses?featured=1`, `GET /v1/testimonials`; MDX for projects and posts |
| `/projects` | Work | Filter pills (All, Web app, Mobile, Open source, Teaching) that filter on the client; project cards from MDX front matter | MDX only |
| `/projects/[slug]` | Case study | Meta row, hero image, sticky "On this page" table of contents, problem, architecture diagram, features, results, lessons, "Learn how I built this" course link, next project | MDX; `GET /v1/courses/:slug` for the linked course |
| `/about` | About | Portrait, intro, CV download, experience timeline, skills groups, academy callout | MDX / static |
| `/blog`, `/blog/[slug]` | Writing | MDX posts with code highlighting (Shiki), reading time, tags | MDX only |
| `/contact` | Contact | Project-type chips, name, email, budget, message; success state | `POST /v1/contact` |
| `/academy` | Academy home | Search, track tiles, featured courses, how it works, teach callout, FAQ accordion | `GET /v1/tracks`, `GET /v1/courses?sort=soonest&limit=4` |
| `/courses` | Catalogue | Search, filters (track, level, price, format), sort, pagination; filters live in the URL query | `GET /v1/courses?q=&track=&level=&format=&price=&sort=&page=` |
| `/courses/[slug]` | Course detail | Header band, outcomes, syllabus accordion, instructor card, reviews, sticky enroll card with cohort select and free-preview lesson | `GET /v1/courses/:slug`, `GET /v1/courses/:id/reviews`, `GET /v1/enrollments/me?courseId=` |
| `/signup`, `/login`, `/reset-password`, `/verify-email` | Auth | Split layout with violet brand panel; learn/teach switch; OAuth buttons; show/hide password; check-your-email states | `/v1/auth/*` |
| `/checkout/[courseId]`, `/checkout/return` | Checkout | Steps, currency switch (NGN/USD), method choice (card, bank transfer, USSD), coupon, order summary, "Pay with Paystack"; confirming and success states | `POST /v1/coupons/validate`, `POST /v1/checkout`, `GET /v1/checkout/status` |
| `/dashboard` | Learner dashboard | App sidebar, next live class banner with Join, continue-learning cards with progress, this week, assignments, certificates | `GET /v1/me/dashboard` (one aggregated response) |
| `/learn/[course]/[lesson]` | Lesson player | Video, tabs (Overview, Notes, Resources, Assignment), assignment submission, course outline with status, "Mark complete and continue" | `GET /v1/learn/:courseSlug/lessons/:lessonId`, playback, `PUT /v1/notes/:lessonId`, `POST /v1/progress`, `POST /v1/submissions`, `POST /v1/quizzes/:lessonId/attempts` |
| `/live/[sessionId]` | Live classroom | Lobby, then stage, participant strip, chat and people tabs, controls bar | `GET /v1/live/:id`, `POST /v1/live/:id/token` |
| `/certificates`, `/verify/[serial]` | Certificates | Certificate preview, verified panel, download PDF, add to LinkedIn, copy link; public verify page | `GET /v1/certificates/me`, `GET /v1/certificates/verify/:serial` |
| `/teach` | Apply to teach | Four-step wizard: about you, teaching, payout details (bank resolve), review; submitted state | `GET /v1/banks`, `POST /v1/banks/resolve`, `POST /v1/instructor-applications` |
| `/instructor/*` | Instructor app | Overview KPIs, earnings chart, grading queue, courses table, payouts; course builder (modules, lessons, drag to reorder, video upload, quiz builder), cohort and session scheduler, learners list | `/v1/instructor/*` |
| `/admin/*` | Admin app | KPIs, instructor applications (approve creates subaccount), courses review queue, users, payments table with filters and refund, manual bank transfer form, coupons, portfolio content | `/v1/admin/*` |

The course builder at `/instructor/courses/[id]` is not on the canvas. Design it with the same components: a left column of modules and lessons you can reorder, and a right panel to edit the selected lesson. Reordering sends the new order in one `PATCH` that rewrites the embedded `modules` array with optimistic concurrency (send the document version; return 409 if it changed).

---

## 9. API and environment

Base URL `/v1`. JSON only. Every response is `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }` (type in `packages/shared`). Lists use cursor pagination (`?cursor=&limit=`) except the catalogue, which uses page numbers so filters can be shared as links.

| Module | Method and path | Access | Purpose |
| --- | --- | --- | --- |
| auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me` | public / user | Accounts and sessions |
| auth | `POST /auth/magic-link`, `GET /auth/magic-link/verify`, `POST /auth/verify-email`, `POST /auth/password/forgot`, `POST /auth/password/reset` | public | Tokens by email |
| auth | `GET /auth/oauth/:provider`, `GET /auth/oauth/:provider/callback` | public | Google and GitHub |
| users | `PATCH /users/me`, `DELETE /users/me` | user | Profile, delete account |
| portfolio | `POST /contact`, `GET /testimonials` | public | Contact form, testimonials |
| catalog | `GET /tracks`, `GET /courses`, `GET /courses/:slug`, `GET /courses/:id/cohorts`, `GET /courses/:id/reviews`, `POST /courses/:id/reviews` | public / enrolled | Catalogue and reviews |
| learning | `POST /enrollments/free`, `GET /enrollments/me`, `GET /me/dashboard` | user | Enrollments and dashboard |
| learning | `GET /learn/:courseSlug/lessons/:lessonId`, `GET /lessons/:lessonId/playback`, `POST /progress`, `PUT /notes/:lessonId`, `POST /quizzes/:lessonId/attempts`, `POST /submissions` | enrolled | Learning |
| live | `GET /live/:sessionId`, `POST /live/:sessionId/token` | enrolled / instructor | Live classes |
| billing | `POST /coupons/validate`, `POST /checkout`, `GET /checkout/status` | verified user | Checkout |
| billing | `POST /webhooks/paystack`, `POST /webhooks/stripe`, `POST /webhooks/livekit` | signed by provider | Webhooks (raw body) |
| billing | `GET /banks`, `POST /banks/resolve` | user, rate limited | Bank list and name check |
| instructors | `POST /instructor-applications`, `GET /instructor-applications/me` | user | Apply to teach |
| instructors | `GET /instructor/overview`, `GET /instructor/earnings`, `GET/POST/PATCH /instructor/courses`, `POST /instructor/courses/:id/submit`, `GET/POST /instructor/cohorts`, `GET/POST/PATCH /instructor/sessions`, `GET /instructor/submissions`, `PATCH /instructor/submissions/:id` | instructor (own data) | Instructor app |
| uploads | `POST /uploads/sign`, `POST /uploads/video` | user / instructor | Signed R2 and Bunny uploads |
| certificates | `GET /certificates/me`, `GET /certificates/:id/pdf`, `GET /certificates/verify/:serial` | user / public | Certificates |
| admin | `GET /admin/overview`, `GET /admin/instructor-applications`, `POST /admin/instructor-applications/:id/approve`, `POST /admin/instructor-applications/:id/decline`, `GET /admin/courses`, `POST /admin/courses/:id/approve`, `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/payments`, `POST /admin/payments/:id/refund`, `POST /admin/payments/manual`, `GET/POST/PATCH /admin/coupons` | admin | Admin app |
| system | `GET /health`, `GET/POST/PUT /inngest` | public / Inngest | Health check, jobs |

The web app may use Next.js server actions as thin wrappers that call these endpoints (for progressive enhancement of forms), but all rules live in the API.

### `apps/api/.env.example`

```
NODE_ENV=development
PORT=4000
WEB_ORIGIN=http://localhost:3000
COOKIE_DOMAIN=localhost
MONGODB_URI=mongodb://localhost:27017/nexatech?replicaSet=rs0
JWT_ACCESS_SECRET=
REFRESH_TOKEN_PEPPER=
ADMIN_EMAIL=[you@email.com]
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
RESEND_API_KEY=
EMAIL_FROM="NexaTech Institute <hello@[your-domain]>"
PAYSTACK_SECRET_KEY=
PLATFORM_COMMISSION_BPS=2000
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
BUNNY_STREAM_LIBRARY_ID=
BUNNY_STREAM_API_KEY=
BUNNY_STREAM_TOKEN_KEY=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
R2_PUBLIC_URL=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=
SENTRY_DSN=
```

### `apps/web/.env.example`

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/v1
API_INTERNAL_URL=http://localhost:4000/v1
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
NEXT_PUBLIC_LIVEKIT_URL=
NEXT_PUBLIC_POSTHOG_KEY=
SENTRY_DSN=
```

### `docker-compose.yml` (local)

Run `mongo` with `--replSet rs0 --bind_ip_all`, plus an init step that calls `rs.initiate()` once, so transactions work locally exactly as on Atlas.

The API must start with only `MONGODB_URI`, `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER` and `WEB_ORIGIN` set. Every other service is optional in development: when its keys are missing, the endpoint returns a clear `NOT_CONFIGURED` error instead of crashing. The portfolio pages must work even if the API is down (they fall back to MDX content and hide the course sections). In development, Paystack runs in test mode.

---

## 10. Build phases and working rules

Build in eight phases. Finish one phase, run every check, report, and wait for me to say "Start the next phase". Each phase ends with a working app.

### Phase 1: Foundation

- [ ] pnpm + Turborepo monorepo, `packages/config`, `packages/shared` (enums, Zod schemas, ApiResult, money helpers)
- [ ] `apps/api`: Express app, env, pino, helmet, CORS, error handler, `/v1/health`, Mongoose connection with `sanitizeFilter`, docker-compose MongoDB replica set
- [ ] All Mongoose models from section 4.2 with indexes, `scripts/sync-indexes.ts`, `scripts/seed.ts` (admin, 2 tracks, 3 courses with modules and lesson contents, 1 sample instructor, 1 cohort)
- [ ] Auth in the API: signup (learn/teach), login, logout, refresh rotation, magic link, email verify, password reset, Google, GitHub, `authenticate` / `requireRole` / `requireEnrollment`
- [ ] `apps/web`: Next.js with section 3 tokens, fonts, Logo, SiteNav, AcademyNav, AppSidebar, Footer, base UI components, `api.ts`, `session.ts`, middleware, signup/login/reset pages wired to the API
- [ ] GitHub Actions: install, lint, typecheck, unit tests (API with `MongoMemoryReplSet`), build for every package

### Phase 2: Portfolio

- [ ] Home, projects with filters, case study (SmartBudget and NexaTech platform as MDX), about, blog, contact (`POST /v1/contact` with rate limit and email)
- [ ] SEO: metadata, Open Graph images, sitemap, robots, JSON-LD for Person

### Phase 3: Academy catalogue

- [ ] Academy home, catalogue with URL filters and search (`$text` locally, Atlas Search in production behind one `searchCourses` service), course detail with syllabus and free preview, free-course enrollment

### Phase 4: Payments

- [ ] Checkout with Paystack (test mode), seat claiming, return page with polling, webhook with signature check, `webhookEvents` dedupe and transactional activation, ledger, coupons, receipt email, stale checkout release job
- [ ] Unit tests for price calculation, coupon rules, seat claiming under concurrency, and the webhook handler (including a duplicate delivery and an amount mismatch)

### Phase 5: Learning

- [ ] Learner dashboard (`/v1/me/dashboard` aggregation), lesson player with Bunny signed playback, progress, notes, quizzes (answers checked in the API, never sent to the browser), assignment submission, completion rules, certificate PDF with `counters` serials, `/verify/[serial]`

### Phase 6: Live classroom

- [ ] Session scheduling, token endpoint, lobby, classroom UI, recording to R2, attendance, replay lessons, reminder emails with .ics

### Phase 7: Instructor marketplace

- [ ] Apply-to-teach wizard with bank resolve, admin approval transaction that creates the Paystack subaccount, split payments on checkout, instructor overview and earnings aggregation, course builder with optimistic concurrency, grading queue, payouts sync

### Phase 8: Admin, USD and launch hardening

- [ ] Admin app (applications, course review, users, payments, refunds, manual transfers, coupons, audit log), Stripe for USD
- [ ] Security headers and CSP, rate limits everywhere listed, CSRF header check, privacy, terms, delete account
- [ ] Playwright end-to-end tests: sign up → enroll in a paid course (Paystack test card) → watch a lesson → submit an assignment → instructor grades it; instructor applies → admin approves
- [ ] Sentry (web + API), PostHog, Lighthouse 90+ on home, catalogue and course pages (mobile), accessibility check with axe, deploy guide in the README (Vercel for web, Render/Railway/Fly for API, Atlas setup: cluster, database user, network access, backups, Search index)

### Working rules

1. Before writing code in each phase, give me a short plan: files you'll create or change and anything you need from me (keys, decisions).
2. Read the current official docs for MongoDB, Mongoose, Paystack, LiveKit, Bunny, Arctic and Inngest before using their APIs. Don't invent endpoints or options.
3. Don't add dependencies outside section 2 without asking me first.
4. No placeholder logic, mock data in production code, or TODOs at the end of a phase. Seed data belongs in `apps/api/scripts/seed.ts` only.
5. Any write that touches money, enrollment access or roles across more than one document runs in a MongoDB transaction. Any "check then write" race is replaced by a guarded atomic update or a unique index.
6. After each phase run `lint`, `typecheck`, `test` and `build` for every package, and fix every error before reporting.
7. Commit at the end of each phase with a clear message, e.g. `feat(payments): paystack checkout and webhook`.
8. End each phase with a short report: what works, how to test it by hand (with test card details from Paystack's docs), and the environment variables it needs.
9. If something in this prompt conflicts with an official API or is unclear, stop and ask me instead of guessing.