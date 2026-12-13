# SMUCT CP Community

Website of the competitive programming community of the Department of CSE & CSIT, Shanto-Mariam University of Creative Technology.

Members sign up with their student details, link and verify their Codeforces, AtCoder, CodeChef, LeetCode and VJudge accounts, and appear on a club leaderboard. The site also has a contest calendar, a blog with editorials, events and announcements, a hall of fame and an admin panel.

## Stack

| Part | Tool |
| --- | --- |
| Website | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Database, logins, file storage | Supabase project `smuct-cp` (Singapore) |
| Background jobs | Supabase Edge Function `cp-api` + `pg_cron` |
| Hosting | Vercel project `smuct-cp` (team "Noob") |

## Folder map

```
app/                    Pages (App Router). Server actions live next to the pages that use them.
  admin/                Admin panel: members, handle checks, post reviews, events, contests, hall of fame, settings
  settings/             Profile, avatar and judge-account verification
  write/                Blog editor
components/             Shared UI. components/forms holds the client-side forms
lib/                    Supabase clients, auth helpers, judge metadata, formatting, types
supabase/migrations/    Database schema, row level security, cron jobs (already applied to the live project)
supabase/functions/     The cp-api Edge Function (already deployed)
public/brand/           University and department logos
```

## Run it locally

```bash
cp .env.example .env.local   # the values are the public Supabase URL and publishable key
npm install
npm run dev                  # http://localhost:3000
```

## How the pieces work

**Sign-up and approval.** A database trigger creates a profile for each new user. Accounts with an `@smuct.ac.bd` email are approved automatically once the email is confirmed; every other account waits for an admin. The two addresses in `public.admin_emails` become admins when they confirm their email.

**Handle verification.** In Settings a member saves a handle and presses *Start verification*. The site picks an easy problem and the member submits code that does not compile within 30 minutes. `cp-api` then looks for that compilation error:

- Codeforces: official API.
- AtCoder: AtCoder Problems (unofficial, can lag a few minutes).
- LeetCode, CodeChef, VJudge: unofficial endpoints.

If a source cannot be reached, the account goes to *Admin panel → Handle checks* for a manual check.

**Ratings.** `pg_cron` calls `cp-api` every 30 minutes. It syncs up to about 40 verified accounts per run, oldest first, because Codeforces allows roughly one API call every two seconds. Members can also press *Refresh my ratings*, at most once every 10 minutes.

**Leaderboard score.** The score runs from 0 to 100 and mixes four parts. Each part is measured against the best member in the club:

- Codeforces rating
- AtCoder, CodeChef and LeetCode ratings, averaged
- Problems solved in the last 30 days
- Club contest points from the last 12 months

The weights start at 40 / 20 / 25 / 15. Admins can change them in *Site settings*.

**Contest calendar.** Every six hours, at minute 7, upcoming Codeforces, AtCoder, CodeChef and LeetCode contests are fetched. Admins add local contests (IUPC, NCPC, ICPC Dhaka) themselves.

**Club contest results.** Admins can import a public VJudge contest or a Codeforces contest by its id, or upload a CSV file with the columns `handle,rank,solved,penalty`. Each row earns 100 × (participants − rank + 1) ÷ participants points, and 0 if nothing was solved. Rows are matched to members by verified handle, or by site username for CSV files.

## Supabase settings to finish in the dashboard

1. **Authentication → URL Configuration.** Set *Site URL* to the production address (for example `https://smuct-cp.vercel.app`). Add `https://smuct-cp.vercel.app/**` and `http://localhost:3000/**` to *Redirect URLs*.
2. **Authentication → SMTP Settings.** Enter your Brevo SMTP login. Until you do, Supabase only sends email to members of your Supabase team, so students cannot confirm their sign-up.
3. Optional, **Edge Functions → Secrets.** Add `CF_API_KEY` and `CF_API_SECRET` from a Codeforces group manager's account to import private group or gym contests.

## Project ids

- Supabase project ref: `jlplposfkgafqaagbnna`
- Vercel project: `prj_sKz70KXoMS9jJCH6oGDLCPRruNoc`

See `DECISIONS.md` for the choices made while building, and `DESIGN.md` for the visual system.
