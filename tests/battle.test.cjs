const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, rackets } = require('../engine');

function play(kind = 'mosquito', type = 0) {
  const g = new Battle(kind, type, () => {});
  g.resize(1280, 720);
  return g;
}
function advance(g, t) {
  const n = Math.ceil(t * 120);
  for (let i = 0; i < n; i++) g.tick(t / n);
}
function act(g, action, offset = 0.03) {
  g.x = 0.42;
  g.y = 0.49;
  g.z = g.height(g.y);
  g.act = action;
  g.perform();
  advance(g, g.wind + offset);
}
function strike(g, d = 0, touch = false) {
  g.setAim(g.w * g.x + d, g.h * g.y, touch);
  assert.ok(g.swing(touch));
  advance(g, g.shot.delay + 0.01);
  return g.shot.outcome;
}

test('An overlap during cruise misses and repeated clicks during cooldown are ignored', () => {
  const g = play();
  assert.equal(strike(g), 'miss');
  assert.equal(g.stats.score, 0);
  assert.equal(g.stats.taunts, 1);
  assert.equal(g.swing(), false);
  assert.equal(g.stats.shots, 1);
});
test('The last visible frame still counts on the slow racket', () => {
  const g = play('fly', 1);
  act(g, 'groom');
  advance(g, g.duration - g.t - 0.001);
  assert.equal(strike(g), 'hit');
  assert.equal(g.stats.score, 100);
});
test('Swatting into the final silent frames is a trick, even if contact is later', () => {
  const g = play();
  act(g, 'fake', -0.03);
  assert.equal(strike(g), 'fooled');
  assert.equal(g.stats.fooled, 1);
  assert.equal(g.shot.cooldown, rackets[0].cool + 0.2);
  assert.equal(g.stats.reads, 0);
});
test('Reveal and bite interruption include their respective bonuses', () => {
  const g = play();
  act(g, 'fake');
  assert.equal(g.pose, 'wake');
  assert.equal(strike(g), 'hit');
  assert.equal(g.stats.reads, 1);
  assert.equal(g.stats.score, 150);
  advance(g, 0.51);
  act(g, 'bite');
  assert.equal(strike(g), 'hit');
  assert.equal(g.stats.interrupts, 1);
  assert.equal(g.stats.score, 345);
  assert.equal(g.stats.bites, 0);
});
test('A bite costs 3 extra seconds whether ignored or swatted off target', () => {
  for (const swing of [false, true]) {
    const g = play();
    act(g, 'bite');
    if (swing) assert.equal(strike(g, 300), 'miss');
    advance(g, 1);
    assert.equal(g.stats.bites, 1);
    assert.ok(Math.abs(g.time + g.elapsed - 117) < 0.00001);
  }
});
test('An edge graze has a shorter cooldown, knocks back, and awards no points', () => {
  const g = play();
  act(g, 'stop');
  assert.equal(strike(g, g.radius + 0.24 * g.u), 'graze');
  assert.ok(g.shot.cooldown < g.gear.cool);
  assert.equal(g.stats.score, 0);
  assert.equal(g.stats.grazes, 1);
});
test('Depth and surface checks reject a desk swing against a wall target', () => {
  const g = play('fly', 1);
  g.x = 0.5;
  g.y = g.table - 0.015;
  g.act = 'groom';
  g.perform();
  advance(g, g.wind + 0.06);
  g.setAim(g.w * g.x, g.h * (g.table + 0.065));
  g.swing();
  advance(g, 0.2);
  assert.equal(g.shot.outcome, 'miss');
});
test('A run of three taunts yields a shorter feint and repeated misses trigger a close-up', () => {
  const g = play();
  for (let i = 0; i < 3; i++) {
    assert.equal(strike(g, 300), 'miss');
    advance(g, 0.55);
  }
  assert.equal(g.mercy, true);
  assert.equal(g.state, 'theatre');
  advance(g, g.duration - g.t + 0.02);
  assert.equal(g.act, 'fake');
  assert.match(g.feedback, /它急了/);
  advance(g, g.duration - g.t + 0.03);
  assert.equal(g.state, 'fake');
  assert.ok(g.wind <= 1.44 * 0.7);
  g.nextFace = 1;
  strike(g, 300);
  assert.equal(g.state, 'face');
});
test('Missing a fake naturally leads to an invulnerable launch, then an opening', () => {
  const g = play();
  act(g, 'fake');
  advance(g, g.duration - g.t + 0.1);
  assert.equal(g.state, 'launch');
  assert.equal(g.open, false);
  advance(g, g.wind);
  assert.ok(g.open);
  assert.equal(strike(g), 'hit');
});
test('All rackets handle the 3 s combo deadline, four success tiers and expiry', () => {
  for (let i = 0; i < 3; i++) {
    const g = play('fly', i);
    for (const expected of [100, 220, 370, 570, 770]) {
      act(g, 'stop');
      strike(g);
      assert.equal(g.stats.score, expected);
      advance(g, 0.58);
    }
    advance(g, 3.1);
    assert.equal(g.combo, 0);
    assert.equal(g.stats.best, 5);
  }
});
test('Full 120 second games with assisted touch and mouse can reach all ten variants', () => {
  for (const kind of ['mosquito', 'fly']) {
    const g = play(kind, 2);
    const touch = kind === 'mosquito';
    if (touch) g.resize(375, 820);
    const levels = new Set();
    for (let i = 0; g.time > 0 && i < 8000; i++) {
      if (g.open && !g.shot) {
        g.setAim(g.x * g.w, g.y * g.h, touch);
        g.swing(touch);
      }
      if (kind === 'fly') assert.notEqual(g.act, 'bite');
      g.tick(1 / 60);
      levels.add(g.level);
      assert.ok(Number.isFinite(g.size) && g.x > 0 && g.x < 1 && g.y > 0 && g.y < 1);
    }
    assert.equal(g.time, 0);
    assert.equal(levels.size, 10);
    assert.ok(g.stats.hits >= 30);
    assert.equal(g.stats.taunts, 0);
    assert.ok(g.stats.reads > 0);
    assert.equal(g.swing(), false);
  }
});
