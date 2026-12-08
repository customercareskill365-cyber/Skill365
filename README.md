# Skill 365 — Learning Management System (LMS) PWA

A full-stack **Progressive Web App (PWA)** built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS** (Light & Dark mode using the Skill 365 Stitch design tokens), and **Prisma ORM** backed by **SQLite** (ready to switch to PostgreSQL via `DATABASE_URL`).

## Features

- **Stitch Design System & Dark Mode:** Exact royal-blue (`#0037B0`), slate-navy (`#1A1B23`), warm coral-orange (`#A73400`), `Wix Madefor Display`, `Instrument Sans`, and `Source Code Pro` tokens across Light and Dark modes.
- **PWA Ready:** Web App Manifest (`/manifest.webmanifest`), custom app icons, Service Worker (`/sw.js`) with app-shell caching, `/offline` fallback route, explicit "Save Offline" support for course notes and prompt libraries, install prompt banner, and mobile bottom navigation bar.
- **Public Catalog & Detail Flows:**
  - Homepage (`/`) featuring Hero, Recorded Courses, filterable Digital Products & Toolkits (`Templates`, `Prompts`, `Bundles`), and Upcoming Live Webinars.
  - Course Detail & Prototype Checkout (`/courses/[slug]`), Template Detail (`/products/templates/[slug]`), Prompt Library Detail (`/products/prompts/[slug]`), Bundle Detail (`/products/bundles/[slug]`), and Unified Cart Checkout (`/checkout`).
  - *Prototype Note:* No external payment SDK is wired; checkout validates inputs and unlocks enrollments, digital downloads, bundle contents, and webinar seats directly in the database.
- **3-Role Authentication & Portals:**
  - Sign In / Learner Self-Signup (`/signin`) with role tabs (`Learner`, `Trainer`, `Admin`), HTTP-only JWT cookies (`jose`), `bcryptjs` hashing, and optional Google/LinkedIn OAuth endpoints.
  - **Learner Workspace (`/dashboard`):** Active study stats, Continue Learning spotlight, course progress tracking, Lesson Player (`/learn/[slug]`), Verified Certificates (`/certificates/[code]` with print/PDF export), Interactive Prompt/Template viewers (`/downloads/...`), and Webinar Waiting Room (`/webinars/[slug]` with `.ics` calendar export).
  - **Trainer Portal (`/trainer`):** Create courses, manage modules/lessons, schedule/update live webinars, and respond to Student Q&A.
  - **Admin Portal (`/admin`):** Platform revenue/engagement analytics, catalog pricing & visibility management, user role/access controls, and the no-code **Site Editor** (see below).

## Admin Site Editor (no code)

Signed in as an **Admin**, open **Admin Portal → Site Editor** to change the whole customer-facing PWA without touching code. Changes are saved as a draft, shown instantly in a **live preview**, and go live for everyone only when you press **Publish** (with **Undo**, **Discard changes** and **Reset to original** at any time).

| Tab | What the Admin can change |
| --- | --- |
| **Branding** | Upload or replace the logo, logo size, icon tile, favicon, site name, tagline, footer text, copyright, contact email, WhatsApp number and social links (empty = hidden). |
| **Appearance** | Ready-made color themes, every light- and dark-mode color (with readability checks), heading and body fonts, corner style, default theme, footer style. |
| **Page Builder** | Home page blocks: drag-and-drop to reorder, show/hide, edit words and pictures, duplicate, remove, and add new blocks (text, picture banner, call to action, numbers, questions & answers). |
| **Navigation** | Header menu and footer links: add, rename, re-link, reorder by drag-and-drop, hide, set icons, open in new tab. |
| **Customer Options** | Turn learner sign-ups, the light/dark button, the Rabbit Mascot, the install-app prompt and the mobile bottom bar on or off; announcement bar; Contact page text, quick answers and form topics. |
| **Photos & Files** | Upload pictures (drag-and-drop, PNG/JPG/WebP/GIF/ICO up to 5 MB), describe them, copy links, delete unused ones. |
| **Messages** | Inbox of everything sent from the Contact page: read, add private notes, reply by email, mark replied, archive, delete. |

Courses, digital products and webinars are added, edited and removed in **Catalog & Pricing**; the Page Builder blocks show them automatically.

Under the hood: settings live in the `SiteSetting` table (validated with Zod in `src/lib/site-settings-schema.ts`), uploads in `MediaAsset` (served from `/api/media/:id`), and contact messages in `ContactMessage`. All editor APIs under `/api/admin/*` require the Admin role.

## Course launch editor (Trainers & Admins)

Open **Trainer Portal → Course launch editor** (or **Admin → Catalog & Pricing → Launch editor**), at `/trainer/launch`.

- **Start from a template:** Blank, Mini course, Masterclass, 4-week bootcamp, or any template you saved. New courses start as drafts until **Launch course** is pressed.
- **Name & price:** course name, summary, description, price in ₹, category, level, length, "what you will learn". Admins can also feature a course on the home page.
- **Thumbnail & videos:** upload or pick a thumbnail picture, a short looping thumbnail video, and a preview video (YouTube/Vimeo link or a short upload).
- **Lessons & videos:** paste a YouTube link (upload full lessons to YouTube as Unlisted) or upload a short clip for each lesson.
- **Resources:** notes, extra notes, sources, documents, templates and links, shown on each course's resource page at `/courses/<slug>/resources`. Items can be learners-only or visible to everyone.
- **Templates:** save a course as a template, download it as a `.json` file, or upload one.
- **Uploads:** every uploaded file with who uploaded it, when, and where it's used.

Limits: pictures 5 MB, documents 20 MB, short videos 50 MB. Uploaded files are stored on disk in `UPLOADS_DIR`, or by default in a `skill365-uploads` folder next to the database file when `DATABASE_URL` is an absolute path (so redeploys keep them). Lesson videos and resources can only be opened by Admins, the course's trainer and enrolled learners (free-preview lessons and "visible to everyone" items are open to all).

## Quick Start

```bash
npm install
cp .env.example .env
npm run setup
npm run dev
```

Open `http://localhost:3000`.

### Sample data (local only)

`npm run setup` fills a local database with sample courses, products and accounts so you can try every page. It never runs on the live site: demo data does not load in production unless `LOAD_DEMO_DATA=true` is set. There is no shared password: the seed prints a fresh one for the sample accounts each time it runs (set `DEMO_PASSWORD` to choose your own). The sample accounts use `@demo.skill365.test` addresses, which can never receive email.

Never run `npm run setup` or `npm run db:seed` against the live database: the seed deletes existing users and catalog data first.

### Deploying to a host (e.g. Hostinger, Render, Railway)

- **Build command:** `npm run build` · **Start command:** `npm start` · **Output directory:** `.next`
- Environment variables:
  - `DATABASE_URL` = `file:./prod.db` (SQLite file inside `prisma/`)
  - `AUTH_SECRET` = a long random string (e.g. from `openssl rand -base64 32`)
  - `NEXT_PUBLIC_APP_URL` = your site address, e.g. `https://yourdomain.com` (reset emails link here)
  - `SMTP_USER` / `SMTP_PASS` = the mailbox that sends "Forgot password" emails (free: a Gmail address and its App Password). Optional: `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default `465`), `MAIL_FROM_NAME` (default `Skill 365`). Without these, "Forgot password" tells people to contact you instead.
- On every server start (however the host launches it) the app creates/updates the database tables automatically and loads the demo accounts **only when the database is empty**, so restarts and redeploys keep your data.

### Switching to PostgreSQL

Update `provider = "postgresql"` in `prisma/schema.prisma`, set `DATABASE_URL` in `.env`, and run `npm run setup`.
