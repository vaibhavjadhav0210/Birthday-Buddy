# Birthday Buddy 🎂

Your personal digital birthday assistant, gift planner, and wish manager built with **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **Supabase**, and **Web Push**.

## Features

- **Smart Dashboard**: Time-of-day greeting, summary metrics, Today's Birthdays with confetti celebration, Upcoming Birthdays, This Week, This Month, Quick Actions, and Surprise of the Day.
- **People Management**: Add, edit, and delete people with profile photo upload/compression, relationship categories (`Family`, `Friend`, `Best Friend`, `Relative`, `Teacher`, `Colleague`, `Other`), contact details, gift preferences, favourites, duplicate detection, and support for **unknown birth years**.
- **Smart Age Calculator**: Accurate calendar-based calculation for current age, turning age, next birthday date, and days remaining—accounting for leap years (**Feb 29 birthdays celebrate on Feb 28 in non-leap years**).
- **Birthday Calendar**: Interactive monthly calendar with profile avatars/initials, turning age, today highlight, upcoming sidebar, and `.ICS` calendar export.
- **Gift Planner**: Track gift ideas, estimated vs. actual spending, monthly budget, shopping links, status workflow (`Idea` → `Planned` → `Purchased` → `Wrapped` → `Given`), urgent gift reminders, and a year-round **"Gift Ideas to Remember"** section.
- **Birthday Wish Manager**: Editable wish templates across 6 categories (`Emotional`, `Funny`, `Short`, `Formal`, `Best Friend`, `Family`), automatic name insertion, clipboard copy, and **WhatsApp deep links** (`wa.me`) with an editable message preview.
- **Reminder & Notification System**: Customizable advance intervals (`30, 14, 7, 3, 1, 0` days + custom intervals), per-person overrides, timezone awareness (default `Asia/Kolkata`), deduplicated notification history, browser push notifications via Service Worker (`/sw.js`), and server-side cron dispatch (`/api/notifications/dispatch`).
- **Dual Persistence Mode**:
  - **Local Development Mode** (automatic when Supabase keys are omitted): Persistent IndexedDB + `localStorage` storage with sample demo data (and one-click removal).
  - **Supabase Cloud Mode**: Full PostgreSQL database with Row Level Security (RLS), Supabase Auth, and Supabase Storage for avatars.
- **Data Portability**: Export/Import JSON backups, export/import CSV, and export `.ICS` calendars.

---

## Technology Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + custom lavender/pink/purple design system
- **Icons**: Lucide React
- **Validation**: Zod + React Hook Form
- **Date & Timezone**: `date-fns` + `date-fns-tz`
- **Backend / Database / Auth / Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Notifications**: Service Worker + Web Push API (`web-push`)

---

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

   > Without `.env.local` Supabase credentials, Birthday Buddy automatically runs in **Local Development Mode** using persistent IndexedDB storage and realistic sample data (which you can remove anytime in **Settings**).

3. **Run typecheck & production build**:
   ```bash
   npx tsc --noEmit
   npm run build
   ```

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure as needed:

```env
# Supabase (Optional for local mode; required for cloud sync & auth)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Web Push VAPID Keys (Generate via: npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:you@example.com

# Cron Dispatch Secret
CRON_SECRET=a-strong-random-secret

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Supabase & Database Migration Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Copy and run the entire migration file:
   [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   This creates:
   - `user_settings`, `people`, `reminder_preferences`, `gift_ideas`, `birthday_wishes`, `notifications`, and `push_subscriptions` tables
   - Foreign keys, indexes, and `updated_at` triggers
   - **Row Level Security (RLS)** policies so each user can only access their own data
   - The `avatars` Storage bucket with user-scoped upload/delete policies
4. In **Authentication → Providers**, enable Email/Password (and optionally Google OAuth).
5. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.

---

## Scheduled Notifications & Web Push Setup

1. Generate VAPID keys:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Add `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, and `CRON_SECRET` to your environment variables.
3. **Scheduled Cron Job**:
   - `vercel.json` is preconfigured to call `/api/notifications/dispatch` every hour (`0 * * * *`).
   - On Vercel, set `CRON_SECRET` in Project Environment Variables; Vercel automatically sends `Authorization: Bearer <CRON_SECRET>`.
   - On other hosts (Railway, Render, self-hosted), schedule an hourly `POST` or `GET` request to `https://your-domain.com/api/notifications/dispatch` with header:
     ```
     Authorization: Bearer <CRON_SECRET>
     ```
   - Deduplication is enforced at both application level and PostgreSQL unique constraint (`unique (user_id, dedupe_key)`), preventing duplicate reminders.

---

## Deployment

1. Push the repository to GitHub.
2. Import into **Vercel** (or your preferred Next.js host).
3. Configure all environment variables from `.env.example`.
4. Deploy!
