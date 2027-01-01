const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../records.js'), 'utf8');

function board(db = new Map(), readOnly = false) {
  const localStorage = {
    getItem(k) {
      return db.get(k) ?? null;
    },
    setItem(k, v) {
      if (readOnly) throw Error('QuotaExceededError');
      db.set(k, v);
    },
  };
  const window = {};
  vm.runInNewContext(source, { window, localStorage });
  return window.SwatRecords;
}

function record(score, date = 1250000 + score) {
  return {
    name: '夏天',
    level: 8,
    kind: 'fly',
    difficulty: 'normal',
    personality: '胆小',
    date,
    stats: { score, hits: 22, shots: 30, taunts: 7, reads: 2, best: 4, created: 4, lures: 9, counters: 3 },
  };
}

test('Top 10 survives reload, reports placement and preserves earlier scores in a tie', () => {
  const db = new Map();
  const a = board(db);
  for (let n = 1; n <= 12; n++) assert.equal(a.add(record(n * 100)), 1);
  assert.equal(a.add(record(10)), 0);
  assert.equal(a.add(record(500, 2000000)), 9);
  assert.equal(a.add(record(500, 2000000)), 9);
  const rows = board(db).list('fly', 'normal');
  assert.deepEqual(
    Array.from(rows, (r) => r.stats.score),
    [1200, 1100, 1000, 900, 800, 700, 600, 500, 500, 400],
  );
  assert.ok(rows[7].date < rows[8].date);
});

test('Boards are partitioned by species and difficulty; returned stats do not alias saved stats', () => {
  const a = board();
  const r = record(3000);
  for (const kind of ['mosquito', 'fly'])
    for (const difficulty of ['normal', 'easy']) {
      assert.equal(a.add({ ...r, kind, difficulty }), 1);
    }
  r.stats.created++;
  const copy = a.list('fly', 'normal')[0];
  assert.deepEqual(JSON.parse(JSON.stringify(copy)), record(3000));
  copy.stats.score = 1;
  assert.equal(a.list('fly', 'normal')[0].stats.score, 3000);
});

test('An invalid stored record cannot prevent play and denied writes fall back to session memory', () => {
  const db = new Map();
  board(db).add(record(2100));
  const k = [...db.keys()][0];
  const a = board(db, true);
  assert.equal(a.add(record(1300)), 2);
  assert.equal(a.list('fly', 'normal').length, 2);
  assert.equal(board(db).list('fly', 'normal').length, 1);
  db.set(k, '[');
  assert.equal(board(db).list('fly', 'normal').length, 0);
  db.set(
    k,
    JSON.stringify([null, record(-10), record('12'), { ...record(100), kind: 'mosquito' }, record(250)]),
  );
  const b = board(db);
  assert.equal(b.list('fly', 'normal').length, 1);
  assert.equal(b.add(record(1000)), 1);
  assert.equal(b.add(record(Infinity)), 0);
});

test('Share caption contains the player, opponent, score and taunts without a preview URL', () => {
  const a = board();
  const line = a.caption(record(3200));
  for (const item of ['夏天', '胆小', '苍蝇', '正常', '3200', '7次']) assert.ok(line.includes(item));
  assert.doesNotMatch(line, /https?:|localhost/);
});

test('Normal captions carry the duel score, older and novice rounds remain readable', () => {
  const a = board();
  const r = record(1880);
  assert.doesNotMatch(a.caption(r), /比分/);
  r.stats.rival = 13;
  assert.match(a.caption(r), /22 ∶ 13/);
  assert.doesNotMatch(a.caption({ ...r, difficulty: 'easy' }), /比分/);
});
