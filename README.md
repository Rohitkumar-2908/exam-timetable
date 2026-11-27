# ExamPlanner - Exam Timetable Generation Using Graph Coloring

Automated, clash-free exam timetables. Subjects are vertices, shared students are edges,
and a **backtracking graph-coloring algorithm** finds the minimum number of exam slots.

## Features
- Login and **Create account** pages; signed, HttpOnly session cookie (8 h); protected pages and API routes
- Passwords hashed with scrypt + random salt; strength rules, duplicate/reserved-name checks, sign-up rate limit
- Each account has its own separate data
- Subjects and students manager: add, edit, delete, search, CSV import, sample data
- Backtracking graph coloring (most-constrained-vertex ordering, pruning, symmetry breaking)
  with clique lower bound and DSATUR upper bound; result flagged optimal or heuristic
- Automatic verification that no student has two exams in one slot
- Timetable by date and time, weekend skipping, 1-4 slots per day
- Conflict graph visualisation, student lookup, CSV export, print view
- White and green responsive UI

## Quick start (Windows / Mac / Linux)
Needs Node.js 18.17+ (20 or 22 recommended).
```bash
cd exam-timetable      # the folder that contains package.json
npm ci                 # install (use "npm install" if npm ci complains)
npm run dev            # then open http://localhost:3000
```
Login: `admin` / `Admin@123`, or click **Create account**.

### Notes on Next.js versions
This project pins Next.js 14.2.35 (`npm ci` installs exactly that). It also runs on Next.js 16:
warnings such as "middleware is deprecated, use proxy" or "React 18 support is deprecated" are harmless.
On Next 15/16 the dev server blocks pages opened from any address other than `localhost`
(for example `http://192.168.x.x:3000`), which leaves the page without JavaScript so buttons and
login do nothing. `next.config.js` already allows this computer's own addresses; to allow another
host, start with `ALLOWED_DEV_ORIGINS=my-pc.local,10.0.0.5 npm run dev`. Simplest: use `http://localhost:3000`.

### If the page looks unstyled / blank or login does nothing
0. Open **http://localhost:3000** (not the "Network" address).
1. Run the commands from **inside the folder that contains `package.json`** (not its parent).
2. Open the site in a normal browser tab at `http://localhost:3000`, not by double-clicking a file or via Live Server.
3. Stop the server (Ctrl+C), then run `npm run clean` and `npm run dev` again.
4. Hard refresh the browser: Ctrl+Shift+R (Cmd+Shift+R on Mac).
5. Five wrong passwords lock login for 15 minutes; restarting the server resets it.

## Run locally
```bash
npm install
npm test          # algorithm tests
npm run dev       # http://localhost:3000
```

## Deploy on Vercel
1. Push this folder to GitHub (or run `npx vercel` in this folder).
2. Import the project in Vercel (framework: Next.js, no extra settings).
3. Add Environment Variables (Project Settings -> Environment Variables):

| Name | Purpose |
|------|---------|
| `AUTH_SECRET` | Long random string (32+ chars) used to sign sessions. **Set this.** |
| `ADMIN_USERNAME` | Login username (default `admin`) |
| `ADMIN_PASSWORD` | Login password (default `Admin@123`) |
| `ADMIN_PASSWORD_HASH` | Optional SHA-256 hex of the password, used instead of `ADMIN_PASSWORD` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Redis database for user accounts (see below). Also accepts `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` |

### Enable "Create account" on Vercel
Vercel has no writable disk, so accounts need a small database. It is free and takes about 2 minutes:
1. In your Vercel project open **Storage** (or **Marketplace**) and add **Upstash Redis**, then connect it to the project.
2. Vercel adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables automatically.
3. Redeploy. Sign-up now works.

Without it the site still deploys and the admin login works, but the Create account page shows
that sign-up is not enabled (so no account is ever silently lost).
Locally (`npm run dev`) no database is needed: accounts are saved to a temp file.

Default login if you set nothing: `admin` / `Admin@123`. **Change it before sharing the site.**

Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## Notes
- Accounts live on the server; subjects and timetables are stored in the browser (localStorage), separately for each account.
- Failed-login rate limiting is in memory per serverless instance.
- CSV import format: `code,name,students` with students separated by spaces, e.g. `CS101,Programming,R1 R2 R3`.
