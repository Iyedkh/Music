import fs from 'node:fs/promises';
import path from 'node:path';
import { connectDB, disconnectDB } from '../src/db.js';
import { Record } from '../src/models/Record.js';
import { User } from '../src/models/User.js';
import { slugify } from '../src/lib/slug.js';
import { hslToHex, readableOn } from '../src/lib/colors.js';
import { renderCover } from '../src/lib/covers.js';
import { paletteFromJpeg } from '../src/lib/palette.js';
import { publicDir } from '../src/app.js';
import { OFFICIAL, RECORDS, TEST_SPOTIFY_URIS } from '../data/records.js';

const coversDir = path.join(publicDir, 'covers');
const CONDITIONS = ['NM', 'NM', 'VG+', 'VG+', 'NM', 'VG+', 'M'];
const FORMATS = ['LP', 'LP', 'LP', '2xLP', 'LP', 'EP', 'LP', '12"'];
const PRICES = [1800, 2200, 2400, 2600, 2800, 3200, 3400, 3800, 4200, 5500];

/** Golden-angle hue walk keeps neighbouring spines visually distinct. */
function colorsFor(i) {
  const hue = Math.round((i * 137.508 + 18) % 360);
  const sat = 38 + ((i * 17) % 34);
  const light = 34 + ((i * 23) % 36);
  const bgColor = hslToHex(hue, sat, light);
  const spineColor = hslToHex((hue + 8) % 360, Math.min(90, sat + 12), Math.max(18, Math.min(78, light + (light > 50 ? -14 : 14))));
  return { bgColor, spineColor, textColor: readableOn(bgColor) };
}

export function buildRecords() {
  const fictional = RECORDS.map(([artist, title, genre, year, label], i) => {
    const { bgColor, spineColor } = colorsFor(i);
    const slug = slugify(`${artist} ${title}`);
    return {
      title,
      artist,
      slug,
      genre,
      year,
      label,
      catalogNo: `${label.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}-${String(100 + i * 7).padStart(4, '0')}`,
      price: PRICES[(i * 7) % PRICES.length],
      condition: CONDITIONS[i % CONDITIONS.length],
      format: FORMATS[(i * 3) % FORMATS.length],
      coverUrl: `/covers/${slug}.svg`,
      bgColor,
      spineColor,
      textColor: readableOn(bgColor),
      // First few records get a real track so the player can be tested.
      spotifyUri: TEST_SPOTIFY_URIS[i] ?? null,
      order: i,
      inStock: i % 13 !== 12,
      official: false,
    };
  });

  // Real albums follow the fictional crate on the shelf, as one rock section.
  const official = OFFICIAL.map(([artist, title, genre, year, label, format, price, condition, albumId, youtubeIds], k) => {
    const i = RECORDS.length + k;
    const slug = slugify(`${artist} ${title}`);
    return {
      title,
      artist,
      slug,
      genre,
      year,
      label,
      price,
      condition,
      format,
      coverUrl: `/covers/${slug}.svg`,
      ...colorsFor(i),
      spotifyUri: `spotify:album:${albumId}`,
      youtubeIds,
      order: i,
      inStock: true,
      official: true,
    };
  });

  return [...fictional, ...official];
}

/**
 * Real albums show their original cover, as published by the label to Spotify.
 * The URL comes from Spotify's public oEmbed endpoint and is linked, never
 * downloaded or re-hosted; the UI credits Spotify. oEmbed returns the 300px
 * image; the same image id with the 640px size prefix is used for the big sleeve.
 * Any album whose lookup fails keeps its generated sleeve.
 */
async function attachOfficialArt(records) {
  let count = 0;
  await Promise.all(
    records
      .filter((r) => r.official && r.spotifyUri)
      .map(async (r) => {
        const id = r.spotifyUri.split(':').pop();
        try {
          const res = await fetch(
            `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/album/${id}`)}`,
            { signal: AbortSignal.timeout(10_000) },
          );
          if (!res.ok) throw new Error(`oEmbed ${res.status}`);
          const { thumbnail_url: thumb } = await res.json();
          if (!thumb?.startsWith('https://')) throw new Error('no thumbnail');
          const large = thumb.replace('ab67616d00001e02', 'ab67616d0000b273');
          const ok = large !== thumb && (await fetch(large, { method: 'HEAD', signal: AbortSignal.timeout(10_000) })).ok;
          r.coverUrl = ok ? large : thumb;
          r.coverCredit = 'Spotify';
          count++;
          // Page and spine colours come from the cover itself. The 64px variant is
          // analysed in memory only and discarded.
          try {
            const small = thumb.replace('ab67616d00001e02', 'ab67616d00004851');
            const img = await fetch(small, { signal: AbortSignal.timeout(10_000) });
            if (!img.ok) throw new Error(`image ${img.status}`);
            Object.assign(r, paletteFromJpeg(Buffer.from(await img.arrayBuffer())));
          } catch (err) {
            console.warn(`Kept generated colours for ${r.artist} – ${r.title}: ${err.message}`);
          }
        } catch (err) {
          console.warn(`No official artwork for ${r.artist} – ${r.title}: ${err.message}`);
        }
      }),
  );
  return count;
}

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  await connectDB();

  const records = buildRecords();
  await fs.mkdir(coversDir, { recursive: true });
  for (const f of await fs.readdir(coversDir)) if (f.endsWith('.svg')) await fs.unlink(path.join(coversDir, f));
  // Generated sleeves for everything: the art for fictional records, and the
  // fallback for real ones if Spotify's image can't load.
  await Promise.all(records.map((r) => fs.writeFile(path.join(coversDir, `${r.slug}.svg`), renderCover(r))));

  const withArt = await attachOfficialArt(records);
  console.log(`Official artwork: ${withArt}/${records.filter((r) => r.official).length} real albums`);

  await Record.deleteMany({});
  await Record.syncIndexes();
  await Record.insertMany(records);
  console.log(`Seeded ${records.length} records, wrote ${records.length} covers to ${coversDir}`);

  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const passwordHash = await User.hashPassword(ADMIN_PASSWORD);
    await User.updateOne(
      { email: ADMIN_EMAIL.toLowerCase() },
      { $set: { passwordHash, role: 'admin' } },
      { upsert: true },
    );
    console.log(`Admin user upserted: ${ADMIN_EMAIL}`);
  } else {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin user');
  }

  await disconnectDB();
}

// Run only when executed directly, so tests can import buildRecords().
if (process.argv[1]?.endsWith('seed.js')) {
  main().catch(async (err) => {
    console.error(err);
    await disconnectDB();
    process.exit(1);
  });
}
