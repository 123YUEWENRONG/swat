const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle } = require('../engine.js');

function match(level = 1, difficulty = 'normal', mobile = false) {
  const g = new Battle(mobile ? 'mosquito' : 'fly', 0, () => {}, difficulty);
  g.resize(...(mobile ? [390, 844] : [1280, 720]));
  g.level = level;
  return g;
}
function advance(g, t, aim) {
  const n = Math.ceil(t * 120);
  for (let i = 0; i < n; i++) {
    aim?.();
    g.tick(t / n);
  }
}
function hit(g, touch = false) {
  assert.ok(g.open);
  g.setAim(g.x * g.w, g.y * g.h, touch);
  assert.ok(g.swing(touch));
  advance(g, 0.16);
  assert.equal(g.shot.outcome, 'hit');
}
function miss(g) {
  g.setAim(0.97 * g.w, 0.95 * g.h);
  assert.ok(g.swing());
  advance(g, 0.16);
  assert.equal(g.shot.outcome, 'miss');
}

test('Only normal mode responds to sustained movement, including drag on a phone', () => {
  for (const mobile of [true, false]) {
    for (const difficulty of ['easy', 'normal']) {
      const g = match(1, difficulty, mobile);
      assert.equal(g.personality.id, 'hot');
      // Move with the flight path, with or without touch snapping.
      advance(g, 0.58, () => g.setAim(g.x * g.w, g.y * g.h + (mobile ? g.touchOffset : 0), mobile, mobile));
      if (!g.normal) {
        assert.equal(g.state, 'cruise');
        assert.match(g.guidance, /黄色光圈/);
        advance(g, 1.7);
        assert.equal(g.guidance, '现在拍！');
        continue;
      }
      assert.equal(g.state, 'bait');
      assert.equal(g.pose, 'rage');
      assert.ok(!g.open);
      advance(g, g.wind - g.t + 0.06);
      assert.equal(g.pose, 'dizzy');
      assert.doesNotMatch(g.guidance, /光圈|现在拍/);
      hit(g, mobile);
      assert.equal(g.stats.score, 180);
      assert.equal(g.stats.created, 1);
    }
  }
});
test('Holding still near a hot insect never counts as tracking', () => {
  const g = match();
  g.setAim(g.x * g.w, g.y * g.h);
  advance(g, 0.85);
  assert.equal(g.state, 'cruise');
  assert.equal(g.stats.lures, 0);
});
test('Actor pretends to be dead and peeks after retreat; a successful read stacks with the lure', () => {
  for (const retreat of [true, false]) {
    const g = match(2);
    g.setAim(g.x * g.w, g.y * g.h);
    advance(g, 0.24);
    assert.equal(g.pose, 'fake');
    assert.equal(g.stats.lures, 0);
    if (retreat) {
      g.setAim(0.85 * g.w, 0.5 * g.h);
      advance(g, 0.38);
      assert.equal(g.pose, 'wake');
      hit(g);
      assert.equal(g.stats.reads, 1);
      assert.equal(g.stats.score, 230);
      assert.equal(g.stats.lures, 1);
    } else {
      g.swing();
      advance(g, 0.2);
      assert.equal(g.shot.outcome, 'fooled');
      assert.equal(g.stats.fooled, 1);
      assert.equal(g.stats.score, 0);
    }
  }
});
test('A shy insect ignores a tail chase, retreats from a blockade, then stops in the corner', () => {
  const g = match(3);
  advance(g, 0.6, () => g.setAim(g.x * g.w - g.u, g.y * g.h));
  assert.equal(g.state, 'cruise');
  g.setAim(g.x * g.w + g.u, g.y * g.h);
  advance(g, 0.15);
  assert.equal(g.pose, 'scared');
  advance(g, 0.6);
  assert.equal(g.x, 0.135);
  assert.equal(g.pose, 'dizzy');
  hit(g);
  assert.equal(g.stats.created, 1);
});
test('A vain insect poses in front of a nearby held swatter', () => {
  const g = match(4);
  g.setAim(g.w * 0.34, g.h * 0.45);
  advance(g, 1.56);
  assert.equal(g.pose, 'bow');
  assert.ok(Math.abs(g.x - 0.34) < 0.001);
  hit(g);
  assert.equal(g.stats.score, 180);
});
test('A curious insect inspects a missed desk slap once the racket is ready again', () => {
  const g = match(5);
  g.setAim(0.48 * g.w, 0.85 * g.h);
  g.swing();
  advance(g, 0.23);
  assert.equal(g.state, 'bait');
  assert.equal(g.open, false);
  advance(g, 0.88);
  assert.equal(g.pose, 'groom');
  assert.equal(g.x, 0.48);
  assert.equal(g.shot, null);
  hit(g);
  assert.equal(g.stats.score, 180);
  assert.equal(g.stats.counters, 0);
});
test('A miss in normal mode can be punished during the returning laugh', () => {
  const g = match();
  miss(g);
  assert.equal(g.open, false);
  advance(g, g.wind - g.t + 0.08);
  assert.equal(g.pose, 'laugh');
  hit(g);
  assert.equal(g.stats.counters, 1);
  assert.equal(g.stats.score, 140);
});
test('The fifth miss points at restart, independently of the third-miss mercy rule', () => {
  for (const difficulty of ['easy', 'normal']) {
    const g = match(1, difficulty);
    for (let i = 1; i <= 5; i++) {
      miss(g);
      if (i === 3) {
        assert.ok(g.mercy);
        // Wait for the shorter fake to actually begin and clear the mercy counter.
        advance(g, g.duration - g.t + 0.02);
        advance(g, g.duration - g.t + 0.02);
        assert.equal(g.state, 'fake');
        assert.equal(g.missRun, 0);
      } else advance(g, 0.64);
    }
    assert.equal(g.director.pointTarget, 'restart');
    assert.equal(g.pose, 'point');
    assert.equal(g.bubble, '要不重来？');
    advance(g, 0.72);
    assert.equal(g.pose, 'laugh');
    hit(g);
    assert.equal(g.director.misses, 0);
    assert.equal(g.stats.score, g.normal ? 140 : 100);
  }
});
test('Inactivity provokes the standoff, then there is a real chance to swat it', () => {
  const g = match();
  for (let i = 0; i < 12 * 120 && g.state !== 'skit'; i++) g.tick(1 / 120);
  assert.ok(g.elapsed >= 8);
  advance(g, 0.92);
  assert.equal(g.bubble, '你不动我不动');
  assert.ok(g.y > g.table);
  assert.equal(g.pose, 'groom');
  hit(g);
  assert.equal(g.stats.score, 100);
});
test('Meta routines react to actual score and time, and random acts avoid immediate repeats', () => {
  const g = match();
  g.time = 11;
  advance(g, 0.55);
  assert.equal(g.director.pointTarget, 'clock');
  assert.equal(g.pose, 'point');
  g.stats.score = 1230;
  g.director.scene('score');
  advance(g, 0.55);
  assert.match(g.bubble, /1230/);
  for (let i = 0; i < 20; i++) {
    const prev = g.director.lastSkit;
    g.director.randomScene();
    assert.notEqual(g.director.lastSkit, prev);
  }
});
