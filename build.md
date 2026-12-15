# NexaTech · Design-to-Code Master Prompt

> **Portfolio + NexaTech Institute (academy and instructor marketplace)**
> One reference for designing and building every page, frontend and backend, in VS Code.
> Version 1.0 · December 2026 · Owner: [Your Name]

---

## How to use this file

1. Save it in the root of your project as **`CLAUDE.md`** (Claude Code) or **`.github/copilot-instructions.md`** (GitHub Copilot). Your AI assistant then reads it automatically on every request.
2. Keep the design canvas open beside VS Code: **[paste your "NexaTech portfolio screens" canvas link here]**.
3. Build **one page at a time** using the ready-made prompts in **Section 14**. Example:
   > `Build the page /courses following CLAUDE.md sections 3–8 and page spec A2. Match the mockup "Course catalogue".`
4. Before you call a page done, run the **Definition of Done** in Section 15.
5. Replace everything in `[square brackets]` with real content before launch.

**Priority when things disagree:** the design canvas → this file → framework defaults. If the canvas and this file still disagree, ask before guessing.

---

## 0. Your role

You are a **senior product engineer and UI craftsman** on NexaTech. You turn mockups into production code that is pixel-faithful on desktop, excellent on a 375 px phone, accessible, fast on 4G, and secure on the server. You write strict TypeScript, small composable components, and server-side rules that never trust the browser. You explain decisions briefly and ask when a requirement is unclear.

**The product in one sentence:** a developer's portfolio that proves skill, joined to an academy where approved instructors teach live, in-app classes and get paid automatically through split payments.

**Brand idea:** *"Learn from the work, not the slides."* Every portfolio project can become a course, and every course ends in a project the learner ships.

---

## 1. Tech stack (fixed)

| Layer | Choice |
| --- | --- |
| Framework | Next.js (App Router, Server Components, server actions), TypeScript `strict` |
| Styling | Tailwind CSS + CSS variables from Section 3; shadcn/ui primitives restyled to the tokens |
| Motion | Framer Motion (transform and opacity only) |
| Icons | lucide-react, 1.8 stroke, rounded caps |
| Forms | React Hook Form + Zod (one schema shared by client and server) |
| Database | PostgreSQL (Neon) + Prisma |
| Auth | Auth.js v5: Google, GitHub, magic link, email + password (argon2id) |
| Payments | Paystack (NGN, subaccounts for split payouts); Stripe for USD later |
| Live classes | LiveKit Cloud + `@livekit/components-react` |
| Recorded video | Bunny Stream (signed URLs) |
| Files | Cloudflare R2 |
| Email | Resend + React Email |
| Jobs | Inngest |
| Rate limits | Upstash Redis |
| Content | MDX for blog posts and case studies |
| Tests | Vitest, Playwright, axe |
| Hosting | Vercel |

Use the latest stable versions. Do not add other libraries without asking.

---

## 2. Brand and logo

**Names:** the portfolio is branded with your name and the NexaTech mark; the academy is **NexaTech Institute**.

**Voice:** confident, plain, encouraging. Short sentences. Talk to the reader as "you". No hype words ("revolutionary", "cutting-edge"). Buttons say what happens: "Enroll now", "Join class", "Submit for review".

**Logo component** — `<Logo variant="portfolio" | "academy" size={34} withWordmark />`

```tsx
// Mark: rounded square + one-stroke "N"
<svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
  <rect width="34" height="34" rx="10" fill={variant === "academy" ? "var(--violet)" : "var(--lime)"} />
  <path d="M11 23V11l12 12V11" stroke="var(--bg)" strokeWidth="3.2" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
</svg>
// Wordmark (stacked, line-height 1.05):
//   "NexaTech"  → Space Grotesk 700, 18px, tracking -0.01em, color --text
//   "Institute" → Inter 11px, uppercase, tracking 0.18em, color --text-muted
```

- **Lime mark** on portfolio pages. **Violet mark** on academy and app pages.
- On light backgrounds (the certificate), use a dark square with a lime "N".
- The whole logo is a link to the home of its section, with `aria-label="NexaTech Institute home"`.

---

## 3. Design tokens

Put these in `src/app/globals.css` and map them in `tailwind.config.ts`. **Never hard-code hex values in components.**

```css
:root {
  /* Surfaces */
  --bg: #0B0D12;              /* page background */
  --bg-deep: #07080C;         /* live classroom only */
  --surface: #141821;         /* cards, inputs on bg */
  --surface-2: #10131A;       /* insets, code, sidebar */
  --surface-3: #1C2130;       /* chips, tags, dividers on cards */

  /* Lines */
  --line-soft: #1C2130;       /* header and section dividers */
  --line: #232836;            /* card borders */
  --line-input: #2C3243;      /* input borders, ghost buttons */
  --line-strong: #3A4256;     /* hover borders, secondary buttons */

  /* Text */
  --text: #F4F5F7;
  --text-soft: #C9CEDA;       /* body on dark, nav links */
  --text-muted: #A3ABBD;      /* supporting text (4.5:1 on bg and surface) */
  --text-subtle: #7D8699;     /* eyebrow labels only, 13px+ */

  /* Portfolio accent: lime */
  --lime: #C6F432;
  --lime-hover: #D6FF55;
  --lime-soft: rgba(198, 244, 50, 0.14);
  --lime-text: #D9F77F;       /* lime-tinted text on dark */
  --lime-deep: #1A2208;       /* lime-tinted card fill */

  /* Academy accent: violet */
  --violet: #8B7CFF;
  --violet-soft: rgba(139, 124, 255, 0.16);
  --violet-text: #B7ADFF;     /* eyebrows on dark */
  --violet-body: #C4BDF5;     /* body text on violet-bg */
  --violet-strong-text: #DCD7FF;
  --violet-bg: #151231;       /* academy bands, auth panels */
  --violet-surface: #1D1940;  /* cards on violet-bg */
  --violet-line: #2E2766;

  /* Status */
  --danger: #FF6B6B;          /* live dot, leave, errors */
  --warning: #F2A86B;         /* due dates, pending */
  --info: #6BD3F2;
  --success: var(--lime);

  /* Shape */
  --radius-card: 20px;
  --radius-panel: 24px;       /* big bands, enroll card */
  --radius-band: 28px;        /* full-width CTA bands */
  --radius-tile: 14px;
  --radius-input: 12px;
  --radius-pill: 999px;

  /* Focus */
  --focus-ring: 0 0 0 3px rgba(139, 124, 255, 0.25);
}
```

**Colour rules**

- **Lime = action.** Primary buttons, "Read case study →" links, success, progress bars on the learner side.
- **Violet = academy.** Academy eyebrows, the academy band, course format badges, active nav items in the app, live-class banners.
- Text on lime or violet fills is always `--bg` (dark), never white.
- One accent per component. Never put a gradient behind text. The only gradients allowed are the soft blurred glow behind hero visuals and the video-player scrim.

---

## 4. Typography

Load with `next/font/google`: **Space Grotesk** (500, 600, 700), **Inter** (400, 500, 600), **JetBrains Mono** (400, 500).

| Token | Font | Size | Weight | Line height | Tracking | Use |
| --- | --- | --- | --- | --- | --- | --- |
| `display-xl` | Space Grotesk | clamp(44px, 6vw, 80px) | 700 | 1.02 | -0.03em | Home hero H1 |
| `display-l` | Space Grotesk | clamp(40px, 5vw, 64px) | 700 | 1.0 | -0.03em | Page H1 (Work, All courses) |
| `h2` | Space Grotesk | 44–48px | 600–700 | 1.05 | -0.02em | Section titles |
| `h3` | Space Grotesk | 22–26px | 600 | 1.2 | 0 | Card titles |
| `h4` | Space Grotesk | 19–20px | 600 | 1.25 | 0 | Small card titles |
| `body-l` | Inter | 19px | 400 | 1.6 | 0 | Hero and page intros |
| `body` | Inter | 16–17px | 400 | 1.6 | 0 | Default |
| `body-s` | Inter | 14–15px | 400 | 1.5 | 0 | Meta, captions |
| `eyebrow` | Inter | 13px | 500–600 | 1.4 | 0.14em, uppercase | Section labels |
| `mono` | JetBrains Mono | 12–14px | 400–500 | 1.6 | 0 | Stack badges, numbers like 01, references |
| `stat` | Space Grotesk | 30–48px | 700 | 1.0 | 0 | KPI numbers |

Accent words in a headline use `<span class="text-lime">` (portfolio) or `text-violet` (academy). Use only one accent span per headline.

---

## 5. Layout, spacing and breakpoints

- **Spacing scale:** 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 88, 96, 112 px.
- **Containers:** portfolio `max-w-[1200px]`, academy `max-w-[1240px]`, checkout and apply `max-w-[1100px]`, long reading `max-w-[820px]`; side padding 24px (20px on phones).
- **Section rhythm:** 72–96px top and bottom on desktop, 40–56px on mobile.
- **Card padding:** 20–32px. Gaps between cards: 16–24px.
- **Grids:** `grid-cols-[repeat(auto-fit,minmax(280px,1fr))]` for card grids, so they reflow without breakpoints. Two-column layouts are flex rows with `flex-wrap` (main `flex: 999 1 560px`, side `flex: 1 1 320px`) so the side column drops below on small screens.
- **App shell:** sidebar 248–260px + content; on screens under 1024px the sidebar becomes a top bar with a slide-in drawer.
- **Breakpoints:** design at **375, 768, 1280, 1440**. Nothing may scroll sideways except data tables (wrap them in `overflow-x-auto`).
- **Sticky elements:** the portfolio header (with `backdrop-blur-md` over `rgba(11,13,18,0.85)`), the case-study table of contents, and the course enroll card. Never sticky on phones.

---

## 6. Motion and interaction

- **Card lift:** hover → `translateY(-4px)` + border to `--line-strong` (portfolio) or `#4A4290` (academy), 200ms ease.
- **Buttons:** hover changes colour only (lime → `--lime-hover`). Active state scales to 0.98.
- **Page entry:** sections fade up 12px, 300ms, staggered 60ms, once, when they scroll into view.
- **Accordions and tabs:** height and opacity transitions, 200ms.
- **Success moments:** the enrollment confirmation and certificate earned use a check icon that scales in (spring). Confetti only on the certificate.
- **Respect `prefers-reduced-motion`:** turn off every transform and keep only opacity.
- Never animate layout properties (width, height, top) except accordion height.

---

## 7. Accessibility (WCAG 2.2 AA)

- Real `<button>`, `<a href>` and `<input>` with `<label>`. No click handlers on `div` or `span`.
- Icon-only buttons have `aria-label`. Decorative SVGs have `aria-hidden="true"`.
- Toggles use `aria-pressed`; tabs use `role="tablist"`, `role="tab"` and `aria-selected`; accordions use `aria-expanded`; wizard steps are an `<ol>` with `aria-current="step"`.
- Visible focus on everything: `--focus-ring` plus a violet border on inputs.
- Text contrast 4.5:1 (body) and 3:1 (24px+). Use `--text-muted`, never `--text-subtle`, for body copy.
- Touch targets at least 44 × 44px.
- Live classroom: captions toggle, keyboard shortcuts listed in a help dialog (M mute, V video, H raise hand), and screen-reader announcements for "hand raised" and "you were muted".
- Forms: errors appear under the field in `--danger` text with an icon, are linked with `aria-describedby`, and the first invalid field gets focus.

---

## 8. Component library

Build these in `src/components/ui` (primitives) and `src/components/shared` (layout). Every component accepts `className` and forwards refs.

### 8.1 Primitives

| Component | Anatomy and variants | States |
| --- | --- | --- |
| **Button** | Pill. `primary` (lime fill, dark text), `academy` (violet fill), `secondary` (1px `--line-strong` border, `--text-soft`), `ghost` (no border), `danger` (`--danger` fill), `dark` (bg fill on lime or violet bands). Sizes `sm` 36px, `md` 44px, `lg` 52px. Optional leading or trailing icon (arrow → for forward actions). | hover, active, focus, disabled (40% opacity), loading (spinner replaces icon, label stays) |
| **Chip / FilterPill** | Pill, 14px. Off: `--line-strong` border. On: accent fill (lime on portfolio, violet on academy), `aria-pressed`. | hover, selected |
| **Badge** | 12–13px, 600 weight, pill. `format` (violet soft), `level` (outline), `status-good` (lime soft + lime text), `status-warn` (warning soft), `status-muted` (`--surface-3`), `live` (danger soft + pulsing dot). | — |
| **TechBadge** | JetBrains Mono 12–13px, pill, `--surface-3` fill or 1px `--line` outline. | — |
| **Card** | `--surface`, 1px `--line`, `--radius-card`, padding 24–32. Variants: `academy` (violet-surface + violet-line), `inset` (`--surface-2`), `highlight` (lime-deep or violet fill). | hover lift when it is a link |
| **Input / Textarea / Select** | Label above (14px, 500, `--text-soft`), field 48px tall, `--surface` or `--bg` fill, 1px `--line-input`, `--radius-input`, 16px text (prevents iOS zoom). Helper text 13px muted. Password input has a Show/Hide button inside. | focus (violet border + ring), error, disabled |
| **Checkbox / Radio** | 18px, `accent-color: var(--violet)`, label to the right. Radio cards: full-width rows, 2px violet border and soft violet fill when selected. | — |
| **SegmentedControl** | Rounded container, `--surface` fill, 5px padding; selected segment is a violet fill. Used for learn/teach and NGN/USD. | — |
| **Tabs** | Underline tabs: 2px violet bottom border on the active tab. | — |
| **Accordion** | Row button with title and `+`/`−` or a lesson count; panel slides open. | — |
| **Stepper** | Numbered dots: done = lime with ✓, current = violet, upcoming = outline. Horizontal in checkout, vertical in the instructor application. | — |
| **ProgressBar** | 6–8px, `--surface-3` track, lime fill (learner) or violet fill (on violet cards). Includes a text label ("62% complete"). | — |
| **Avatar** | Circle with initials on `--violet-line` fill and `#CFC8FF` text, or an image. Sizes 34, 40, 44, 120. | speaking (2px lime ring) |
| **StatTile** | Label 13px muted, value in `stat` style, footnote 13px muted. Variants: neutral, lime-deep, violet. | — |
| **DataTable** | 13px muted header, 15px rows, 1px `--line` row dividers, right-aligned money, status badges, horizontal scroll under 768px. | empty, loading skeleton |
| **EmptyState** | Icon in a 64px rounded tile, title, one line, one action. | — |
| **Toast** | Bottom-right (bottom on mobile), `--surface` with a left status icon, auto-dismiss after 5s, `role="status"`. | — |
| **Dialog** | Centered, `--surface`, `--radius-panel`, focus trap, Esc closes. | — |
| **Skeleton** | `--surface-3` blocks with a slow shimmer (off with reduced motion). | — |
| **Image / PictureSlot** | `next/image` with a fixed aspect ratio and `--surface` placeholder until content exists. | — |

### 8.2 Shared layout components

| Component | Spec |
| --- | --- |
| **SiteNav** (portfolio) | Sticky, blurred. Logo (lime) left; links Work, About, Blog, Academy (with a violet "New" badge); lime "Hire me" pill. Active link is lime and 600 weight. Mobile: menu button (44px circle) opens a full-width panel with 28px Space Grotesk links and a full-width "Hire me". |
| **AcademyNav** | Logo (violet) left; links Academy, Courses, Live classes, Teach on NexaTech, Portfolio; active link has a 2px violet underline. Signed out: "Log in" + lime "Sign up free". Signed in: "My learning" + avatar. Props: `active`. Reads the session itself. |
| **AppSidebar** | `--surface-2` fill, right border. Logo + role label (Learning, Instructor, Admin). Role-based menu with icons; active item has a violet-soft background. Learners see a "Next live class → Join class" card. User block at the bottom. Props: `role`, `active`. |
| **Footer** | Portfolio: logo, © line, round 44px social icon buttons. Academy: © line + Terms, Privacy, Verify a certificate. |
| **SectionHeader** | Eyebrow + H2 + optional intro on the left; optional link or button aligned to the bottom right. |
| **CTABand** | Full-width, `--radius-band`, padding 56–72px. Lime band ("Have a project in mind?") or violet band ("Teach what you know"). Big headline left, `dark` buttons right. |

### 8.3 Domain components

| Component | Spec |
| --- | --- |
| **CodeWindow** | Card with three grey dots, a filename in mono, syntax-coloured code (keywords violet, functions lime, strings warning), and a footer status bar ("Build passed · deployed to production"). Used in the home hero. |
| **ProjectCard** | 220–240px visual (screenshot or drawn mini-UI), category + year, title, one line, TechBadges, "Read case study →". Whole card is a link. |
| **CourseCard** | 140–150px coloured cover with a format badge and a big translucent letter, track · level, title, "with [Instructor]", price + start date ("Starts [Date]" in lime). Whole card is a link. |
| **TrackTile** | 40px icon tile in the track's tint, name, course count. |
| **EnrollCard** | Sticky aside: preview tile with "▶ Preview free lesson", price (+ USD price), cohort select, "Enroll now" (lime, lg), "Save for later", what's included, "Secured by Paystack". |
| **LiveBanner** | Violet band: video icon tile, "Live class · starts in 25 min", title, course, dark "Join class" button. |
| **LessonOutline** | Modules with lesson rows: done (lime ✓), current (violet ▶ with violet-soft background), upcoming (outline). |
| **GitHubActivity** | 7-row grid of 10px squares, 5 lime shades, from the GitHub contributions API (cached 24h). |
| **Certificate** | Light paper (`#F7F6F1`), 1.414:1 ratio, violet left edge, faint violet ring, dark logo, name in Space Grotesk 700, signature line, serial + verify URL. Same layout used for the PDF. |
| **ClassroomStage / ParticipantTile / ControlBar** | See page A9. |

---

## 9. Page specs: Portfolio

Each spec lists sections **in order**, the components used, interactions, and what the backend supplies.

### P1 · Home — `/`
- **Sections:** SiteNav → Hero (availability pill with lime dot, `display-xl` H1 with lime accent words, intro, buttons "View my work" + "Join NexaTech Institute"; right: CodeWindow over a blurred violet glow) → Tech-stack strip (eyebrow "My stack" + TechBadges between two thin lines) → Bento grid (About tile 2 parts wide, "Based in" tile, GitHubActivity tile, full-width violet "Now teaching at NexaTech" tile) → Selected work (SectionHeader + 3 ProjectCards) → Academy band (violet-bg panel with logo eyebrow, H2 "Learn the skills I use every day.", 3 CourseCards, "Explore all courses") → Services (3 numbered columns divided by vertical lines) → Testimonials (2 quote cards: client with lime quote mark, student with violet) → Writing (list rows: title, tag, date) → Lime CTABand → Footer.
- **Backend:** featured projects (MDX front matter `featured: true`), 3 featured published courses, next cohort for the "Now teaching" tile, latest 3 posts, testimonials, cached GitHub contributions. Static generation with revalidation every hour.

### P2 · Work — `/projects`
- **Sections:** SiteNav (Work active) → eyebrow "Portfolio", `display-l` "Work", intro → FilterPills (All, Web app, Mobile, Open source, Teaching) → ProjectCard grid → dashed "Want to learn how these were built?" card with violet "Browse courses" → Footer.
- **Interaction:** filtering happens on the client and updates `?type=` in the URL.
- **Backend:** all projects from `content/projects/*.mdx`.

### P3 · Case study — `/projects/[slug]`
- **Sections:** "← All projects" → badges (Case study, category) → `display-l` title → `body-l` summary → 4-column meta row (Role, Timeline, Stack, Links) → 16:9 hero image → two columns: sticky "On this page" TOC (active section in lime) + article (The problem, Architecture diagram as three boxes with arrows and the middle one lime-highlighted, Key features as 3 numbered cards, Results as 3 big numbers with lime top borders, What I learned, violet "Learn how I built this" card linking to the related course) → "Next project" banner with a lime arrow circle → Footer.
- **Backend:** MDX with front matter (`role`, `timeline`, `stack`, `liveUrl`, `repoUrl`, `courseSlug`, `results[]`). The TOC is generated from headings, and the active section follows scroll (IntersectionObserver).

### P4 · About — `/about`
- **Sections:** Portrait (4:5, offset lime outline frame) + intro (eyebrow, H1, bio, "Download CV" lime with download icon, "Get in touch") → Experience timeline (left rail, lime dot for the current role) → Skills (4 cards of TechBadges) → violet "Why NexaTech Institute" band → Footer.
- **Backend:** content from MDX or the admin "Portfolio content" screen; CV PDF stored in R2.

### P5 · Contact — `/contact`
- **Left:** eyebrow, H1 "Let's build something.", intro, contact rows (Email, Book a call, WhatsApp) with ↗, response-time line with a lime dot.
- **Right card:** "Start a project" form: chips (Web app, Website, Team training, Course question), name, email, budget select, message, "Send message →". Success state: lime check circle, "Message sent", "Send another".
- **Backend:** server action `submitContact` → Zod check → rate limit (5/hour/IP) → save `ContactMessage` → email the admin through Resend → return `{ ok }`. Add a hidden honeypot field against spam.

### P6 · Mobile home (375–390px)
- Same content as P1, stacked: full-width buttons, horizontally scrolling stack chips, 2 project cards + "All projects", academy band with 2 courses, writing list, lime CTA, footer. The menu button opens the full-screen nav panel.

---

## 10. Page specs: NexaTech Institute

### A1 · Academy home — `/academy`
- **Sections:** AcademyNav → Hero (violet-soft pill "Live cohorts and self-paced courses", H1 "Learn tech skills by building **real products.**" (violet accent), intro, pill search bar with a lime "Search" button, "Popular" chips; right: live-class preview mock with a red live dot) → "Choose a track" (6 TrackTiles) → "Courses starting soon" (4 CourseCards) → "How NexaTech works" (3 numbered cards) → violet "For instructors" CTABand → FAQ accordion (first item open) → academy Footer.
- **Backend:** tracks with published course counts, next 4 cohorts by start date, FAQ from config.

### A2 · Course catalogue — `/courses`
- **Layout:** H1 "All courses" + intro, search (right) → left filter column (Track checkboxes, Level checkboxes, Price radios) + results (format pills All / Live cohort / Self-paced / Free, "Sort by" select, "9 courses" count, CourseCard grid, pagination).
- **Interaction:** every filter writes to the URL (`?track=frontend&level=beginner&format=live&sort=soonest&page=2&q=react`) so results can be shared. On mobile the filters open in a bottom sheet.
- **Backend:** `searchCourses(params)` with Postgres full-text search on title and summary, 12 per page, only `PUBLISHED` courses. Empty state: "No courses match. Clear filters."

### A3 · Course detail — `/courses/[slug]`
- **Header band** (violet-bg): breadcrumb, format + level badges, H1, summary, instructor avatar + name, length, live-class count, start date, "Certificate included".
- **Main:** "What you'll learn" (2-column ✓ list in a card) → Syllabus accordion (numbered modules; each lesson shows its type: Video, Live class, Quiz, Project) → Instructor card (photo, bio, "View portfolio →") → Reviews (star rating + quote cards).
- **Aside:** EnrollCard (sticky). If the user is already enrolled, it shows "Go to course" instead.
- **Backend:** course with modules, lessons (titles and types only, no content), instructor, upcoming cohorts with seats left, average rating. Free-preview lessons are playable without enrollment.

### A4 · Sign up — `/signup`
- **Left panel** (violet-bg): logo, headline and three ✓ perks that change with the learn/teach switch.
- **Right:** H1 "Create your account", "Already have one? Log in", SegmentedControl "I want to learn / I want to teach", Google + GitHub buttons, "or with email" divider, full name, email, password (Show/Hide, hint "Use 8 or more characters with a number"), terms checkbox, lime submit ("Create learner account" or "Create account and apply to teach").
- **Success state:** mail icon, "Check your email", "Continue to my dashboard", "Use a different email".
- **Backend:** `signUp` action → Zod → argon2id hash → create user (LEARNER) → send the verify email. When "teach" is chosen, redirect to `/teach` after verifying. Rate limit 5/hour/IP.

### A5 · Log in and reset — `/login`
- **Left:** form (Welcome back, OAuth buttons, email, password with "Forgot password?", "Keep me logged in", lime "Log in", "Email me a login link instead").
- **Reset state:** "← Back to log in", email, "Send reset link". **Sent state:** "Check your inbox", expires in 30 minutes.
- **Right panel** (violet-bg): "Pick up where you left off" preview card.
- **Backend:** Auth.js credentials + magic link; a reset token (hashed, single use, 30 minutes); always answer "If an account exists…" so attackers can't discover emails; rate limit 5 per 15 min per IP + email.

### A6 · Checkout — `/checkout/[courseId]`
- **Header:** small logo, Stepper (✓ Account → 2 Payment → 3 Start learning), "Secure checkout" lock.
- **Main:** H1 "Complete your enrollment", "Signed in as … · Not you?", currency SegmentedControl (Naira / US dollar), payment method radio cards (Debit card, Bank transfer, USSD; USD shows only International card), coupon field + "Apply", lime "Pay [amount] with Paystack", note "You'll finish payment in Paystack's secure window."
- **Aside:** Order summary (course tile, price, discount, total, refund policy).
- **Success** (`/checkout/return`): lime check, "You're enrolled!", receipt rows (course, amount, reference in mono), "Go to my course", "Download receipt". While the webhook hasn't arrived yet: "Confirming payment…" with a spinner, polling every 2s for up to 60s.
- **Backend:** see Section 12.3. Never collect card data in our UI.

### A7 · Learner dashboard — `/dashboard`
- **Shell:** AppSidebar (learner, "Dashboard").
- **Content:** greeting + progress line, "Browse courses" and notifications bell (lime dot when unread) → LiveBanner → "Continue learning" (course rows with cover tile, next lesson, ProgressBar) → two columns: "This week" (date chips + item + Live/Due/Quiz badge) and Assignments (Submit → / Passed) + certificate card.
- **Backend:** active enrollments with progress %, next live session within 7 days, upcoming due items, unread notification count, certificates.

### A8 · Lesson player — `/learn/[course]/[lesson]`
- **Top bar:** back button, course · module, lesson title, progress bar + %.
- **Main:** 16:9 player (Bunny HLS with captions, speed, quality and a dark scrim with controls) → Tabs (Overview, Notes, Resources, Assignment) + lime "Mark complete and continue →".
- **Assignment tab:** GitHub repo URL, live demo URL (optional), violet "Submit for review"; after submitting: a lime-tinted "Submitted for review" notice and, later, the instructor's feedback.
- **Right column:** LessonOutline for the course.
- **Backend:** `requireEnrollment`; signed playback URL from `/api/lessons/[id]/playback`; `markLessonComplete`, `saveNote` (autosaves after 800ms of no typing), `submitAssignment`, `submitQuiz` actions; progress updates every 15s while playing.

### A9 · Live classroom — `/live/[sessionId]`
- **Lobby:** big camera preview (avatar when the camera is off), Mic and Camera toggle pills (red when off), "Class is live" badge, title, "This class is recorded" note, "Low-data mode" checkbox, lime "Join class", "Back to dashboard".
- **In class** (`--bg-deep`): top bar (logo, title, red "REC 32:14", people count) → Stage (instructor screen share or active speaker, name tag, "Your hand is raised" lime chip) → participant strip (160 × 104 tiles, lime ring on the speaker) → right panel with Chat / People tabs and a message box → ControlBar (Mic, Camera, ✋ Raise hand (lime when on), Share screen (instructor only), red "Leave class").
- **Instructor extras:** mute participant, remove participant, lower all hands, start/stop recording, end class for everyone.
- **Backend:** `/api/live/[sessionId]/token` (access check, opens 15 min early) → LiveKit token with role grants; LiveKit webhook writes attendance and the recording; data channel for chat and hands.

### A10 · Certificate — `/certificates/[id]` and public `/verify/[serial]`
- **Left:** Certificate component. **Right:** "Verified certificate" lime panel (issued to, course, date, ID), "Download PDF" (lime), "Add to LinkedIn profile" (LinkedIn blue `#0A66C2`), "Copy verification link" (→ "Link copied ✓").
- **Backend:** the public page needs no login and shows only the name, course, date and serial; return 404 for unknown serials. The PDF is generated once and stored in R2.

### A11 · Apply to teach — `/teach`
- **Left:** eyebrow, H1, vertical Stepper (About you, What you'll teach, Payout details, Review and submit), violet "How you get paid" note ([X]% to you, [Y]% to NexaTech).
- **Right card**, one step at a time: (1) photo, headline, bio, portfolio link; (2) topic chips (multi-select), course idea, sample video link; (3) bank select from Paystack, 10-digit account number → resolved account name shown in a lime-tinted box, terms checkbox; (4) review rows with "Edit" → "Application sent" state. "Back" / "Continue" footer.
- **Backend:** `/api/banks` (cached list), `/api/banks/resolve` (rate limited), `applyToTeach` action (stores bank code + last 4 digits only; the full number goes straight to Paystack on approval). Email the applicant and the admin.

### A12 · Instructor dashboard — `/instructor`
- **Shell:** AppSidebar (instructor).
- **Content:** title + "Schedule a session" + lime "+ New course" → 4 StatTiles (earnings this month after commission, active learners, average rating, violet "Next live session · Start class") → earnings bar chart (last 6 months, current month lime) + Grading queue (Review → Graded ✓) → "My courses" DataTable (status badges Live / In review / Draft) → Recent payouts list.
- **Course builder** (`/instructor/courses/[id]`, not on the canvas; design it with these components): left column of modules and lessons with drag handles and "+ Add lesson"; right panel to edit the selected lesson (title, type, video upload with progress, MDX content, quiz builder, due date, free-preview toggle); top bar with the status badge and "Submit for review".
- **Backend:** ledger sums by instructor, enrollment counts, review averages, pending submissions, payouts; `createCourse`, `updateCourse`, `reorderLessons`, `scheduleSession`, `gradeSubmission` actions, each checking the instructor owns the course.

### A13 · Admin dashboard — `/admin`
- **Shell:** AppSidebar (admin).
- **Content:** title + period select → 4 StatTiles (gross sales, lime "Your commission", new learners, violet pending approvals) → Instructor applications (avatar, name, topic, "Watch sample video", Decline / Approve → "Approved · subaccount created") → Recent payments DataTable (reference in mono, learner, course, amount, your share, status) + "+ Record bank transfer".
- **Other admin pages:** courses review queue, users (change role, suspend), payments (filters, refund), coupons, portfolio content.
- **Backend:** `requireRole("ADMIN")` on everything; `approveInstructor` (creates the Paystack subaccount), `declineInstructor`, `approveCourse`, `refundPayment`, `recordManualPayment`, `createCoupon`; each writes an `AuditLog` row.

### Every page also needs
`loading.tsx` (skeletons shaped like the real layout), `error.tsx` (friendly message + "Try again"), an empty state wherever a list can be empty, `generateMetadata` (title "Page · NexaTech Institute", description, Open Graph image), and a 404 page in the brand style ("This page took a wrong turn", link home).

---

## 11. Backend reference

### 11.1 Folder structure

```
src/
├─ app/
│  ├─ (portfolio)/   page.tsx, projects/, about/, blog/, contact/
│  ├─ (academy)/     academy/, courses/, checkout/, teach/, verify/
│  ├─ (auth)/        signup/, login/, reset-password/, verify-email/
│  ├─ (learn)/       dashboard/, learn/[course]/[lesson]/, live/[sessionId]/, certificates/
│  ├─ (instructor)/  instructor/…
│  ├─ (admin)/       admin/…
│  └─ api/           auth/, checkout/, webhooks/, live/, lessons/, uploads/, banks/, inngest/
├─ modules/          identity, portfolio, catalog, learning, live, billing, instructors, certificates
│    └─ <module>/    index.ts (public API), queries.ts, actions.ts, schemas.ts, *.test.ts
├─ components/       ui/, shared/, plus one folder per domain
├─ lib/              db.ts, env.ts, email.ts, r2.ts, redis.ts, livekit.ts, bunny.ts, paystack.ts
└─ jobs/             Inngest functions
content/             blog/*.mdx, projects/*.mdx
prisma/              schema.prisma, seed.ts
emails/              React Email templates
```

Rule: pages and route handlers stay thin. Business rules live in `modules/*`, and a module never queries another module's tables directly.

### 11.2 Data model (summary)

`User` (role LEARNER | INSTRUCTOR | ADMIN) · `InstructorApplication` · `InstructorProfile` (paystackSubaccount, commissionBps) · `Track` · `Course` (format, level, status DRAFT | IN_REVIEW | PUBLISHED, priceNgn in kobo, priceUsd in cents) · `Cohort` · `Module` · `Lesson` (VIDEO | TEXT | QUIZ | ASSIGNMENT | LIVE, videoId, isFreePreview) · `QuizQuestion` · `Enrollment` (PENDING | ACTIVE | COMPLETED | REFUNDED; unique user + course) · `Progress` · `Submission` · `LiveSession` (roomName, recordingUrl) · `Attendance` · `Payment` (unique reference, status) · `LedgerEntry` (GROSS, PROVIDER_FEE, PLATFORM_COMMISSION, INSTRUCTOR_SHARE, REFUND) · `Payout` · `Coupon` · `Certificate` (unique serial) · `Review` · `ContactMessage` · `AuditLog` · Auth.js tables.

All money is stored as integers in the smallest unit. Never store card numbers or full bank account numbers.

### 11.3 API contracts

| Method | Route | Who | Returns |
| --- | --- | --- | --- |
| POST | `/api/checkout` | verified user | `{ authorizationUrl, reference }` |
| GET | `/api/checkout/status?ref=` | payment owner | `{ status: "PENDING" \| "PAID" \| "FAILED" }` |
| POST | `/api/webhooks/paystack` | Paystack (HMAC SHA-512) | 200 always after verifying |
| POST | `/api/webhooks/livekit` | LiveKit (signed) | 200 |
| POST | `/api/live/[sessionId]/token` | enrolled, instructor, admin | `{ token, url }` |
| GET | `/api/lessons/[id]/playback` | enrolled or free preview | `{ url, expiresAt }` |
| POST | `/api/uploads/sign` | signed-in, role-checked | `{ uploadUrl, fileUrl }` |
| GET | `/api/banks` | signed-in | `[{ name, code }]` |
| POST | `/api/banks/resolve` | signed-in, rate limited | `{ accountName }` |

Server actions return `{ ok: true, data } | { ok: false, error: { code, message, fields? } }` so forms can show field errors.

### 11.4 Rules that must never break

1. **Access:** `requireUser`, `requireRole`, `requireEnrollment` run first in every protected action, route and layout. Middleware alone is never enough.
2. **Payments:** the price is always calculated on the server. Only the verified webhook can activate an enrollment, inside a transaction, and only if the payment is still PENDING (so a duplicate webhook does nothing).
3. **Split payouts:** instructor courses pass the instructor's Paystack `subaccount`; platform courses pass none. Each payment writes the four ledger entries.
4. **Validation:** a Zod schema on every input, on the server.
5. **Rate limits:** login, magic link, signup, reset, contact, checkout, bank resolve, live token.
6. **Secrets:** only in environment variables, read through a Zod-validated `env.ts`.
7. **Audit:** every admin action writes an `AuditLog` row.

### 11.5 Environment variables

`DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID/SECRET`, `AUTH_GITHUB_ID/SECRET`, `ADMIN_EMAIL`, `RESEND_API_KEY`, `EMAIL_FROM`, `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `PLATFORM_COMMISSION_BPS`, `LIVEKIT_URL/API_KEY/API_SECRET`, `BUNNY_STREAM_LIBRARY_ID/API_KEY/TOKEN_KEY`, `R2_ACCOUNT_ID/ACCESS_KEY_ID/SECRET_ACCESS_KEY/BUCKET/PUBLIC_URL`, `UPSTASH_REDIS_REST_URL/TOKEN`, `INNGEST_EVENT_KEY/SIGNING_KEY`, `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_SITE_URL`.

The portfolio must run with only `DATABASE_URL` and `AUTH_SECRET`; other services show "not configured" in development instead of crashing.

---

## 12. Key flows (frontend + backend together)

### 12.1 Sign up → verify → first course
Signup form → `signUp` action → verify email (Resend) → link opens `/verify-email?token=` → session starts → `/dashboard` empty state "Pick your first course" → `/courses`.

### 12.2 Enroll in a free course
Course detail "Enroll now" (price 0) → `enrollFree` action → Enrollment ACTIVE → toast "You're in!" → redirect to the first lesson.

### 12.3 Enroll in a paid course
EnrollCard → `/checkout/[courseId]` → "Pay with Paystack" → `POST /api/checkout` (server price, coupon, capacity check, Payment + Enrollment PENDING in one transaction, Paystack initialize with `subaccount` when needed) → Paystack page → `/checkout/return?reference=` polls status → webhook `charge.success` → verify signature + verify transaction + amount → transaction: Payment PAID, Enrollment ACTIVE, ledger rows → Inngest `enrollment/activated` (receipt, calendar invite) → success screen.

### 12.4 Join a live class
Dashboard LiveBanner → `/live/[id]` lobby → "Join class" → token endpoint → LiveKit room → the instructor joining sets the session LIVE and starts recording → after class, the webhook saves the recording → a "Replay" lesson appears in the outline.

### 12.5 Become an instructor
`/teach` wizard → `applyToTeach` → admin sees the application → "Approve" → resolve bank, create the Paystack subaccount, set role INSTRUCTOR, audit log, email → the instructor's sidebar switches to the instructor menu.

### 12.6 Finish a course
Last required lesson complete + final project PASSED → Inngest `course/completed` → generate the PDF → upload to R2 → create the Certificate (serial `NXT-2026-0001`) → email → dashboard certificate card → `/verify/[serial]` is public.

---

## 13. Build order

| Phase | Pages and features | Done when |
| --- | --- | --- |
| 1 Foundation | Tokens, fonts, Logo, all primitives (Section 8.1), SiteNav, AcademyNav, AppSidebar, Footer, Prisma + seed, Auth (A4, A5) | Storybook-style `/dev/ui` page shows every component in every state; sign up, log in and reset work |
| 2 Portfolio | P1–P6 | Lighthouse mobile 90+ on `/`; contact form saves and emails |
| 3 Catalogue | A1, A2, A3, free enrollment | Filters live in the URL; free enroll works |
| 4 Payments | A6, webhook, ledger, coupons, receipts | Paystack test payment activates the enrollment; a duplicate webhook is ignored |
| 5 Learning | A7, A8, quizzes, assignments, A10 | Progress, submissions and certificates work end to end |
| 6 Live | A9, scheduling, recording, reminders | Two browsers can join, chat, raise hands; the replay appears |
| 7 Marketplace | A11, A12, course builder, split payouts | An approved instructor's course pays out through the split |
| 8 Admin and launch | A13 + admin pages, Stripe USD, security headers, e2e tests, Sentry, PostHog | Playwright suite passes; axe finds no serious issues; deployed |

---

## 14. Ready-to-use prompts for VS Code

Copy one at a time into Claude Code or Copilot Chat. Each one assumes this file is `CLAUDE.md`.

**Set up the design system**
```
Read CLAUDE.md sections 2–8. Set up globals.css tokens, tailwind.config.ts, next/font,
the Logo component and every primitive in 8.1 with all variants and states.
Create /dev/ui that renders each component in each state so I can compare it with the canvas.
Run lint, typecheck and build, then show me the file list.
```

**Build a page**
```
Build [route] following CLAUDE.md sections 3–8 and page spec [P1 / A3 / …].
Match the "[screen name]" mockup on the canvas: same section order, spacing, colours and copy.
Use only components from section 8 (add a new one to components/ only if needed, and tell me).
Include loading.tsx, error.tsx, empty states, metadata and a 375px layout.
Fetch data through modules/* functions; if a function doesn't exist yet, create it with types and a test.
```

**Build the backend for a page**
```
For page spec [A6], implement the backend described in sections 11 and 12:
Zod schemas, server actions or route handlers, Prisma queries in modules/*, access checks,
rate limits and unit tests (Vitest), including failure cases. Don't touch the UI except to wire it up.
```

**Review a page against the mockup**
```
Compare [route] with the "[screen name]" mockup and CLAUDE.md. List every difference in
layout, spacing, colour, type size, copy, states and accessibility, ordered by how noticeable it is.
Then fix them.
```

**Make it responsive**
```
Check [route] at 375, 768, 1280 and 1440px. Fix overflow, cramped spacing, touch targets
under 44px and anything that scrolls sideways. Keep the desktop design unchanged.
```

**Security pass**
```
Audit [module or route] against CLAUDE.md 11.4. Check access control, validation,
rate limits, webhook verification and secrets. Report each issue with the fix, then apply the fixes.
```

---

## 15. Definition of Done (every page)

- [ ] Matches the mockup at 1440px: section order, spacing, colours, type, copy
- [ ] Works at 375px with no sideways scrolling and touch targets of 44px or more
- [ ] Uses tokens only (no raw hex in components) and components from Section 8
- [ ] Loading, empty, error and success states are designed and reachable
- [ ] Every interactive element works with the keyboard and shows focus
- [ ] axe reports no serious or critical issues
- [ ] Server checks access and validates input; nothing sensitive is decided in the browser
- [ ] Metadata and Open Graph image set
- [ ] `lint`, `typecheck`, `test` and `build` pass
- [ ] Lighthouse mobile: Performance 90+, Accessibility 100 on public pages
- [ ] Placeholder text in [brackets] is listed in the pull request if it is still there

---

## 16. Content placeholders to replace

`[Your Name]` · `[Your city]` · `[you@email.com]` · `[+234 your number]` · `[username]` (GitHub) · `[₦ Price]` · `[$ Price]` · `[X] weeks` · `[Date]` · `[X]% / [Y]%` (instructor share / commission) · `[Your refund policy]` · `[Instructor name]` · testimonials · results numbers on case studies · `[your-domain]` · canvas link at the top of this file.

---

*Build it like the case study you'll show next: clear, fast, and something you're proud to teach from.*