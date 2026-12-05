// The crate: real rock releases. Metadata is factual (artist, title, original year, original
// label). Catalogue numbers are left out rather than guessed. Covers come from
// Spotify at seed time (linked, not copied). Every Spotify album ID was checked
// against https://open.spotify.com/oembed (first 20 on 2026-11-26, the rest on 2026-12-05).
// [artist, title, genre, year, label, format, price (cents), condition, spotify album id, youtube video ids]
//
// YouTube: full songs from the artists' official channels or their labels'
// official "Topic" channels only (never fan uploads). Each ID was checked with
// https://www.youtube.com/oembed (uploader) and by loading it in the YouTube IFrame
// player (oEmbed alone misses label embed blocks, YouTube error 150) on 2026-11-27 / 2026-12-05.
export const OFFICIAL = [
  ['Metallica', "Kill 'Em All", 'Thrash Metal', 1983, 'Megaforce', 'LP', 3600, 'VG+', '6FMPDVTm8l5IrEQla46VQl', ['QALiKfoG6PQ']],
  ['Metallica', 'Ride the Lightning', 'Thrash Metal', 1984, 'Megaforce', 'LP', 3800, 'VG+', '7a1dlwArQK6OCHkr2SNlZR', ['9HZ_tx8aWuA']],
  ['Metallica', 'Master of Puppets', 'Thrash Metal', 1986, 'Elektra', 'LP', 4500, 'NM', '41bTjcSaiEe4G40RVVHbux', ['c65yR7FWJsM']],
  ['Metallica', '...And Justice for All', 'Thrash Metal', 1988, 'Elektra', '2xLP', 4200, 'VG+', '6Eycw3dwcDMEFSqkUvLQ7g', ['WM8bTdBs-cw']],
  ['Metallica', 'Metallica', 'Heavy Metal', 1991, 'Elektra', '2xLP', 4000, 'NM', '2Kh43m04B1UkVcpcRa1Zug', ['CD-E-LDc384', 'tAGnKpE4NCI']],
  ["Guns N' Roses", 'Appetite for Destruction', 'Hard Rock', 1987, 'Geffen', 'LP', 3900, 'NM', '3I9Z1nDCL4E0cP62flcbI5', ['o1tj2zJ2Wvg', '1w7OgIMMRc4', 'Rbm6GXllBiw']],
  ["Guns N' Roses", "G N' R Lies", 'Hard Rock', 1988, 'Geffen', 'LP', 2800, 'VG+', '1RCAG3LrDwYsNU5ZiUJlWi', ['ErvgV4P6Fzc']],
  ["Guns N' Roses", 'Use Your Illusion I', 'Hard Rock', 1991, 'Geffen', '2xLP', 4800, 'VG+', '0CxPbTRARqKUYighiEY9Sz', ['8SbUC-UaAxE', 'zRIbf6JqkNc']],
  ["Guns N' Roses", 'Use Your Illusion II', 'Hard Rock', 1991, 'Geffen', '2xLP', 4800, 'VG+', '00eiw4KOJZ7eC3NBEpmH4C', ['f8OHybVhQwc']],
  ['AC/DC', 'Back in Black', 'Hard Rock', 1980, 'Atlantic', 'LP', 3400, 'NM', '6mUdeDZCsExyJLMdAfDuwh', ['pAgnJDJN4VA', 'Lo2qQmj0_h4']],
  ['Led Zeppelin', 'Led Zeppelin IV', 'Hard Rock', 1971, 'Atlantic', 'LP', 4200, 'VG+', '1Ugdi2OTxKopVVqsprp5pb', ['2KPEHohJMuw']],
  ['Black Sabbath', 'Paranoid', 'Heavy Metal', 1970, 'Vertigo', 'LP', 3900, 'VG+', '4kA2o0L3tz9vFKJetiFUJI', ['0qanF-91aJo']],
  ['Iron Maiden', 'The Number of the Beast', 'Heavy Metal', 1982, 'EMI', 'LP', 3500, 'NM', '1eNQWWDcjDNy6cpUlv1gfK', ['WxnN05vOuSM', '86URGgqONvA']],
  ['Deep Purple', 'Machine Head', 'Hard Rock', 1972, 'Purple', 'LP', 3200, 'VG+', '1EK3a0Yctg4d3nGQzE4Uty', ['Q2FzZSBD5LE']],
  ['Queen', 'A Night at the Opera', 'Rock', 1975, 'EMI', 'LP', 3600, 'VG+', '7HVoV2lgVsmuiHsjbbUJB4', ['HaZpZQG2z10']],
  ['Pink Floyd', 'The Dark Side of the Moon', 'Prog Rock', 1973, 'Harvest', 'LP', 4400, 'NM', '4LH4d3cOWNNsVw41Gqt2kv', ['-0kcet4aPpQ']],
  ['Pink Floyd', 'Wish You Were Here', 'Prog Rock', 1975, 'Harvest', 'LP', 4600, 'NM', '0bCAjiUamIFqKJsekOYuRw', ['K6qj09OHvjw']],
  ['Pink Floyd', 'Animals', 'Prog Rock', 1977, 'Harvest', 'LP', 4200, 'VG+', '3b4E89rxzZQ9zkhgKpj8N4', ['ZUEGeWYWbuU']],
  ['Pink Floyd', 'The Wall', 'Prog Rock', 1979, 'Harvest', '2xLP', 5200, 'VG+', '5Dbax7G8SWrP9xyzkOvy2F', ['HrxX9TBj2zY']],
  ['Nirvana', 'Nevermind', 'Grunge', 1991, 'DGC', 'LP', 3300, 'NM', '2UJcKiJxNryhL050F5Z1Fk', ['hTWKbfoikeg', 'vabnZ9-ex7o']],
  ['Pearl Jam', 'Ten', 'Grunge', 1991, 'Epic', 'LP', 3000, 'VG+', '5B4PYA7wNN4WdEXdIJu58a', ['qM0zINtulhM']],
  ['Van Halen', 'Van Halen', 'Hard Rock', 1978, 'Warner Bros.', 'LP', 2900, 'VG+', '7DdEbYFPKTZ8KB4z6L4UnQ', ['i5txwFv-zYM']],
  ['Def Leppard', 'Hysteria', 'Hard Rock', 1987, 'Mercury', 'LP', 2600, 'VG+', '1ja2qzCrh6bZykcojbZs82', ['T7atGjCspU4']],
  ['Radiohead', 'Pablo Honey', 'Alternative Rock', 1993, 'Parlophone', 'LP', 3200, 'NM', '3gBVdu4a1MMJVMy6vwPEb8', ['XFkzRNyygfk']],
  ['Radiohead', 'The Bends', 'Alternative Rock', 1995, 'Parlophone', 'LP', 3600, 'NM', '35UJLpClj5EDrhpNIi4DFg', ['n5h0qHwNrHk', '7qFfFVSerQo', 'LCJblaUkkfc']],
  ['Radiohead', 'OK Computer', 'Alternative Rock', 1997, 'Parlophone', '2xLP', 4400, 'NM', '6dVIqQ8qmQ5GBnJ9shOYGE', ['fHiGbolFFGw', '1uYWYWPc9HU', 'u5CVsCnxyXg']],
  ['Arctic Monkeys', "Whatever People Say I Am, That's What I'm Not", 'Indie Rock', 2006, 'Domino', 'LP', 2900, 'NM', '50Zz8CkIhATKUlQMbHO3k1', ['pK7egZaT3hs', 'EqkBRVukQmE']],
  ['Arctic Monkeys', 'Favourite Worst Nightmare', 'Indie Rock', 2007, 'Domino', 'LP', 2800, 'VG+', '1XkGORuUX2QGOEIL4EbJKm', ['30w8DyEJ__0', 'ma9I9VBKPiw']],
  ['Arctic Monkeys', 'AM', 'Indie Rock', 2013, 'Domino', 'LP', 3100, 'NM', '78bpIziExqiI9qztvNFlQu', ['bpOSxM0rNPM', 'VQH8ZTgna3Q', '6366dxFf-Os']],
  ['Gary Moore', 'Corridors of Power', 'Hard Rock', 1982, 'Virgin', 'LP', 2700, 'VG+', '0ls3z6WxgkMJI4JV2cVPBK', ['c0_ofv8xIWw', 'W9Oo8oWi8uc']],
  ['Gary Moore', 'Still Got the Blues', 'Blues Rock', 1990, 'Virgin', 'LP', 3200, 'VG+', '5yrouz3mmUWSsCufl1tLUJ', ['0dWDM0k3OE8']],
  ['Type O Negative', 'Bloody Kisses', 'Gothic Metal', 1993, 'Roadrunner', 'LP', 4500, 'VG+', '127mCJhPsHAB33rOYybK04', ['3sMALbhJU6M', 'vFwYJYl5GUQ']],
  ['Type O Negative', 'October Rust', 'Gothic Metal', 1996, 'Roadrunner', 'LP', 4800, 'VG+', '46NjYrJ5v5ZTIHMb1DrAgl', ['KgkBWZXVLyk']],
  ['Linkin Park', 'Hybrid Theory', 'Nu Metal', 2000, 'Warner Bros.', 'LP', 3000, 'NM', '2pKw6GERJVAD61449B1EEM', ['eVTXPUF4Oz4', 'Gd9OhYroLN0']],
  ['Linkin Park', 'Meteora', 'Nu Metal', 2003, 'Warner Bros.', 'LP', 3000, 'NM', '4Gfnly5CzMJQqkUFfoHaP3', ['kXYiU_JCYtU', 'LYU-8IFcDPw', 'v2H4l9RpkwM', 'zsCD5XCu6CM']],
  ['Scorpions', 'Love at First Sting', 'Hard Rock', 1984, 'Harvest', 'LP', 2800, 'VG+', '71cfSO0iO1fjgQLEb3Wc6C', ['6yP1tcy9a10', '7pOr3dBFAeY']],
  ['Scorpions', 'Crazy World', 'Hard Rock', 1990, 'Vertigo', 'LP', 2900, 'VG+', '3dLKM8bD8R3H3XnSOXGjTF', ['n4RjJKxsamQ', '1UUYjd2rjsE']],
];
