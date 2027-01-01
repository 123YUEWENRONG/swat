const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { tmpdir } = require('node:os');
const { createServer } = require('../server.cjs');

// A fresh loopback port and score file per test. Only restart() reuses a score file.
async function fixture(t) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'swat-board-'));
  let server;
  async function stop() {
    if (!server?.listening) return;
    const closed = once(server, 'close');
    server.close();
    server.closeIdleConnections?.();
    await closed;
  }
  async function restart() {
    await stop();
    server = createServer(dir);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
  }
  t.after(async () => {
    await stop();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await restart();
  const request = (url, opts) => fetch('http://127.0.0.1:' + server.address().port + url, opts);
  async function read(kind = 'mosquito', difficulty = 'easy') {
    const res = await request('/api/scores?' + new URLSearchParams({ kind, difficulty }));
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /^application\/json/);
    return res.json();
  }
  async function submit(entry, status = 200, headers = {}) {
    const res = await request('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof entry === 'string' ? entry : JSON.stringify(entry),
    });
    assert.equal(res.status, status);
    return res.json();
  }
  return { dir, restart, request, read, submit };
}

function entry(n = 2) {
  return {
    name: '阿夏',
    kind: 'mosquito',
    difficulty: 'easy',
    date: 1741000000000 + n,
    stats: { score: n * 100, hits: n, shots: n + 3 },
  };
}

test('Only served HTML advertises the shared leaderboard; opening it and reading do not create scores', async (t) => {
  const { request, read, dir } = await fixture(t);
  const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const marker = '<meta name="swat-server" content="1">';
  assert.ok(!source.includes(marker));
  for (const route of ['/', '/index.html']) {
    const res = await request(route);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/html/);
    assert.equal(await res.text(), source.replace('</head>', marker + '</head>'));
  }
  assert.deepEqual(await read(), []);
  assert.deepEqual(fs.readdirSync(dir), []);
});

test('Explicit submission saves just the public fields and survives restart without duplicate rows', async (t) => {
  const { submit, read, restart } = await fixture(t);
  const r = entry();
  const extra = { ...r, name: ' 阿夏 ', stats: { ...r.stats, created: 7 }, level: 4, personality: '暴躁' };
  assert.deepEqual(await submit(extra), { saved: true });
  assert.deepEqual(await read(), [r]);
  await restart();
  assert.deepEqual(await read(), [r]);
  assert.deepEqual(await submit(r), { saved: true });
  assert.deepEqual(await read(), [r]);
});

test('The ten highest scores are sorted and kept separately by species and difficulty', async (t) => {
  const { submit, read, restart } = await fixture(t);
  for (const n of [9, 3, 4, 7, 2, 8, 6, 5, 11, 10, 12]) {
    assert.deepEqual(await submit(entry(n)), { saved: true });
  }
  assert.deepEqual(await submit(entry(1)), { saved: false });
  const boards = [
    ['mosquito', 'normal'],
    ['fly', 'easy'],
    ['fly', 'normal'],
  ];
  for (const [kind, difficulty] of boards) {
    assert.deepEqual(await read(kind, difficulty), []);
    assert.deepEqual(await submit({ ...entry(1), kind, difficulty }), { saved: true });
  }
  await restart();
  assert.deepEqual(
    await read(),
    Array.from({ length: 10 }, (_, i) => entry(12 - i)),
  );
  for (const [kind, difficulty] of boards) {
    assert.deepEqual(await read(kind, difficulty), [{ ...entry(1), kind, difficulty }]);
  }
});

test('Invalid boards, methods, submissions and oversized payloads do not change the leaderboard', async (t) => {
  const { request, read, submit } = await fixture(t);
  assert.equal((await request('/api/scores')).status, 400);
  assert.equal((await request('/api/scores?kind=fly&difficulty=other')).status, 400);
  assert.equal((await request('/api/scores', { method: 'PUT' })).status, 405);
  await submit('{', 400);
  await submit(null, 400);
  await submit(entry(), 403, { 'Content-Type': 'text/plain' });
  await submit(entry(), 403, { 'Sec-Fetch-Site': 'cross-site' });
  await submit({ ...entry(), extra: 'x'.repeat(2049) }, 413);
  for (const patch of [
    { kind: 'other' },
    { difficulty: 'other' },
    { name: ' ' },
    { name: '过长的昵称不应该出现在榜单上' },
    { name: '换行\n符' },
    { date: -1 },
    { date: 'yesterday' },
    { stats: null },
  ])
    await submit({ ...entry(), ...patch }, 400);
  for (const patch of [
    { hits: 0 },
    { shots: 1 },
    { score: -5 },
    { score: 201 },
    { score: 9990 },
    { score: '200' },
  ]) {
    await submit({ ...entry(), stats: { ...entry().stats, ...patch } }, 400);
  }
  assert.deepEqual(await read(), []);
});

test('The saved data file and server source are outside the public game assets', async (t) => {
  const { request, dir, submit } = await fixture(t);
  await submit(entry());
  assert.ok(fs.existsSync(path.join(dir, 'ranking.json')));
  for (const route of ['/.data/ranking.json', '/.data/ranking.json.tmp', '/ranking.json', '/server.cjs']) {
    const res = await request(route);
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'not found' });
    assert.equal((await request(route, { method: 'HEAD' })).status, 404);
  }
  const asset = await request('/assets/title.webp', { method: 'HEAD' });
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get('content-type'), 'image/webp');
});
