// 60 fictional records. Any resemblance to real artists is coincidental.
// [artist, title, genre, year, label]
export const RECORDS = [
  ['Marlow Static', 'Low Tide Radio', 'Dream Pop', 1994, 'Saltwire'],
  ['The Velvet Orchard', 'Pressed Flowers', 'Psych Folk', 1971, 'Greenroom'],
  ['Ines Caldera', 'Volcano Hours', 'Latin Jazz', 1968, 'Basalto'],
  ['Night Bus Choir', 'Last Stop, Lit Windows', 'Ambient', 2003, 'Terminal'],
  ['Okonkwo & The Brass Kites', 'Harmattan Funk', 'Afrobeat', 1976, 'Kola Nut'],
  ['Juniper Vale', 'Paper Moons', 'Folk', 1972, 'Hearth'],
  ['Cassette Ghosts', 'Rewind the Weather', 'Synthpop', 1985, 'Magnetic'],
  ['Sable Kingdom', 'Black Glass Sermon', 'Post-Punk', 1981, 'Cathedral'],
  ['Dorotea Lune', 'Canzoni per la Notte', 'Chanson', 1964, 'Vespa'],
  ['Hollow Pines', 'Snowline', 'Indie Rock', 1999, 'Timberline'],
  ['Rafi Kader Trio', 'Blue Medina', 'Jazz', 1962, 'Souk'],
  ['Pastel Engines', 'Motorik Sundays', 'Krautrock', 1974, 'Autobahn'],
  ['Mira Sol', 'Soft Architecture', 'Neo-Soul', 2012, 'Concrete'],
  ['Thunder Lagoon', 'Reef Static', 'Surf Rock', 1965, 'Riptide'],
  ['The Quiet Arcade', 'Coin-Op Hearts', 'Chiptune', 2008, '8-Bit Ltd'],
  ['Anselm Gray', 'Etudes for a Grey Room', 'Modern Classical', 2016, 'Felt'],
  ['Kumo Kumo', 'Cloud Gardening', 'City Pop', 1983, 'Neon Tokyo'],
  ['Dust Bowl Prophets', 'Rust & Revelation', 'Country', 1970, 'Prairie'],
  ['Lagos Lightworks', 'Generator Love', 'Highlife', 1973, 'Ikeja'],
  ['Aurora Fuse', 'Northern Circuitry', 'Techno', 1996, 'Polar'],
  ['Saint Ozone', 'Holy Smog', 'Shoegaze', 1991, 'Fuzzbox'],
  ['Clementine Rowe', 'Orange Peel Letters', 'Singer-Songwriter', 1975, 'Citrus'],
  ['The Midnight Cartographers', 'Maps of Nowhere', 'Prog Rock', 1977, 'Compass'],
  ['Bruma', 'Neblina', 'Bossa Nova', 1963, 'Ipanema Sound'],
  ['Hex Parlour', 'Spells for Small Rooms', 'Darkwave', 1988, 'Ouija'],
  ['Otis Fairweather', 'Barometer Blues', 'Blues', 1959, 'Delta Fog'],
  ['Prism Youth', 'Teenage Spectrum', 'Power Pop', 1979, 'Rainbow'],
  ['Selva Negra', 'Canopy Drums', 'Cumbia', 1978, 'Tropico'],
  ['Wren & Wire', 'Telegraph Songs', 'Americana', 2005, 'Morse'],
  ['Copper Moth', 'Lamplight Dances', 'Indie Folk', 2010, 'Filament'],
  ['Zara Okafor', 'Gold Leaf', 'R&B', 1998, 'Gilded'],
  ['Fennec', 'Desert Frequencies', 'Desert Blues', 2009, 'Sahel'],
  ['Analog Bloom', 'Photosynthesis', 'IDM', 2001, 'Chlorophyll'],
  ['The Lantern Society', 'Small Hours Club', 'Lounge', 1960, 'Velour'],
  ['Viktor Halden', 'Fjord Suite', 'Jazz', 1969, 'Nordlys'],
  ['Glass Animals Club', 'Fragile Menagerie', 'Art Pop', 1986, 'Vitrine'],
  ['Moonbeam Motel', 'Vacancy', 'Lo-Fi', 2014, 'Roadside'],
  ['Ruby Calloway', 'Red Light Lullabies', 'Soul', 1967, 'Crimson'],
  ['Tidal Hum', 'Undertow', 'Post-Rock', 2002, 'Fathom'],
  ['Basilisk', 'Stone Gaze', 'Doom Metal', 1984, 'Granite'],
  ['Pepper & Smoke', 'Barbecue Gospel', 'Southern Soul', 1972, 'Hickory'],
  ['Lumen Drift', 'Afterglow Studies', 'Ambient', 2019, 'Halation'],
  ['Hanoi Satellite', 'Monsoon Transmission', 'Psych Rock', 1970, 'Orbit'],
  ['Celeste Marin', 'Salt & Sapphire', 'Jazz Vocal', 1958, 'Bluewater'],
  ['The Tin Can Telephones', 'Long Distance', 'Garage Rock', 1966, 'Party Line'],
  ['Oxblood', 'Leather Weather', 'Hard Rock', 1975, 'Tannery'],
  ['Nadia Faro', 'Lighthouse Keeper', 'Fado', 1961, 'Atlântico'],
  ['Kilowatt Kids', 'Brownout', 'Electro', 1983, 'Voltage'],
  ['Silk Road Orchestra', 'Caravanserai', 'World Fusion', 1980, 'Spice Route'],
  ['Pale Harbor', 'Fog Signals', 'Slowcore', 1995, 'Mooring'],
  ['Dandelion Riot', 'Seed Bombs', 'Riot Grrrl', 1993, 'Weedkiller'],
  ['Mercury Lounge Quartet', 'Quicksilver', 'Hard Bop', 1961, 'Element'],
  ['Ember Atlas', 'Coal Country Hymns', 'Folk Rock', 1973, 'Mineshaft'],
  ['Tropic of Neon', 'Palm Synth Paradise', 'Synthwave', 2015, 'Sunset Grid'],
  ['Ghostwood', 'Hollow Ring', 'Folk Horror', 2018, 'Lichgate'],
  ['Sunday Mechanics', 'Grease & Grace', 'Gospel', 1969, 'Workshop'],
  ['Ultraviolet Bureau', 'Classified Light', 'Electronic', 1999, 'Redacted'],
  ['Amara Ndiaye', 'Baobab Lullaby', 'Mbalax', 1987, 'Dakar Sound'],
  ['Velvet Cosmonaut', 'Zero Gravity Ballroom', 'Space Disco', 1978, 'Sputnik'],
  ['The Last Polaroids', 'Overexposed', 'Indie Pop', 2006, 'Instant'],
];

// Real releases. Metadata is factual (artist, title, original year, original
// label). Catalogue numbers are left out rather than guessed. Sleeves are the
// shop's own generated art, not the copyrighted originals. Every Spotify album
// ID was checked against https://open.spotify.com/oembed on 2026-11-26.
// [artist, title, genre, year, label, format, price (cents), condition, spotify album id, youtube video ids]
//
// YouTube: full songs from the artists' official channels or their labels'
// official "Topic" channels only (never fan uploads). Each ID was checked with
// https://www.youtube.com/oembed (uploader) and by loading it in the YouTube IFrame
// player (oEmbed alone misses label embed blocks, YouTube error 150) on 2026-11-27.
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
  ['Nirvana', 'Nevermind', 'Grunge', 1991, 'DGC', 'LP', 3300, 'NM', '2UJcKiJxNryhL050F5Z1Fk', ['hTWKbfoikeg', 'vabnZ9-ex7o']],
  ['Pearl Jam', 'Ten', 'Grunge', 1991, 'Epic', 'LP', 3000, 'VG+', '5B4PYA7wNN4WdEXdIJu58a', ['qM0zINtulhM']],
  ['Van Halen', 'Van Halen', 'Hard Rock', 1978, 'Warner Bros.', 'LP', 2900, 'VG+', '7DdEbYFPKTZ8KB4z6L4UnQ', ['i5txwFv-zYM']],
  ['Def Leppard', 'Hysteria', 'Hard Rock', 1987, 'Mercury', 'LP', 2600, 'VG+', '1ja2qzCrh6bZykcojbZs82', ['T7atGjCspU4']],
];

// Real Spotify tracks used only to exercise the player. Verify they still
// resolve in your region before relying on them.
export const TEST_SPOTIFY_URIS = [
  'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
  'spotify:track:3n3Ppam7vgaVa1iaRUc9Lp',
  'spotify:track:0VjIjW4GlUZAMYd2vXMi3b',
  'spotify:track:5ghIJDpPoe3CfHMGu71E6T',
  'spotify:track:7qiZfU4dY1lWllzX7mPBI3',
];
