# Vinyl Collection

A mobile-first web app for keeping track of a vinyl record collection and wishlist, organised by artist, that shows what is still missing to complete each discography.

All record data (albums, pressings, covers, vinyl colours, marketplace prices) comes from the [Discogs API](https://www.discogs.com/developers). Data is stored on the device first, so the app works offline, and can optionally sync to the cloud through Supabase.

## Features

- **Collection by artist**: add a record by searching for it and picking the exact pressing you own (label, country, year, colour).
- **Missing records**: for every artist in the collection, the app builds the discography from Discogs and lists the albums and EPs you don't have yet.
- **New releases**: once a day it re-checks the artists you follow and flags new titles, including records that have pressings on Discogs but no master release yet.
- **Wishlist**: priority, notes, several offers per record (price, shop, link) and a separate "dream records" section.
- **Public wishlist link**: share a read-only version of the wishlist with anyone, and turn it off at any time.
- **Stats**: money spent, estimated value from Discogs prices, monthly spending, rarity of each pressing, cost of the wishlist.
- **Backup**: export and import everything as JSON.
- **Installable**: a PWA you can add to the home screen.

## Tech stack

- React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Motion
- Dexie (IndexedDB) for local, offline-first storage
- Supabase (optional): email/password auth, Postgres with row-level security, private storage for photos
- Discogs REST API, called from the browser with client-side rate limiting and caching

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:5287.

Without any configuration the app runs entirely on the device. A free Discogs personal access token (Settings → Discogs) is optional: it shows every cover in search results and raises the API rate limit.

## Cloud sync (optional)

1. Create a project on [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run `supabase/setup.sql`. It also creates the tables for shared links (kept separately in `supabase/share.sql`).
3. Under **Authentication → Users**, create your user with "Auto Confirm User" ticked, and turn off new sign-ups under **Sign In / Providers**.
4. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never put the secret key in the app.

Every row is tied to its owner through row-level security; a shared wishlist can only be read through its unguessable link.

## Demo (GitHub Pages)

`npm run build:demo` builds a static demo that anyone can try without an account:

- the app opens signed in as "Demo User", with about 26 sample records and a small wishlist;
- search, pressings, prices and rarity come from a built-in sample catalogue (`src/demo/`). It never calls Discogs or Supabase and uses no token;
- data lives only in the visitor's browser, in a separate database, and "Reset demo data" brings back the sample collection;
- covers are generated placeholders (colour + initials), and fonts are bundled instead of loaded from Google Fonts.

Without `VITE_DEMO=true` the app builds exactly as before. `npm run check:demo` scans `dist/` for external domains, keys, token variable names and network calls, and fails if it finds any.

`.github/workflows/demo.yml` builds the demo with the base path `/<repo-name>/`, runs the check and publishes it on every push to `main`. In the repository settings, under **Pages → Build and deployment**, set the source to **GitHub Actions**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run build:demo` | Build the GitHub Pages demo (set `BASE_PATH`, e.g. `/Vinyl-Collection/`) |
| `npm run check:demo` | Check the demo build for external calls and keys |
| `npm run preview` | Serve the production build |
| `npm run lint` | Lint with oxlint |

## Project structure

```
src/
  lib/discogs.ts      Discogs client with rate limiting and caching
  lib/store.ts        Discographies, missing records, collection and wishlist logic
  lib/db.ts           IndexedDB schema
  lib/cloud.ts        Supabase auth and two-way sync
  lib/share.ts        Public wishlist links
  components/         Add flow (search → exact pressing → details), sheets, UI
  pages/              Collection, Artist, Wishlist, Stats, shared wishlist
supabase/             Database schema and policies
public/               PWA manifest, service worker, icons
```

Data provided by Discogs. This project is not affiliated with Discogs.
