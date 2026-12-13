# Decisions made during the first build

These choices were made without the project owner present. Each one can be changed.

## Backend

- **One Edge Function, `cp-api`, instead of four.** Verification, rating sync, the contest calendar and imports share their judge-fetching code, so there is a single function to deploy.
- **Scheduled jobs authenticate with a secret kept in Supabase Vault.** No service key is stored in Vercel or in the repository. The Vercel app only uses the public publishable key, and all access goes through row level security.
- **Ratings sync every 30 minutes, up to about 40 accounts per run, oldest first.** This keeps within Codeforces' limit of roughly one API call every two seconds.
- **Automatic calendar entries are removed one week after they start.**
- **Phone numbers live in a separate table (`profile_private`).** Only the member and admins can read them.
- **Admins cannot remove their own admin role,** so the club cannot lock itself out.
- **The two admin emails become admins only after they confirm their email.** Nobody else can claim those addresses.

## Verification

- **A 30-minute window.** The submission must be a *compilation error* on a problem picked at random from a short list of classic easy problems (for example Codeforces 4A).
- **CodeChef submissions cannot be checked by time.** Any recent compilation error on the chosen problem is accepted, so CodeChef verification is weaker than the others.
- **If a judge's data source is down, the account goes to the admin queue** instead of failing.
- **Pending members can verify handles already.** They appear on the leaderboard once an admin approves them.

## Leaderboard

- **Each part is measured against the best member in the club**, so the top member in a part gets its full weight.
- **"Other judges" is the average of the member's AtCoder, CodeChef and LeetCode ratings,** each measured against the best rating on that judge. Members are not penalised for judges they do not use.
- **"Solved in 30 days" adds up Codeforces, AtCoder and LeetCode.** CodeChef and VJudge do not give 30-day data. LeetCode only shows the last 20 accepted problems, so very active LeetCode users are undercounted.
- **Club points count for 12 months.** A contest gives 100 × (participants − rank + 1) ÷ participants points, and 0 for no solves. Importing the same contest again replaces its results.

## Content

- **Editing a published post sends it back for review.** This stops changes going live without an admin seeing them.
- **Blog posts are Markdown,** with code highlighting and KaTeX math (`$...$`, `$$...$$`).
- **The About page and committee hold placeholder text,** editable in *Admin panel → Site settings*.
- **All times are shown in Dhaka time (UTC+6).** Admin forms take Dhaka time too.

## Design

- **Typefaces.** Chakra Petch for headings, because its squared letters echo the logo. IBM Plex Sans for text. JetBrains Mono for numbers and handles.
- **Colours come from the club logo:** royal blue `#0E4EA5`, with a deep-navy hero band. The site has light and dark themes and follows the device setting until the visitor switches.
- **The club logo was traced into vector paths.** It stays sharp at any size and changes colour in dark mode.
- **The university and department logos sit on white plates** in the footer and on the About page, so they stay readable in dark mode.
- **The home page hero shows the live contest feed.** It shows real data from day one, where an empty leaderboard would not.
- **Codeforces rank colours are used for Codeforces ratings,** so CP players read them at a glance.
- **The three design skills' scripts were not installed in the build environment.** Their written rules (contrast, 44 px touch targets, focus rings, reduced motion, copy rules, one hero entrance, hover feedback) were applied by hand. Only the hero is sized to a full screen; the other home sections are content lists and keep their natural height.
- **There are no stock photographs.** No club photos were supplied, so events have a cover-image slot that admins can fill.

## Hosting

- **Vercel project `smuct-cp` in the "Noob" team,** with functions in Singapore (`sin1`) to sit next to the database, on Node 22.
- **Only preview deployments are protected by Vercel login.** The production site is public.
