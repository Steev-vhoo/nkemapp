# Nkem

**Keep your people close.**

Nkem is an AI app for strengthening relationships with partners, friends, family and coworkers, built for Accra. Add the people who matter, answer a few questions about each one, and Nkem helps you:

- **write messages** for any occasion, ready to copy or share to WhatsApp in one tap
- **ask better questions** (light, fun, deep, memories, future) to grow closer
- **find date and hangout ideas** around Accra that fit their interests and your budget in cedis
- **remember to reach out**, with nudges when it's been a while and upcoming birthdays on the dashboard

## Stack

- Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind CSS v4
- Postgres (Neon in production) with Drizzle ORM
- Better Auth: Google sign-in and 6-digit email codes (sent with Resend)
- Claude API (`claude-opus-5-5`) with structured outputs for all suggestions
- Hosted on Vercel

## Run it locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill it in. For local work you only need `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`. Without `RESEND_API_KEY`, sign-in codes are printed in the terminal. Without `ANTHROPIC_API_KEY`, the app works but suggestions show a "not set up" message.

3. Create the tables:

   ```bash
   npm run db:migrate
   ```

4. Start the app and open http://localhost:3000:

   ```bash
   npm run dev
   ```

## Deploy to Vercel

1. **Database:** in Vercel, open the project's **Storage** tab and add **Neon Postgres**. It sets `DATABASE_URL` for you.
2. **Environment variables** (Project → Settings → Environment Variables), using `.env.example` as the list:
   - `BETTER_AUTH_SECRET`: a long random string (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL`: your site address, e.g. `https://nkem.vercel.app`
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: from Google Cloud Console. Add `https://<your-site>/api/auth/callback/google` as an authorised redirect URI.
   - Email for sign-in codes, either:
     - `GMAIL_USER` and `GMAIL_APP_PASSWORD`: a Gmail address and an [app password](https://myaccount.google.com/apppasswords). Good for testing (about 500 emails a day).
     - or `RESEND_API_KEY` and `EMAIL_FROM`: from Resend, once you've verified a domain. If both are set, Gmail is used, so remove the Gmail settings when you switch.
   - `ANTHROPIC_API_KEY`: from the Claude Console
3. **Deploy.** Each deploy runs `vercel-build`, which applies any new database migrations and then builds the app.

## Book insights (licensed content)

Messages can draw on lessons from romance and relationship books, for example titles a publisher has licensed to Nkem. Insights live in the `book_insight` table, and messages that use one show "Inspired by *Book* by *Author*".

- Only add books you have written permission to use.
- Write each insight as a short lesson **in your own words**; don't paste passages. Nkem is instructed to express ideas freshly and never quote the books.
- `themes` controls who an insight is used for: `partner`, `close_friend`, `family`, `coworker`, `new`, or `any`.

Import them from a JSON file:

```bash
npm run insights:import -- data/insights.json
```

See `scripts/import-insights.ts` for the file format.

## Project layout

```
src/app/              pages (sign-in, onboarding, people, saved, me) and server actions
src/components/       shared UI (logo, avatar, wizard, buttons)
src/db/schema.ts      database tables
src/lib/ai.ts         prompts and Claude calls
src/lib/auth.ts       Better Auth setup (Google + email codes)
drizzle/              SQL migrations
```

## Daily limit

Each user can run `DAILY_GENERATION_LIMIT` suggestion requests per 24 hours (default 40), which keeps AI costs predictable.
