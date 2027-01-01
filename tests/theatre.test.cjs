const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle } = require('../engine.js');
function game(normal = true) {
  const sounds = [];
  const g = new Battle(
    'fly',
    0,
    (type, id) => {
      if (type === 'sound') sounds.push(id);
    },
    normal ? 'normal' : 'easy',
  );
  g.resize(1280, 720);
  g.sounds = sounds;
  return g;
}
function tick(g, t) {
  const n = Math.ceil(t * 120);
  for (let i = 0; i < n; i++) g.tick(t / n);
}
function at(g, x = g.x, y = g.y) {
  g.setAim(g.w * x, g.h * y);
  assert.ok(g.swing());
  tick(g, 0.16);
  return g.shot.outcome;
}
test('A normal swing has to start after the tell; easy retains windup tolerance', () => {
  const easy = game(false),
    normal = game();
  for (const g of [easy, normal]) {
    g.x = 0.48;
    g.y = 0.5;
    g.act = 'groom';
    g.perform();
    tick(g, g.wind - 0.03);
    assert.equal(at(g), g.normal ? 'miss' : 'hit');
  }
  assert.ok(normal.radius < easy.radius);
});
test('Rushing another swing during a taunt costs two seconds and feeds the opponent', () => {
  const g = game();
  at(g, 0.92, 0.83);
  tick(g, 0.62);
  assert.equal(g.stats.rival, 1);
  assert.equal(g.open, false);
  at(g, 0.95, 0.94);
  assert.equal(g.stats.rival, 2);
  assert.ok(Math.abs(g.time + g.elapsed - 118) < 0.00001);
});
test('The opponent scores an escape only once for the entire fake and launch sequence', () => {
  const g = game();
  g.act = 'fake';
  g.perform();
  tick(g, g.duration + 0.04);
  assert.equal(g.stats.rival, 0);
  tick(g, g.duration + 0.04);
  assert.equal(g.stats.rival, 1);
  assert.equal(g.stats.escapes, 1);
});
test('Repeated lures add a visible false landing before a tighter second opening', () => {
  const g = game();
  g.director.provoke('hot');
  const first = g.window;
  tick(g, g.wind + 0.06);
  assert.equal(at(g), 'hit');
  tick(g, 0.55);
  g.director.provoke('hot');
  assert.ok(g.director.doubleTake);
  assert.ok(g.window < first);
  tick(g, g.wind - 0.29);
  assert.equal(g.open, false);
  assert.ok(Math.abs(g.x - g.director.decoy.x) < 0.001);
  const decoy = g.x;
  tick(g, 0.35);
  assert.ok(Math.abs(g.x - decoy) > 0.06);
  assert.equal(g.pose, 'dizzy');
  assert.equal(at(g), 'hit');
});
test('Three real misses trigger one scene. A successful counter reverses the last point', () => {
  const g = game();
  for (let i = 0; i < 3; i++) {
    assert.equal(at(g, 0.94, 0.94), 'miss');
    tick(g, 0.64);
  }
  assert.equal(g.state, 'theatre');
  assert.equal(g.stats.rival, 3);
  const clock = g.time;
  tick(g, 1.1);
  assert.equal(g.time, clock);
  assert.equal(g.theatre.interactive, true);
  const p = g.theatre.mount,
    u = g.theatre.unit;
  g.setAim(g.w / 2 + p.x * u, g.h / 2 + p.y * u);
  const base = g.window;
  assert.equal(g.swing(), false);
  assert.equal(g.stats.pranks, 1);
  assert.equal(g.stats.shots, 3);
  assert.ok(g.window > base);
  tick(g, 1.06);
  assert.equal(g.pose, 'dizzy');
  assert.equal(at(g), 'hit');
  assert.equal(g.stats.rival, 2);
  assert.equal(g.stats.hits, 1);
  assert.equal(g.stats.score, 140);
  assert.equal(g.stats.counters, 1);
});
test('All three shows play before repeating, and their props, timing and audio agree', () => {
  const g = game();
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    g.sounds.length = 0;
    g.theatre.start();
    const kit = g.theatre;
    seen.add(kit.name);
    tick(g, 1.55);
    assert.ok(kit.interactive);
    assert.ok(!kit.interact(0, 0));
    g.resize(390, 844);
    tick(g, 1.2);
    assert.ok(g.sounds.includes(kit.script.sound));
    assert.equal(g.sounds.filter((x) => x === 'slate').length, 1);
    tick(g, 0.73);
    assert.ok(g.open);
    assert.equal(g.pose, 'dizzy');
    assert.ok(g.x > 0.1 && g.x < 0.9 && g.y > 0.17 && g.y < 0.85);
    tick(g, 0.6);
    assert.notEqual(g.state, 'theatre');
  }
  assert.deepEqual(seen, new Set(['hammer', 'portrait', 'award']));
});
test('Skipping keeps the counter playable even with the slowest racket still cooling', () => {
  const g = new Battle('fly', 1, () => {}, 'normal');
  g.resize(390, 844);
  g.director.misses = 2;
  g.setAim(375, 718);
  g.swing();
  tick(g, 0.2);
  assert.equal(g.state, 'theatre');
  g.theatre.skip();
  tick(g, g.wind - g.t + 0.01);
  assert.equal(g.shot, null);
  assert.ok(g.open);
  assert.equal(g.stats.pranks, 0);
});
