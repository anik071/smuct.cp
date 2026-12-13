# Design system

**Product.** A club web app: a public face to persuade students to join (the home page), plus operate surfaces used every week (leaderboard, settings, admin) and read surfaces (blog).

## Colour (CSS variables in `app/globals.css`)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--primary` | `#0E4EA5` | `#6AA5FF` | Buttons, links, focus |
| `--navy` | `#07112B` | `#040915` | Hero and closing bands |
| `--bg` / `--surface` | `#F5F7FB` / `#FFFFFF` | `#060B1A` / `#0C1429` | Page and cards |
| `--ink` / `--muted` | `#0A1430` / `#4B5675` | `#E7ECF8` / `#A3AFCC` | Text |
| `--ok` | `#12804A` | `#3FD185` | Verified and accepted states |
| `--cf-*` | Codeforces rank colours | Lighter versions | Ratings only |

The logo colours are `--logo-text` and `--logo-mark`, and they switch with the theme.

## Type

- **Headings:** Chakra Petch 600, slight negative tracking, balanced wrapping.
- **Body:** IBM Plex Sans Variable at 16 px, line height 1.55.
- **Numbers, handles and code:** JetBrains Mono Variable, with tabular figures (class `.num`).

## Components (`@layer components`)

- **Buttons:** `.btn` with `.btn-primary`, `.btn-secondary`, `.btn-ghost` and `.btn-sm`. Minimum height is 44 px. Buttons rise 1 px on hover and press to 0.98 scale.
- **Cards:** `.card`. A linked card lifts 2 px and gains a shadow on hover.
- **Small text:** `.badge` with ok, warn, bad and primary variants. `.eyebrow` is a mono uppercase label.
- **Forms:** `.field`, `.input` (44 px), `.hint`, `.field-error` and `.notice`. Labels are always visible.
- **Tables:** `.table`, with right-aligned numeric columns (`.r`).
- **Layout:** `.wrap` sets the shared content edge (1200 px, with 16 to 32 px side padding).
- **Product frame:** `.app-frame` shows the product's own UI inside the hero.

## Motion

- **Hero entrance:** plays once on load (`data-enter`, staggered by 80 ms).
- **Verification card:** plays its three steps once and replays on hover.
- **Reduced motion:** with `prefers-reduced-motion`, every animation and transition stops and everything stays visible.
