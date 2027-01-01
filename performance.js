'use strict';

// Different characters read different gestures. All geometry here is normalized to
// the insect's size so changing the screen or racket can't change a personality.
const temperaments = [
  {
    id: 'hot',
    name: '暴躁',
    pose: 'rage',
    tactic: '移动拍影紧追，等它冲过头',
    tell: '它气得冒烟，急刹后会晕头转向。',
    favorites: ['launch', 'stop', 'feint'],
  },
  {
    id: 'actor',
    name: '戏精',
    pose: 'fake',
    tactic: '靠近让它装死，再移开拍影',
    tell: '看到你离开，它会睁眼偷看。',
    favorites: ['fake', 'fake', 'feint'],
  },
  {
    id: 'shy',
    name: '胆小',
    pose: 'scared',
    tactic: '拦在前面，把它逼进墙角',
    tell: '它会折返撞墙，晕在墙角。',
    favorites: ['stop', 'feint', 'launch'],
  },
  {
    id: 'vain',
    name: '自恋',
    pose: 'bow',
    tactic: '把拍影停住，等它凑来摆拍',
    tell: '它把拍子当镜头，鞠躬时会停住。',
    favorites: ['circle', 'ear', 'groom'],
  },
  {
    id: 'curious',
    name: '好奇',
    pose: 'groom',
    tactic: '故意拍空桌面，引它来看',
    tell: '它会在刚才的落点搓手。',
    favorites: ['groom', 'groom', 'ear'],
  },
];
const castOrder = [0, 1, 2, 3, 4, 1, 4, 2, 3, 0];
const actsOnStage = {
  point: { line: '要不重来？', wind: 1.22, stay: 1.06 },
  clock: { line: '表走得比你快！', wind: 1.04, stay: 0.92 },
  score: { line: '这分数，包我身上！', wind: 1.16, stay: 0.98 },
  idle: { line: '你不动我不动', wind: 0.76, stay: 1.66 },
  laugh: { line: '哈哈，拍得好准！', wind: 0.92, stay: 0.79 },
  dance: { line: '这段给我录上！', wind: 1.36, stay: 0.78 },
  bow: { line: '谢谢各位捧场！', wind: 0.95, stay: 1.05 },
  yawn: { line: '打完叫醒我。', wind: 1.04, stay: 1.02 },
};
class PerformanceDirector {
  constructor(g) {
    this.g = g;
    this.resetHand();
    this.idleAt = 8;
    this.showAt = 10 + Math.random() * 5;
    this.lastSkit = '';
    this.misses = 0;
    this.lastMove = -10;
    this.clockShown = false;
    this.lastLure = '';
    this.nextShow = 3;
    this.showReadyAt = 0;
  }
  get temperament() {
    return temperaments[castOrder[this.g.level - 1]];
  }
  resetHand() {
    this.pressure = 0;
    this.still = 0;
    this.hand = null;
    this.active = false;
  }
  aim(x, y) {
    // Work from the pointer path before assisted snapping. A stationary finger
    // can't chase an actor simply because the auto-aim happens to follow it.
    const g = this.g;
    this.active = true;
    if (!this.hand || Math.hypot((x - this.hand.x) * g.w, (y - this.hand.y) * g.h) > g.u * 0.039) {
      this.lastMove = g.elapsed;
      this.idleAt = g.elapsed + 8;
      this.hand = { x, y };
      this.still = 0;
    }
  }
  release() {
    this.active = false;
    this.pressure = 0;
    this.still = 0;
  }
  onSwing() {
    this.idleAt = this.g.elapsed + 8;
  }
  onHit() {
    if (this.g.state === 'bait' && this.initiated) this.lastLure = this.action;
    else this.lastLure = '';
    this.misses = 0;
    this.nextShow = 3;
    this.pressure = 0;
    this.still = 0;
  }
  onMiss(fooled, graze, face) {
    const g = this.g;
    if (graze) {
      this.misses = 0;
      this.nextShow = 3;
    } else this.misses++;
    if (face) return false;
    if (this.misses > 0 && this.misses % 5 === 0) {
      this.scene('point', true);
      return true;
    }
    if (this.misses >= this.nextShow && g.time > 2 && g.elapsed >= this.showReadyAt) {
      this.showReadyAt = g.elapsed + 11;
      this.nextShow = this.misses + 4;
      if (this.nextShow % 5 === 0) this.nextShow++;
      g.theatre.start();
      return true;
    }
    if (fooled || graze) return false;
    if (g.normal && this.temperament.id === 'curious' && g.shot.y >= g.table && g.state === 'cruise') {
      this.provoke('curious');
      return true;
    }
    if (!g.normal && this.misses >= 2 && (this.misses === 2 || (this.misses > 3 && Math.random() < 0.38))) {
      this.randomScene(true);
      return true;
    }
    return false;
  }
  randomScene(counter = false) {
    const options = [
      'laugh',
      'dance',
      'bow',
      'yawn',
      'score',
      ...({ actor: ['bow', 'dance'], vain: ['dance'], hot: ['laugh'] }[this.temperament.id] || []),
    ].filter((x) => x !== this.lastSkit);
    this.scene(options[Math.floor(Math.random() * options.length)], counter);
  }
  scene(scene, counter = false) {
    const g = this.g,
      script = actsOnStage[scene];
    this.lastSkit = scene;
    this.showAt = g.elapsed + 11 + Math.random() * 6;
    if (scene === 'idle') this.idleAt = g.elapsed + 14;
    this.action = scene;
    this.counter = counter;
    this.initiated = false;
    g.wind = script.wind;
    g.window = g.normal ? (scene === 'point' ? 0.4 : 0.35) - (g.level - 1) * 0.009 : script.stay;
    g.begin('skit', g.wind + g.window);
    g.facing = this.pointTarget ? (scene === 'score' ? 1 : -1) : g.x > 0.5 ? -1 : 1;
    const portrait = g.h >= g.w;
    g.tx =
      scene === 'point'
        ? portrait
          ? 0.74
          : 0.862
        : scene === 'idle'
          ? 0.48
          : 0.5 + (g.x > 0.5 ? 0.11 : -0.11);
    g.ty =
      scene === 'point'
        ? portrait
          ? 0.265
          : 0.292
        : scene === 'idle'
          ? g.table + 0.035
          : scene === 'bow'
            ? 0.64
            : 0.48;
    this.line = script.line;
    if (scene === 'score') {
      g.tx = portrait ? 0.29 : 0.186;
      g.ty = portrait ? 0.282 : 0.315;
      this.line = g.stats.score ? g.stats.score + ' 分？我让的！' : '这个零画得真圆！';
    }
    if (scene === 'clock') {
      this.clockShown = true;
      g.tx = 0.5 - (1.1 * g.u) / g.w;
      g.ty = portrait ? 0.282 : 0.274;
    }
    this.pressure = this.still = 0;
    this.cued = false;
    g.stats.skits++;
  }
  provoke(action) {
    const g = this.g;
    this.action = action;
    this.pressure = 0;
    this.still = 0;
    this.initiated = action !== 'actor';
    this.counter = action === 'curious';
    const clampHere = (n, l, h) => Math.min(h, Math.max(l, n));
    this.doubleTake = this.lastLure === action;
    this.side = g.x > 0.5 ? -1 : 1;
    g.wind =
      { hot: 0.69, actor: 1.52, shy: 0.57, vain: 0.7, curious: 0.88 }[action] + (this.doubleTake ? 0.34 : 0);
    g.window = 0.49 - (g.level - 1) * 0.016 - (this.doubleTake ? 0.062 : 0);
    g.begin('bait', g.wind + g.window);
    g.tx = g.x;
    g.ty = g.y;
    this.cued = false;
    switch (action) {
      case 'hot': {
        const dir = g.aim.x >= g.x ? 1 : -1;
        g.tx = clampHere(g.aim.x + dir * 0.125, 0.14, 0.86);
        g.ty = clampHere(g.aim.y, 0.29, 0.67);
        g.facing = dir;
        g.sound('rage');
        g.say('你再追一个试试！', g.wind);
        break;
      }
      case 'shy':
        g.tx = g.facing === 1 ? 0.135 : 0.865;
        g.ty = g.y > 0.5 ? 0.66 : 0.31;
        g.facing *= -1;
        g.sound('scared');
        g.say('借过借过！', 0.55);
        break;
      case 'vain':
        g.tx = clampHere(g.aim.x, 0.15, 0.85);
        g.ty = clampHere(g.aim.y, 0.26, 0.71);
        g.say('拍我左脸！', g.wind);
        break;
      case 'curious':
        g.tx = clampHere(g.shot.x, 0.1, 0.9);
        g.ty = clampHere(g.shot.y, g.table + 0.02, 0.873);
        g.say('什么东西掉了？', g.wind);
        break;
      case 'actor':
        if (g.mercy) {
          g.wind *= 0.7;
          g.duration = g.window + g.wind;
          g.mercy = false;
          g.missRun = g.fakeRun = 0;
          g.message('它急了！假死变短了');
        }
        break;
    }
    // On a repeated lure it first heads for last time's landing, then sidesteps.
    this.decoy = { x: g.tx, y: g.ty };
    if (this.doubleTake) {
      const direction = g.tx > 0.5 ? -1 : 1;
      const hop = Math.min((g.u * 1.52) / g.w, 0.21);
      if (action === 'shy') g.ty = g.ty > 0.5 ? 0.31 : 0.67;
      else g.tx = clampHere(g.tx + direction * hop, 0.12, 0.88);
      if (action === 'hot') g.ty = g.ty > 0.48 ? g.ty - 0.125 : g.ty + 0.125;
    }
    if (this.initiated) g.stats.lures++;
  }
  // The normal difficulty reads the player's direction, proximity and intent,
  // not a click counter. Movement is sampled as elapsed seconds, not frames.
  observe(dt) {
    const g = this.g;
    if (g.shot || g.state !== 'cruise' || (g.act === 'bite' && g.progress > 0.45) || g.mercy) return;
    if (!this.clockShown && g.time <= 12 && g.time > 3) {
      this.scene('clock');
      return;
    }
    if (g.elapsed >= this.idleAt) {
      this.scene('idle');
      return;
    }
    if (g.elapsed >= this.showAt) {
      this.randomScene();
      return;
    }
    if (!g.normal || !this.active || !this.hand) return;
    const { id } = this.temperament;
    const dx = ((this.hand.x - g.x) * g.w) / g.u,
      dy = ((this.hand.y - g.y) * g.h) / g.u;
    const distance = Math.hypot(dx, dy);
    const moving = g.elapsed - this.lastMove < 0.145;
    if (!moving) this.still += dt;
    if (id === 'vain' && this.still > 0.58 && distance < 4.4) {
      this.provoke('vain');
      return;
    }
    let good = false,
      wait = 0.2;
    if (id === 'hot') {
      good = distance < 1.07 && moving;
      wait = 0.36;
    } else if (id === 'shy') {
      good = dx * g.facing > 0.34 && distance < 2.05 && Math.abs(dy) < 0.92;
      wait = 0.122;
    } else if (id === 'actor') {
      good = distance < 1.02;
      wait = 0.165;
    }
    this.pressure = Math.max(0, this.pressure + (good ? dt : -dt * 1.65));
    if (this.pressure >= wait) this.provoke(id);
  }
  get pointTarget() {
    if (this.g.state !== 'skit') return '';
    return { point: 'restart', score: 'points', clock: 'clock' }[this.action] || '';
  }
  get pose() {
    const g = this.g,
      a = this.action;
    if (g.state === 'skit') {
      if (g.t < 0.35) return 'cruise';
      if (this.pointTarget) return g.open ? 'laugh' : 'point';
      if (a === 'idle') return g.t >= 0.66 ? 'groom' : 'stop';
      if (a === 'laugh' && !g.open) return 'taunt';
      if (a === 'dance' && g.open) return 'dizzy';
      return a;
    }
    if (a === 'actor') return g.open ? 'wake' : 'fake';
    if (a === 'curious') return g.open ? 'groom' : 'cruise';
    if (a === 'vain') return g.open ? 'bow' : 'taunt';
    return g.open ? 'dizzy' : a === 'hot' ? 'rage' : 'scared';
  }
  move() {
    const g = this.g,
      a = this.action;
    const clamp01 = (n) => Math.max(0, Math.min(1, n));
    const ease = (n) => clamp01(n) ** 2 * (3 - 2 * clamp01(n));
    if (g.state === 'bait' && a === 'actor' && !g.open) {
      const far = this.hand && Math.hypot((this.hand.x - g.x) * g.w, (this.hand.y - g.y) * g.h) > g.u * 1.62;
      if (g.t > 0.28 && !this.initiated && this.active && far && this.lastMove >= g.elapsed - g.t) {
        this.initiated = true;
        g.stats.lures++;
        g.wind = Math.min(g.wind, g.t + (this.doubleTake ? 0.51 : 0.17));
        g.duration = g.wind + g.window;
      } else if (!this.initiated && g.t >= g.wind) {
        g.window = 0.21;
        g.duration = g.wind + g.window;
      }
    }
    const stage = g.state === 'skit';
    const q = clamp01(g.t / g.wind),
      tau = 2 * Math.PI;
    const r = stage ? ease(g.t / 0.48) : a === 'hot' ? ease((q - 0.43) / 0.57) : ease(q * 1.14);
    let x = g.sx + (g.tx - g.sx) * r,
      y = g.sy + (g.ty - g.sy) * r,
      angle = 0;
    const goal = stage ? (a === 'point' ? 1.34 : 1.22) : 1.07;
    let scale = g.startScale + (goal - g.startScale) * ease(g.t / 0.34);
    if (stage) {
      y -= 0.085 * Math.sin(r * Math.PI);
      if (g.t > 0.35 && !this.cued) {
        this.cued = true;
        g.say(this.line, g.duration - g.t);
        g.sound(this.pointTarget ? 'point' : a === 'idle' ? 'rub' : a);
      }
      const phase = clamp01((g.t - 0.45) / Math.max(0.12, g.wind - 0.45));
      if (a === 'dance') {
        x += 0.135 * Math.sin(phase * tau);
        y -= Math.abs(0.065 * Math.sin(phase * tau * 2));
        angle = 0.29 * Math.sin(phase * tau * 3);
      }
      if (this.pointTarget) angle = g.facing * (0.09 - 0.09 * Math.sin(14 * g.t));
      if (a === 'bow') angle = 0.23 * Math.sin(phase * Math.PI);
      if (a === 'laugh') y -= 0.024 * Math.abs(Math.sin(g.t * 16));
      if (a === 'yawn') scale += 0.1 * Math.sin(Math.PI * phase);
    } else {
      if (a === 'hot') {
        x -= g.facing * 0.048 * Math.sin(Math.PI * Math.min(q / 0.43, 1));
        angle = 0.29 * Math.sin(Math.PI * r) * g.facing;
      } else if (a === 'shy') {
        y -= 0.062 * Math.sin(r * tau * 1.5);
        angle = 0.3 * Math.sin(r * tau * 2);
      } else if (a === 'actor') scale *= 0.86 + 0.035 * Math.sin(g.t * 7);
      else y -= 0.083 * Math.sin(r * Math.PI);
      if (this.doubleTake) {
        const move = ease(g.t / Math.max(0.12, g.wind - 0.34)),
          juke = ease((g.t - g.wind + 0.255) / 0.255);
        x = g.sx + (this.decoy.x - g.sx) * move + (g.tx - this.decoy.x) * juke;
        y = g.sy + (this.decoy.y - g.sy) * move + (g.ty - this.decoy.y) * juke;
        y -= Math.sin(juke * Math.PI) * 0.066;
        angle = 0.38 * Math.sin(juke * Math.PI) * this.side;
        if (!this.cued && g.t > g.wind - 0.33) {
          this.cued = true;
          g.sound('graze');
          g.say('还来这招？', 0.39);
        }
      }
    }
    if (!g.open && g.t >= g.wind) {
      g.open = true;
      if (!stage) g.sound({ actor: 'reveal', vain: 'bow', curious: 'rub' }[a] || 'dizzy');
      if (stage && this.pointTarget) g.sound('laugh');
      if (a === 'dance') g.sound('dizzy');
    }
    g.x = Math.max(0.095, Math.min(0.905, x));
    g.y = Math.max(0.18, Math.min(0.878, y));
    g.z = g.open || a === 'actor' ? g.height(g.y) : g.sz + (g.height(g.ty) - g.sz) * r;
    g.angle = angle;
    g.scale = scale;
  }
}
if (typeof module !== 'undefined') module.exports = { PerformanceDirector, temperaments };
