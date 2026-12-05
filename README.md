# Black Circle: vinyl shop (MERN)

Build order: **1) API + seed** ✅ · **2) static Shelf** ✅ · **3) player** ✅ · **4) Pile** ✅ · **5) transitions** ✅ · **6) responsive + polish** ✅

## Server

Requires Node 22+ and MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp server/.env.example server/.env   # then set JWT_SECRET, ADMIN_PASSWORD, STORE_NAME, STORE_CITY
npm run seed                         # 37 albums, covers & colours from Spotify, admin user
npm run dev:server                   # http://localhost:4000
npm test                             # uses the *_test database
```

### Endpoints

| Method | Path | Auth |
|---|---|---|
| GET | `/api/health` | – |
| GET | `/api/store` → `{ name, city, currency }` | – |
| GET | `/api/records?inStock=&q=&condition=` | – |
| GET | `/api/records/:slug` | – |
| POST | `/api/auth/login` `{ email, password }` → `{ token }` | – |
| GET | `/api/auth/me` | Bearer |
| POST | `/api/records` | Bearer |
| PATCH | `/api/records/:id` | Bearer |
| DELETE | `/api/records/:id` | Bearer |
| GET | `/covers/:slug.svg` | – |

`price` is in integer cents. `textColor` (ink `#141210` or cream `#F2EBDD`) is derived
from `bgColor` by WCAG contrast when not supplied. The first 5 seeded records carry
real Spotify track URIs for testing the player; the rest are `null`.

## Client

```bash
npm run dev        # API on :4000 + Vite on :5173 (proxies /api and /covers)
```

React 19 + Vite, Tailwind v4, Framer Motion, Zustand, React Router.
`/?record=<slug>` opens a specific record (the QR code links there); `/?view=pile` is the Pile view.

### Layout tiers

All breakpoint geometry is in `client/src/index.css` (`.shelf-*`, `.pile-*`, `.dock-*`).

| Width | Layout |
|---|---|
| ≥ 1280px | Full desktop layout |
| 900–1279px | Same layout; smaller sleeve and player so they don't collide |
| < 900px, portrait | Stacked: turntable, info, player, shelf. Pile: disc on top, pile below. QR code, booth status and Pile tonearm hidden |
| < 900px, landscape | Shelf info and player move to a column right of the turntable |

### Keyboard

| Key | Action |
|---|---|
| Space | Play / pause the selected record |
| ← → (Shelf) · ↑ ↓ (Pile) | Previous / next record |
| Home / End, PageUp / PageDown | Jump within the focused shelf or pile |
| Enter / Space on the disc | Play / pause |

`prefers-reduced-motion` turns off disc spin, the booth pulse, spring scrolling and layout morphs.

### Audio: generated "pressings" (currently unused)

The crate now holds only real albums, which play YouTube or Spotify, so this
engine isn't used by any record at the moment. It's kept for records without a
real recording: such a record would play a full-length (≈2:30–3:30) track
generated in the browser with the Web Audio API, derived from its slug and genre.

- `client/src/lib/audio/styles.js`: eight style families (lo-fi, jazz/bossa, ambient,
  synth, techno/krautrock/chiptune, afro/latin groove, rock/doom/surf, folk/country/blues)
  mapped from the catalogue's genres
- `client/src/lib/audio/engine.js`: lookahead sequencer on the audio clock, arrangement
  (intro, breakdown, outro), reverb/echo, vinyl crackle, per-style loudness trim and a limiter.
  It emits the same playback events as Spotify's embed, so the disc and tonearm follow either source.
- Records with a `spotifyUri` also get a **Pressing | Spotify** switch in the player.
  Spotify plays 30-second previews unless the listener is logged in.

### Real releases

The crate is 37 real rock albums (`OFFICIAL` in `server/data/records.js`): Metallica,
Guns N' Roses, AC/DC, Led Zeppelin, Black Sabbath, Iron Maiden, Deep Purple, Queen,
Pink Floyd, Nirvana, Pearl Jam, Van Halen, Def Leppard, Radiohead, Arctic Monkeys,
Gary Moore, Type O Negative, Linkin Park and Scorpions. They have `official: true`:

- Metadata is factual (original year and label). Catalogue numbers are left blank rather than guessed.
- Sleeves show the original album cover, linked from Spotify (the URL comes from Spotify's public oEmbed
  at seed time; the image is never downloaded or re-hosted) and credited "Cover art: Spotify". If it
  fails to load, the shop's generated sleeve is shown instead. `npm run seed` needs internet for this.
- Page background and spine colours come from the cover itself: the seed decodes Spotify's 64px
  version in memory (`server/src/lib/palette.js`, using jpeg-js) and keeps only the colours. Spines on
  the Shelf and in the Pile show the cover, darkened under the title.
- If YouTube refuses an album's video (label blocks embedding, or it's unavailable in the visitor's
  country), that album switches to Spotify automatically.
- They never play a generated pressing. The player offers two sources:
  - On phones the page scrolls: the first screen is the whole Shelf or Pile (with a larger
    turntable), and the YouTube player (200×200 or more, YouTube's minimum) sits below it.
  - **YouTube (default):** full songs, free, no account. Only uploads from the artists' official channels
    or their labels' official "Topic" channels, never fan uploads. Each ID was checked with
    `https://www.youtube.com/oembed` (uploader and embeddable). The player is 200px tall, YouTube's minimum.
  - **Spotify:** the full album. Visitors not logged in get 30-second previews, so the player shows a
    "Log in to Spotify" link until Spotify reports full-length tracks. Album IDs were verified with
    `https://open.spotify.com/oembed`.
