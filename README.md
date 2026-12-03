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
  - **Admin Portal (`/admin`):** Platform revenue/engagement analytics, catalog pricing & visibility management, and user role/access controls.

## Quick Start

```bash
npm install
cp .env.example .env
npm run setup
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts

All seeded accounts share the password **`Skill365!2026`**:

| Role | Name | Email | Portal |
| --- | --- | --- | --- |
| Learner | Jordan Taylor | `learner@skill365.edu` | `/dashboard` |
| Trainer | Elena Vance | `trainer@skill365.edu` | `/trainer` |
| Admin | Alex Rivera | `admin@skill365.edu` | `/admin` |

### Switching to PostgreSQL

Update `provider = "postgresql"` in `prisma/schema.prisma`, set `DATABASE_URL` in `.env`, and run `npm run setup`.
