# Unstuck — P23 · Stuck at Question Three: Peer Doubt Resolution

Students post course/topic doubts that don't get lost in group chats, eligible peers discover and explain them,
and faculty moderate answers, merge repeated questions and curate a reusable knowledge base.

**Integration flow:** Doubt → Helper matching → Answer → Moderation / knowledge reuse

## Stack

| Layer      | Choice |
|------------|--------|
| App        | Next.js 15 (App Router, Route Handlers, standalone output), TypeScript |
| Database   | MongoDB 7 + Mongoose |
| State      | Zustand (`src/stores/*`, persisted doubt drafts) |
| UI         | shadcn/ui (Radix primitives + Tailwind CSS v4), Phosphor icons, sonner toasts, Schibsted Grotesk + Kalam (self-hosted via Fontsource) |
| Auth       | JWT (jose) in an httpOnly cookie, bcrypt hashes, role-based (student / faculty) |
| Validation | zod |
| Infra      | Docker multi-stage build + docker compose (mongo, seed, app) |

## Design

The interface is a student's notebook. Pages are ruled, with a red margin line; the margin holds handwritten
notes (status, fit, timestamps). Colour has meaning:

- **Blue ink** (`#1F2F7A`): students: questions, explanations, actions.
- **Red pen** (`#C42B22`): faculty only: ticks, "very good", crossed-out answers, merges, notes.
- **Highlighter** (`#FFE873`): what got solved.
- **Pencil** (`#676C7A`): secondary text.

Type is Schibsted Grotesk throughout, with Kalam (by the Indian Type Foundry) used only where a person "wrote"
something. Shared pieces live in `src/components/notebook.tsx` (`Row`, `MarginNote`, `StatusNote`, `FacultyMark`,
`RedTick`, …) and tokens are in `src/app/globals.css`.

## Quick start (Docker)

```bash
docker compose up --build -d mongo app
docker compose run --rm seed        # loads demo data (resets DB)
open http://localhost:3000
```

All demo accounts use password **`demo1234`** (one-click buttons are on the sign-in page):

| Account | Role |
|---|---|
| `aarav@demo.edu` | Student (asker) |
| `priya@demo.edu` | Student helper · CS201, CS301 |
| `rohan@demo.edu` | Student helper · MA102, PH101, EC201 |
| `meera@demo.edu` | Student |
| `faculty@demo.edu` | Faculty |

New faculty sign up with the invite code from `FACULTY_INVITE_CODE` (default `FACULTY-2026`).

## Local development

Needs Node 20+ and a running MongoDB (on a Mac: `brew services start mongodb-community`).

```bash
cp .env.example .env.local          # point MONGODB_URI at your MongoDB
npm install
npm run seed                        # reads .env.local; resets the DB and loads demo data
npm run dev                         # http://localhost:3000
```

`npm run build && npm start` runs the production build; it refuses to sign anyone in until `JWT_SECRET` is set.

## Deploy: GitHub + Vercel

Vercel runs the Next.js app; the database lives on MongoDB Atlas (the free M0 tier is enough).

1. **Database.** In [MongoDB Atlas](https://www.mongodb.com/atlas), create a free cluster and a database user.
   Under *Network Access*, allow `0.0.0.0/0`: Vercel's servers don't have fixed IP addresses.
   Copy the connection string and add the database name, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/stuck_at_q3?retryWrites=true&w=majority`.
2. **Load the demo data into Atlas** from your machine: put that string in `.env.local` as `MONGODB_URI`,
   then run `npm run seed`.
3. **Push to GitHub.**
   ```bash
   git init && git add . && git commit -m "Unstuck: peer doubt resolution (P23)"
   git branch -M main
   git remote add origin https://github.com/<you>/stuck-at-q3.git
   git push -u origin main
   ```
   `.gitignore` keeps `node_modules`, `.next` and your `.env.local` out of the repo.
4. **Import into Vercel.** On [vercel.com/new](https://vercel.com/new), import the repo. Next.js is detected
   automatically; leave the build settings as they are.
5. **Environment variables** (Project → Settings → Environment Variables), then deploy:

   | Name | Value |
   |---|---|
   | `MONGODB_URI` | the Atlas connection string from step 1 |
   | `JWT_SECRET` | a long random string: `openssl rand -base64 32` |
   | `FACULTY_INVITE_CODE` | your own code (otherwise `FACULTY-2026`) |

   Cookies are HTTPS-only on Vercel automatically. Changing an environment variable needs a redeploy to apply.
6. Open the deployment URL and sign in with a demo account.

If sign-in fails on Vercel, check the function logs: `JWT_SECRET is not set` or a MongoDB connection error
(usually Atlas Network Access or a typo in the password) are the usual causes.

### End-to-end test

With the app running and freshly seeded (`npm run seed`), run `npm run test:e2e`. It signs in as every demo
user and walks the whole flow through the real API and database: submit → match → claim → answer → accept →
review → publish → repeat merge → reports. 74 checks. Point it elsewhere with `BASE=http://localhost:3001`.
BASE defaults to `http://127.0.0.1:3100`, so start the server with `npm run dev -- -p 3100` or set `BASE`.

## Architecture

```
src/
├─ models/              Mongoose schemas: User, Course, Doubt, Answer
├─ services/            Business logic — one file per module
│  ├─ doubt.service.ts        Module 1  submit, similarity check, my doubts, accept answer, report
│  ├─ helper.service.ts       Module 2  helper opt-in, ranked match feed, claim/release, answer, vote
│  ├─ moderation.service.ts   Module 3  review answers, merge repeats, reports, publish, KB search
│  └─ stats.service.ts        role-aware home numbers
├─ app/api/             Thin route handlers → services (wrapped by lib/http `route()`)
├─ app/(app)/           Authenticated pages: home, doubts, doubts/new, doubts/[id], help, moderation, knowledge
├─ app/(auth)/          Sign in / register
├─ stores/              Zustand: auth, draft (persisted), doubts, helper, moderation
├─ components/ui/       shadcn/ui components, restyled
├─ components/notebook.tsx  notebook design vocabulary (rows, margin notes, red-pen marks)
├─ lib/                 db, auth/session (JWT), similarity, api client, types
└─ middleware.ts        Route protection + faculty-only /moderation
```

### Module 1 — Doubt Submission
- Course + topic tagging (course topics shown as quick chips).
- **Live repeat detection** while typing: Mongo `$text` index narrows candidates, TF‑cosine similarity scores them 0–1; knowledge-base hits are surfaced first.
- Status lifecycle: `open → claimed → answered → resolved` (or `closed` for repeats/removed), with a full activity timeline and a 4-step progress bar.
- Drafts are persisted locally (Zustand `persist`) so a 2 a.m. half-written doubt survives a refresh.
- Asker accepts the answer that solved it (`resolved`); anyone can report a doubt.

### Module 2 — Peer Helper Service
- Students opt in and choose the courses they can help with → **eligible helper** for those courses.
- **Matching feed** ranks doubts (0–100): course match (40) + topic familiarity from past answers (+25) + waiting time (up to +25) + unanswered (+10); doubts someone else is explaining are pushed down.
- **Claim**: a 30‑minute soft lock (atomic `findOneAndUpdate`) so helpers don't duplicate effort; auto-expires; can be released.
- Explanations support Markdown/code/tables; "Helpful" votes; reputation (+15 accepted, +10 approved, +25 endorsed, +2 per vote).

### Module 3 — Doubt Moderation & Knowledge
- **Review queue**: approve / endorse / reject peer answers with an optional note (answers stay visible to the asker while pending, so late-night help isn't blocked).
- **Repeats**: doubts whose best match ≥ 0.45 are queued; faculty merge into the original (asker is redirected) or dismiss.
- **Reports**: dismiss or close reported doubts.
- **Publish** resolved doubts with a verified answer into the **knowledge base**, which is full-text searchable by everyone and feeds back into Module 1's repeat detection.

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register` · `/login` · `/logout`, GET `/api/auth/me` | all |
| GET / POST | `/api/doubts` (mine / create) | student |
| GET | `/api/doubts/similar?title=&topic=&course=` | all |
| GET | `/api/doubts/:id` | all |
| POST | `/api/doubts/:id/accept` `{answerId}` | asker |
| POST | `/api/doubts/:id/flag` `{reason}` | all |
| POST / DELETE | `/api/doubts/:id/claim` | eligible helper |
| POST | `/api/doubts/:id/answers` `{body}` | eligible helper, faculty |
| POST | `/api/answers/:id/vote` | all |
| PATCH | `/api/helper/profile` `{enabled, courses}` | student |
| GET | `/api/helper/feed?course=&q=` | student helper |
| GET | `/api/moderation/queue` | faculty |
| POST | `/api/moderation/answers/:id` `{action: approve\|endorse\|reject, note}` | faculty |
| GET / POST | `/api/moderation/doubts/:id` `{action: duplicate\|dismiss-repeat\|dismiss-flag\|close\|publish\|unpublish}` | faculty |
| GET | `/api/knowledge?q=&course=` | all |
| GET | `/api/courses`, `/api/stats` | all |

## Environment

| Var | Default | |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/stuck_at_q3` | Atlas connection string on Vercel |
| `JWT_SECRET` | dev-only fallback in `npm run dev` | **required in production**; the app won't sign anyone in without it |
| `FACULTY_INVITE_CODE` | `FACULTY-2026` | required to register as faculty |
| `COOKIE_SECURE` | on when running on Vercel, otherwise off | set `true` behind HTTPS elsewhere |
