# 💿 Vinyl Collection

**Vinyl record collection and wishlist app built on Discogs: organised by artist, it shows which records you are still missing from each discography.**

I collect vinyl and built this app for my own use: I wanted one place to track the exact pressings I own, see at a glance what is missing from each artist's discography, and keep a wishlist with prices from different shops.

**🔗 Live demo: [federicolagamma.github.io/Vinyl-Collection](https://federicolagamma.github.io/Vinyl-Collection/)**
The demo uses sample data and needs no account. Anything you change is saved only in your browser and never sent anywhere.

| Collection | Artist | Wishlist |
|:---:|:---:|:---:|
| ![Collection grouped by artist](docs/collection.png) | ![Artist page with discography progress](docs/artist.png) | ![Wishlist with priorities and offers](docs/wishlist.png) |

---

## Features

- **Collection by artist**: add a record by searching for it and picking the exact pressing you own (label, country, year, vinyl colour).
- **Missing records**: for every artist in the collection, the app builds the discography from Discogs and lists the albums and EPs you don't have yet.
- **New releases**: once a day it re-checks the artists you follow and flags new titles, including records that have pressings on Discogs but no master release yet.
- **Wishlist**: priority, notes, several offers per record (price, shop, link) and a separate "dream records" section.
- **Public wishlist link**: share a read-only copy of the wishlist with anyone, and turn it off at any time.
- **Stats**: money spent, estimated value from Discogs marketplace prices, monthly spending, rarity of each pressing, cost of the wishlist.
- **Offline-first**: everything is stored on the device and the app opens without a connection; cloud sync is optional.
- **Backup**: export and import everything as JSON.
- **Installable**: a PWA you can add to the home screen, designed for the phone first.

## Tech stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Motion |
| Local storage | Dexie (IndexedDB), service worker for the app shell and cover art |
| Backend (optional) | Supabase: Postgres, Auth, Storage |
| Data source | Discogs REST API |
| Tooling | oxlint, GitHub Actions, GitHub Pages |

## Architecture & security

```
Browser (PWA) ──► IndexedDB (local copy, works offline)
      │
      ├──► Discogs API          (search, pressings, prices; rate-limited and cached)
      ├──► Supabase Postgres    (table `items`, Row Level Security)
      │       └── get_share()   (security-definer function for public wishlist links)
      └──► Supabase Storage     (private bucket `photos`, one folder per user)
```

- **Local first, cloud second.** The app reads and writes IndexedDB only, so the UI never waits for the network. When signed in, changes are pushed and pulled in the background.
- **Sync** uses a single `items` table (records, wishlist entries and settings as JSONB). A Postgres trigger sets `updated_at` on the server, so devices never disagree about ordering; conflicts are resolved with last-write-wins, and deletions travel as tombstones.
- **Row Level Security** on every table and on the storage bucket: each user can only read and write their own rows (`user_id = auth.uid()`).
- **Shared wishlists** are a snapshot stored under a random 144-bit ID. The `shares` table is not readable by anonymous users: the public page calls a `security definer` function that returns one share by its exact ID, so links cannot be listed or guessed.
- **Closed sign-up.** Users are created from the Supabase dashboard and public sign-ups are turned off. Signing out wipes the local database on that device.
- **Only the publishable key reaches the browser.** Data is protected by RLS, not by hiding the key; the secret key is never used by the app.
- **Discogs rate limiting** happens in the client (25 requests/min without a token, 60 with one) over a moving one-minute window, with responses cached in IndexedDB.
- **The demo is isolated by construction.** `VITE_DEMO=true` swaps the Discogs and Supabase clients for a built-in sample catalogue, strips the Supabase settings from the bundle and uses a separate local database. In CI, `npm run check:demo` scans the build for external domains, keys and network calls and fails the deploy if it finds any.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5287
```

Without any configuration the app runs entirely on the device. A free Discogs personal access token (**Settings → Discogs**) is optional: it shows every cover in search results and raises the API rate limit.

### Demo mode

```bash
npm run build:demo   # static build with sample data in dist/
npm run check:demo   # check the build for external calls and keys
npm run preview
```

Set `BASE_PATH` (e.g. `/Vinyl-Collection/`) when the demo is served from a subfolder. `.github/workflows/demo.yml` does this and publishes the demo to GitHub Pages on every push to `main`.

### Cloud sync (optional)

1. Create a project on [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run `supabase/setup.sql` (tables, RLS policies, storage bucket and shared links).
3. Under **Authentication → Users**, create your user with "Auto Confirm User" ticked, and turn off new sign-ups under **Sign In / Providers**.
4. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run build:demo` | Build the GitHub Pages demo |
| `npm run check:demo` | Check the demo build for external calls and keys |
| `npm run preview` | Serve the production build |
| `npm run lint` | Lint with oxlint |

## Project structure

```
src/
├── pages/        Collection, Artist, Wishlist, Stats, shared wishlist
├── components/   add flow (search → exact pressing → details), record and wish sheets, settings, UI
├── lib/
│   ├── discogs.ts    Discogs client with rate limiting and caching
│   ├── store.ts      discographies, missing records, collection and wishlist logic
│   ├── db.ts         IndexedDB schema
│   ├── cloud.ts      Supabase auth and two-way sync
│   └── share.ts      public wishlist links
└── demo/         sample catalogue, seed data and offline API used by the demo build
supabase/
├── setup.sql     tables, RLS policies, storage bucket, share function
└── share.sql     shared links only (already included in setup.sql)
public/           PWA manifest, service worker, icons
scripts/          icon generation, demo bundle check
```

## License

[MIT](LICENSE)

Data provided by [Discogs](https://www.discogs.com). This project is not affiliated with Discogs.

---

Built by **Federico La Gamma**, Computer Engineering student at Politecnico di Torino.
