// Optional shared leaderboard. Static hosting and the portable game never call
// this API. Only the explicit “提交同服榜” action sends a result to this host.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};
const valid = (kind, difficulty) =>
  ['mosquito', 'fly'].includes(kind) && ['easy', 'normal'].includes(difficulty);
function clean(data) {
  const { kind, difficulty, date, stats, name } = data || {};
  if (
    !valid(kind, difficulty) ||
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 10 ||
    /[\u0000-\u001F\u007f\u202a-\u202e\u2066-\u2069]/u.test(name)
  )
    return;
  if (!Number.isSafeInteger(date) || date < 0 || date > 8640000000000000) return;
  const { score, hits, shots } = stats || {};
  if (
    ![score, hits, shots].every(Number.isSafeInteger) ||
    hits < 1 ||
    hits > 110 ||
    hits > shots ||
    shots > 320
  )
    return;
  if (score % 5 || score < hits * 100 || score > hits * (difficulty === 'easy' ? 275 : 330)) return;
  return { name: name.trim(), kind, difficulty, date, stats: { score, hits, shots } };
}
function createServer(dir = path.join(__dirname, '.data')) {
  const file = path.join(dir, 'ranking.json');
  let tables = {};
  if (fs.existsSync(file)) tables = JSON.parse(fs.readFileSync(file, 'utf8'));
  const files = [
    'index.html',
    'style.css',
    'art.js',
    'engine.js',
    'gear.js',
    'insect.js',
    'main.js',
    'performance.js',
    'props.js',
    'theatre.js',
    'sound.js',
    'records.js',
    ...fs
      .readdirSync(path.join(__dirname, 'assets'))
      .filter((n) => types[path.extname(n)])
      .map((n) => 'assets/' + n),
  ];
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    function json(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json;charset=utf-8' });
      res.end(JSON.stringify(data));
    }
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      if (pathname === '/api/scores') {
        if (req.method === 'GET') {
          const kind = searchParams.get('kind'),
            difficulty = searchParams.get('difficulty');
          if (!valid(kind, difficulty)) return json(400, { error: 'bad board' });
          return json(200, tables[kind + '-' + difficulty] || []);
        }
        if (req.method !== 'POST') return json(405, { error: 'method' });
        if (
          req.headers['sec-fetch-site'] === 'cross-site' ||
          req.headers['content-type']?.split(';')[0] !== 'application/json'
        )
          return json(403, { error: 'request' });
        let payload = '';
        req.setEncoding('utf8');
        for await (const part of req) {
          payload += part;
          if (payload.length > 2048) return json(413, { error: 'size' });
        }
        let entry;
        try {
          entry = clean(JSON.parse(payload));
        } catch {}
        if (!entry) return json(400, { error: 'score' });
        const key = entry.kind + '-' + entry.difficulty;
        const prev = tables[key] || [];
        if (prev.some((r) => r.name === entry.name && r.date === entry.date))
          return json(200, { saved: true });
        const next = [...prev, entry].sort((a, b) => b.stats.score - a.stats.score).slice(0, 10);
        if (next.includes(entry)) {
          const updated = { ...tables, [key]: next };
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(file + '.tmp', JSON.stringify(updated), { mode: 0o600 });
          fs.renameSync(file + '.tmp', file);
          tables = updated;
        }
        return json(200, { saved: next.includes(entry) });
      }
      const name = pathname === '/' ? 'index.html' : pathname.slice(1);
      if (!files.includes(name) || !['GET', 'HEAD'].includes(req.method))
        return json(404, { error: 'not found' });
      let body = fs.readFileSync(path.join(__dirname, name));
      if (name === 'index.html')
        body = body.toString().replace('</head>', '<meta name="swat-server" content="1"></head>');
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] });
      res.end(body);
    } catch {
      if (!res.headersSent) json(500, { error: 'unavailable' });
    }
  });
}
if (require.main === module) createServer().listen(Number(process.env.PORT || 3000), '0.0.0.0');
module.exports = { createServer };
