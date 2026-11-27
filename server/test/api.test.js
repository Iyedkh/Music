process.env.NODE_ENV = 'test';

const { test, before, after } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const request = (await import('supertest')).default;
const { createApp } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/db.js');
const { Record } = await import('../src/models/Record.js');
const { User } = await import('../src/models/User.js');
const { buildRecords } = await import('../scripts/seed.js');
const { renderCover } = await import('../src/lib/covers.js');

const app = createApp();
const ADMIN = { email: 'test-admin@example.test', password: 'test-password-123' };
let token;

before(async () => {
  const conn = await connectDB();
  assert.match(conn.name, /_test$/, 'refusing to run against a non-test database');
  await Record.deleteMany({});
  await User.deleteMany({});
  await Record.syncIndexes();
  await Record.insertMany(buildRecords());
  await User.create({ email: ADMIN.email, passwordHash: await User.hashPassword(ADMIN.password) });
});

after(async () => {
  await Record.deleteMany({});
  await User.deleteMany({});
  await disconnectDB();
});

test('seed data: 80 unique records (60 fictional + 20 real) with valid colors and covers', () => {
  const recs = buildRecords();
  assert.equal(recs.length, 80);
  assert.equal(new Set(recs.map((r) => r.slug)).size, 80);
  assert.equal(new Set(recs.map((r) => r.spineColor)).size, 80);
  for (const r of recs) {
    assert.match(r.bgColor, /^#[0-9A-F]{6}$/);
    const svg = renderCover(r);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  }
  assert.ok(recs.filter((r) => r.spotifyUri).length >= 3);
  const official = recs.filter((r) => r.official);
  assert.equal(official.length, 20);
  for (const r of official) {
    assert.match(r.spotifyUri, /^spotify:album:[A-Za-z0-9]{22}$/);
    assert.ok(r.youtubeIds.length >= 1, `${r.title} has no YouTube songs`);
    for (const id of r.youtubeIds) assert.match(id, /^[A-Za-z0-9_-]{11}$/);
  }
  assert.ok(official.some((r) => r.artist === 'Metallica' && r.title === 'Master of Puppets'));
  assert.ok(official.some((r) => r.artist === "Guns N' Roses" && r.title === 'Appetite for Destruction'));
});

test('GET /api/health', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.db, 'up');
});

test('GET /api/records returns all records in shelf order', async () => {
  const res = await request(app).get('/api/records').expect(200);
  assert.equal(res.body.count, 80);
  const orders = res.body.records.map((r) => r.order);
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  const r = res.body.records[0];
  for (const k of ['id', 'title', 'artist', 'slug', 'price', 'condition', 'format', 'coverUrl', 'bgColor', 'spineColor', 'textColor', 'order', 'inStock']) {
    assert.ok(k in r, `missing ${k}`);
  }
  assert.ok(!('_id' in r) && !('__v' in r));
});

test('GET /api/records filters', async () => {
  const inStock = await request(app).get('/api/records?inStock=false').expect(200);
  assert.ok(inStock.body.records.every((r) => r.inStock === false));
  const q = await request(app).get('/api/records?q=velvet').expect(200);
  assert.ok(q.body.count >= 2);
  await request(app).get('/api/records?inStock=maybe').expect(400);
});

test('GET /api/records/:slug', async () => {
  const res = await request(app).get('/api/records/marlow-static-low-tide-radio').expect(200);
  assert.equal(res.body.record.title, 'Low Tide Radio');
  await request(app).get('/api/records/does-not-exist').expect(404);
});

test('admin routes require a valid token', async () => {
  await request(app).post('/api/records').send({}).expect(401);
  await request(app).post('/api/records').set('Authorization', 'Bearer nope').send({}).expect(401);
});

test('login', async () => {
  await request(app).post('/api/auth/login').send({ email: ADMIN.email, password: 'wrong' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: 'bad' }).expect(400);
  const res = await request(app).post('/api/auth/login').send(ADMIN).expect(200);
  token = res.body.token;
  assert.ok(token);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(me.body.user.email, ADMIN.email);
});

test('admin CRUD', async () => {
  const auth = { Authorization: `Bearer ${token}` };
  const body = {
    title: 'Test Pressing',
    artist: 'QA Band',
    price: 1999,
    coverUrl: '/covers/test.svg',
    bgColor: '#F2D24B',
    spineColor: '#C23B22',
  };

  await request(app).post('/api/records').set(auth).send({ ...body, price: -1 }).expect(400);
  await request(app).post('/api/records').set(auth).send({ ...body, hacked: true }).expect(400);

  const created = await request(app).post('/api/records').set(auth).send(body).expect(201);
  const rec = created.body.record;
  assert.equal(rec.slug, 'qa-band-test-pressing');
  assert.equal(rec.order, 80);
  assert.equal(rec.textColor, '#141210'); // dark ink on yellow

  await request(app).post('/api/records').set(auth).send(body).expect(409);

  const patched = await request(app).patch(`/api/records/${rec.id}`).set(auth).send({ bgColor: '#1B1F3B', inStock: false }).expect(200);
  assert.equal(patched.body.record.textColor, '#F2EBDD'); // recomputed to cream
  assert.equal(patched.body.record.inStock, false);

  await request(app).patch('/api/records/not-an-id').set(auth).send({ price: 1 }).expect(400);
  await request(app).delete(`/api/records/${rec.id}`).set(auth).expect(204);
  await request(app).delete(`/api/records/${rec.id}`).set(auth).expect(404);
});

test('unknown routes and bad JSON', async () => {
  await request(app).get('/api/nope').expect(404);
  await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email":')
    .expect(400);
});
