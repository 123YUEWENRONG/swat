'use strict';
const Director =
  typeof module === 'undefined' ? PerformanceDirector : require('./performance.js').PerformanceDirector;
const ShowDirector = typeof module === 'undefined' ? ComicTheatre : require('./theatre.js');
const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(h, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const tau = Math.PI * 2;
const rackets = [
  { name: '普通苍蝇拍', desc: '中等拍面 · 均衡顺手', radius: 0.7, delay: 0.145, cool: 0.5 },
  { name: '宽面电蚊拍', desc: '超大拍面 · 出手稍慢', radius: 0.94, delay: 0.18, cool: 0.56 },
  { name: '细网速拍', desc: '小巧拍面 · 快速出手', radius: 0.54, delay: 0.12, cool: 0.45 },
];
const variants = [
  '小淘气',
  '红头巾',
  '小豆芽',
  '棒球手',
  '蝴蝶结',
  '包工头',
  '小巫师',
  '独眼船长',
  '小恶魔',
  '嗡嗡大王',
];
const acts = ['groom', 'stop', 'feint', 'circle', 'ear', 'fake', 'bite'];
const signature = ['groom', 'stop', 'circle', 'feint', 'ear', 'groom', 'fake', 'circle', 'launch', 'feint'];
// x, y and depth are normalized so a change of orientation preserves the performance.
class Battle {
  constructor(kind, type, receive, difficulty = 'easy') {
    this.normal = difficulty === 'normal';
    this.difficulty = difficulty;
    this.director = new Director(this);
    this.theatre = new ShowDirector(this);
    this.kind = kind;
    this.type = type;
    this.gear = rackets[type];
    this.emit = receive;
    this.stats = {
      score: 0,
      shots: 0,
      hits: 0,
      taunts: 0,
      fooled: 0,
      reads: 0,
      interrupts: 0,
      bites: 0,
      best: 0,
      grazes: 0,
      lures: 0,
      created: 0,
      counters: 0,
      skits: 0,
      shows: 0,
      pranks: 0,
      rival: 0,
      escapes: 0,
    };
    this.time = 120;
    this.elapsed = 0;
    this.level = 1;
    this.combo = 0;
    this.lastHit = -10;
    this.missRun = 0;
    this.fakeRun = 0;
    this.mercy = false;
    this.nextFace = Math.floor(rand(24, 32));
    this.x = 0.12;
    this.y = 0.5;
    this.z = 0.43;
    this.angle = 0;
    this.facing = 1;
    this.scale = 1;
    this.aim = { x: 0.5, y: 0.58 };
    this.arm = 0;
    this.shot = null;
    this.plan = [];
    this.cycle = 0;
    this.bubble = '';
    this.hint = '';
    this.w = 1;
    this.h = 1;
    this.startCruise(true);
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.u = clamp(Math.min(w * 0.115, h * 0.128), 50, 160);
    if (w < h) this.u = clamp(w * 0.17, 52, 142);
    this.table = w > h ? 0.755 : 0.8;
  }
  get radius() {
    return this.u * this.gear.radius * (this.normal ? 0.78 : 1);
  }
  get size() {
    return this.u * this.scale * (0.84 + this.z * 0.36);
  }
  get remainingCombo() {
    return Math.max(0, this.lastHit + 3 - this.elapsed);
  }
  plane(y) {
    return y >= this.table ? 'desk' : y < 0.24 ? 'ceiling' : 'wall';
  }
  height(y) {
    return y >= this.table
      ? 0.54 + (y - this.table) * 1.8
      : y < 0.24
        ? 0.38 - y * 0.65
        : 0.2 + (y - 0.24) * 0.32;
  }
  get tilt() {
    return this.aim.y >= this.table ? 0.63 : this.aim.y < 0.24 ? 0.79 : 0.96;
  }
  get personality() {
    return this.director.temperament;
  }
  get asleep() {
    return this.state === 'fake' || (this.state === 'bait' && this.director.action === 'actor');
  }
  get pointing() {
    return this.state === 'skit' && this.director.action === 'point';
  }
  get pose() {
    if (this.state === 'theatre') return this.theatre.pose;
    if (this.state === 'skit' || this.state === 'bait') return this.director.pose;
    if (this.normal && this.open) {
      if (this.state === 'taunt') return 'laugh';
      if (['feint', 'launch', 'ear', 'circle'].includes(this.state)) return 'dizzy';
    }
    if (this.state === 'fake' && this.open) return 'wake';
    if (this.state === 'cruise' && this.progress > 0.8 && this.act === 'fake') return 'stop';
    if (this.state === 'taunt' && this.missRun >= 3 && this.progress > 0.62) return 'groom';
    return this.state;
  }
  get progress() {
    return clamp(this.t / this.duration);
  }
  get touchOffset() {
    return Math.min(42, this.u * 0.44);
  }
  setAim(x, y, touch = false, assist = true) {
    this.pointer = { x, y };
    const offset = touch ? this.touchOffset : 0;
    const target = { x: x / this.w, y: (y - offset) / this.h };
    this.director.aim(target.x, target.y);
    if (
      touch &&
      assist &&
      Math.hypot(this.x * this.w - x, this.y * this.h - y + offset / 2) <
        this.radius + this.u * (this.normal ? 0.055 : 0.42)
    ) {
      target.x = this.x;
      target.y = this.y;
    }
    this.aim.x = clamp(target.x, 0.018, 0.982);
    this.aim.y = clamp(target.y, 0.08, 0.967);
  }
  say(text, duration = 0.85) {
    this.bubble = text;
    this.bubbleUntil = this.elapsed + duration;
  }
  message(text, duration = 1.25) {
    this.feedback = text;
    this.feedbackUntil = this.elapsed + duration;
  }
  sound(name) {
    this.emit('sound', name);
  }
  begin(state, duration) {
    this.state = state;
    this.duration = duration;
    this.open = false;
    this.t = 0;
    this.sx = this.x;
    this.sy = this.y;
    this.sz = this.z;
    this.startScale = this.scale;
    this.angle = 0;
    this.bubble = '';
  }
  // Shuffle complete sets so even a run of bad luck can't omit an action.
  choose() {
    if (this.mercy) return 'fake';
    if (!this.plan.length) {
      const deck = acts.filter((v) => v !== 'bite' || this.kind === 'mosquito');
      if (this.kind === 'mosquito') deck.push('bite');
      deck.push(signature[this.level - 1], ...this.personality.favorites);
      while (deck.length) this.plan.push(deck.splice(Math.floor(Math.random() * deck.length), 1)[0]);
      if (this.plan[0] === this.act) this.plan.reverse();
    }
    return this.plan.shift();
  }
  startCruise(first = false) {
    this.director.pressure = 0;
    this.director.still = 0;
    const early = [
      'groom',
      'stop',
      'fake',
      this.kind === 'mosquito' ? 'bite' : 'circle',
      'feint',
      'ear',
      'circle',
    ];
    this.act = this.mercy
      ? 'fake'
      : this.cycle < early.length
        ? early[this.cycle]
        : this.intro || this.choose();
    this.intro = null;
    this.cycle++;
    const speed = 1 - (this.level - 1) * 0.026;
    this.begin(
      'cruise',
      first ? (this.normal ? 2.35 : 1.95) : (this.normal ? rand(1.08, 1.54) : rand(0.82, 1.23)) * speed,
    );
    this.tx = first ? 0.54 : rand(0.18, 0.82);
    this.ty = rand(0.31, 0.65);
    if (!first && Math.abs(this.tx - this.x) < 0.21)
      this.tx = this.x > 0.5 ? rand(0.17, 0.35) : rand(0.65, 0.83);
    switch (this.act) {
      case 'groom':
        this.ty = first ? 0.55 : this.table + 0.042;
        break;
      case 'fake':
        this.ty = this.level > 2 && Math.random() < 0.28 ? 0.2 : rand(0.34, 0.59);
        break;
      case 'bite':
        this.tx = rand(0.32, 0.58);
        this.ty = 0.648;
        break;
      case 'ear':
        this.tx = this.x > 0.5 ? 0.23 : 0.77;
        this.ty = 0.45;
        break;
      case 'circle':
        this.tx = clamp(this.aim.x, 0.29, 0.71);
        this.ty = clamp(this.aim.y, 0.35, 0.61);
        break;
    }
    if (this.personality.id === 'shy' && !['bite', 'ear', 'circle', 'fake'].includes(this.act)) {
      this.tx = this.x < 0.5 ? 0.86 : 0.14;
      if (this.act !== 'groom') this.ty = Math.random() < 0.5 ? 0.31 : 0.67;
    }
    this.bend = (this.ty > 0.55 ? -1 : 1) * rand(0.085, 0.19);
    this.facing = this.tx > this.x ? 1 : -1;
    if (this.act === 'bite') {
      this.armX = this.tx;
      this.armY = this.ty;
    }
    if (first) this.say(this.kind === 'mosquito' ? '嗡～ 来拍我呀！' : '嘿嘿，抓不到！', 1.38);
    if (this.act === 'fake' && this.mercy) this.message('它急了！假死变短了', 1.4);
  }
  perform() {
    const factor = 1 - (this.level - 1) * 0.035;
    const times = {
      groom: [0.24, 0.5],
      stop: [0.29, 0.48],
      feint: [0.66, 0.47],
      fake: [rand(0.98, 1.44), 0.48],
      circle: [1.05, 0.49],
      ear: [0.61, 0.4],
      bite: [0.16, 0.78],
      launch: [0.36, 0.39],
    };
    const act = this.act;
    let [wind, win] = times[act];
    if (act === 'fake' && this.mercy) {
      wind *= 0.7;
      this.mercy = false;
      this.missRun = 0;
      this.fakeRun = 0;
    }
    if (this.cycle === 1) win = 0.8;
    this.wind = wind;
    this.window = this.normal
      ? act === 'bite'
        ? 0.5 - (this.level - 1) * 0.012
        : Math.max(0.205, Math.min(0.38, win * 0.63) * factor)
      : win * factor;
    this.begin(act, this.wind + this.window);
    this.dir = this.x > 0.5 ? -1 : 1;
    if (act === 'feint' || act === 'stop' || act === 'launch') this.facing = this.dir;
    if (act === 'bite') this.facing = -1;
    if (act === 'circle') this.say('眼花了没？', 0.73);
    if (act === 'ear') this.say('嗡——', 0.48);
    if (act === 'groom') this.sound('rub');
    if (act === 'bite') this.sound('ding');
    if (act === 'launch') this.facing = this.dir;
  }
  move() {
    if (this.state === 'theatre') {
      this.theatre.move();
      return;
    }
    if (this.state === 'skit' || this.state === 'bait') {
      this.director.move();
      return;
    }
    const p = this.progress,
      q = clamp(this.t / this.wind),
      s = smooth(q);
    let x = this.sx,
      y = this.sy,
      z = this.sz,
      angle = 0,
      scale = mix(this.startScale, 1, smooth(p * 3));
    switch (this.state) {
      case 'cruise': {
        const r = smooth(p * (this.act === 'fake' ? 1.24 : 1));
        x = mix(this.sx, this.tx, r) + Math.sin(r * tau) * 0.035;
        y =
          mix(this.sy, this.ty, r) +
          Math.sin(r * Math.PI) * this.bend +
          Math.sin(r * tau * 1.7) * 0.036 * (1 - r);
        z = mix(this.sz, this.height(this.ty), r) + Math.sin(r * Math.PI) * 0.32;
        angle = Math.sin(r * tau) * 0.25;
        if (this.act === 'fake' && p > 0.8) scale = 1 - 0.22 * Math.sin((p - 0.8) * Math.PI * 5);
        if (this.act === 'ear') z += 0.24 * r;
        break;
      }
      case 'stop':
        x += this.dir * s * 0.079;
        angle = Math.sin(q * Math.PI) * -0.48 * this.dir;
        scale = 1 - 0.18 * Math.sin(q * Math.PI);
        break;
      case 'feint':
        x += this.dir * (s * 0.105 - Math.sin(q * Math.PI) * 0.132);
        y -= 0.065 * Math.sin(q * tau);
        angle = 0.41 * Math.sin(q * tau);
        this.facing = q < 0.37 ? -this.dir : this.dir;
        break;
      case 'groom':
        y -= Math.sin(q * Math.PI) * 0.024;
        angle = 0.09 * Math.sin(p * tau * 3);
        break;
      case 'fake':
        scale = 0.84 + 0.035 * Math.cos(this.t * 7);
        if (this.open) scale = 0.92 + 0.1 * Math.sin(this.t * 24);
        break;
      case 'circle':
        x += Math.sin(q * tau) * 0.16;
        y += Math.sin(q * 2 * tau) * 0.111;
        angle = 0.3 * Math.sin(q * tau);
        this.facing = Math.cos(q * tau) > 0 ? 1 : -1;
        break;
      case 'ear':
        z = mix(this.sz, 0.9, Math.sin(q * Math.PI)) - 0.24 * s;
        x -= this.dir * 0.11 * Math.sin(q * Math.PI);
        y += Math.sin(q * tau * 2) * 0.045;
        angle = 0.25 * Math.sin(q * tau * 2);
        scale = 1 + 1.4 * Math.sin(q * Math.PI);
        break;
      case 'launch':
        x += this.dir * s * 0.292;
        y += s * (this.sy < 0.45 ? 0.17 : -0.14);
        angle = 0.6 * Math.sin(q * Math.PI);
        break;
      case 'bite':
        y += 0.016 * s;
        z = 0.46;
        angle = -0.04;
        break;
      case 'taunt':
      case 'graze': {
        // Finish the loop before the laugh. A racket aimed at the laughing
        // bug should still land there after the swing's windup.
        const counterable = this.state === 'taunt' && this.normal;
        const flight = counterable ? clamp(this.t / this.wind) : p;
        const r = smooth(flight * 2.55);
        x = mix(this.sx, this.tx, r);
        y = mix(this.sy, this.ty, r) - Math.sin(flight * Math.PI) * 0.09;
        z = mix(this.sz, 0.57, r);
        angle = (this.roll ? tau * r : 0) + Math.sin(p * tau * 2) * 0.27;
        if (this.loop) {
          const a = smooth((flight - 0.19) / 0.73) * tau;
          x += Math.sin(a) * 0.103;
          y -= (1 - Math.cos(a)) * 0.071;
          angle += 0.47 * Math.sin(a);
        }
        scale = mix(this.startScale, 1.28, r);
        if (counterable && this.t >= this.wind) {
          this.open = true;
          z = this.height(y);
          angle = Math.sin(p * tau * 2) * 0.12;
        }
        break;
      }
      case 'face': {
        const r = smooth(p * 3.2);
        x = mix(this.sx, 0.49, r) + 0.06 * Math.sin(p * 12);
        y = mix(this.sy, 0.5, r) + 0.04 * Math.sin(p * 16);
        scale = mix(this.startScale, Math.min((this.w / this.u) * 0.6, 3.75), r);
        angle = Math.sin(p * 13) * 0.27;
        z = mix(this.sz, 1, r);
        break;
      }
      case 'hit':
        scale = this.startScale * (1 - smooth((p - 0.65) / 0.35));
        break;
    }
    this.x = clamp(x, 0.085, 0.915);
    this.y = clamp(y, 0.165, 0.878);
    this.z = clamp(z);
    this.scale = scale;
    this.angle = angle;
    if (acts.includes(this.state) || this.state === 'launch') {
      if (!this.open && this.t >= this.wind) {
        this.open = true;
        if (this.state === 'fake') this.sound('reveal');
      }
      if (this.open) this.z = this.height(this.y);
    }
  }
  bitten() {
    this.stats.bites++;
    this.time = Math.max(0, this.time - 3);
    this.combo = 0;
    this.message('被叮了！−3 秒');
    this.sound('bite');
    this.emit('bite');
  }
  finishState() {
    if (this.state === 'cruise') {
      this.perform();
      return;
    }
    if (this.state === 'hit') {
      const next = Math.min(10, 1 + Math.floor(this.stats.hits / 3));
      if (next !== this.level) {
        this.level = next;
        this.intro = signature[next - 1];
        this.plan = [];
        this.emit('level');
        this.sound('level');
      }
      this.x = this.x > 0.5 ? 0.08 : 0.92;
      this.y = rand(0.29, 0.55);
      this.scale = 0.38;
    }
    if (this.asleep) {
      this.act = 'launch';
      this.perform();
      return;
    }
    if (this.state === 'bite') this.bitten();
    // A fake and its launch count as one escape. A taunt already cost a point.
    if (
      this.normal &&
      this.open &&
      (acts.includes(this.state) || this.state === 'launch' || this.state === 'bait')
    ) {
      this.stats.rival++;
      this.stats.escapes++;
    }
    this.startCruise();
  }
  swing(touch = false) {
    if (this.theatre.waiting) {
      if (this.pointer) this.theatre.interact(this.pointer.x, this.pointer.y);
      return false;
    }
    if (this.shot || this.time <= 0) return false;
    const delay = this.gear.delay * (touch ? 0.8 : 1);
    this.shot = {
      ...this.aim,
      z: this.height(this.aim.y),
      delay,
      age: 0,
      tilt: this.tilt,
      beganOpen: this.open,
      fake: this.asleep && !this.open,
      cooldown: this.gear.cool + (this.normal ? 0.085 : 0),
      landed: false,
    };
    this.director.onSwing();
    this.stats.shots++;
    this.sound('swing');
    return true;
  }
  taunt(fooled, graze) {
    this.stats.taunts++;
    this.missRun++;
    if (fooled) {
      this.stats.fooled++;
      this.fakeRun++;
    }
    if (this.missRun === 3 || this.fakeRun === 3) this.mercy = true;
    this.nextFace--;
    const face = this.nextFace <= 0;
    if (face) this.nextFace = Math.floor(rand(24, 32));
    if (this.director.onMiss(fooled, graze, face)) return;
    this.begin(
      face ? 'face' : graze ? 'graze' : 'taunt',
      face ? 1.62 : graze ? 0.61 : this.normal ? 1.36 : 1.03,
    );
    if (this.state === 'taunt' && this.normal) {
      this.wind = (fooled ? 1.21 : 0.99) + rand(0, 0.23);
      this.window = 0.345 - (this.level - 1) * 0.01;
      this.duration = this.wind + this.window;
    }
    this.facing = this.x > 0.5 ? -1 : 1;
    this.roll = fooled || Math.random() > 0.62;
    this.loop = !this.roll && !graze && Math.random() < 0.5;
    this.tx = clamp(this.x + this.facing * rand(0.12, 0.25), 0.12, 0.88);
    this.ty = clamp(this.y + rand(-0.1, 0.16), 0.3, 0.64);
    this.say(
      face
        ? '拍够了吗？'
        : fooled
          ? '骗你的！'
          : graze
            ? '差一点～'
            : pick(['就这？', '拍空气呢？', '没打着！', '再来呀～', '我闪！', '慢半拍！']),
      this.duration,
    );
  }
  contact() {
    const a = this.shot;
    a.landed = true;
    const rushed =
      this.normal &&
      !a.beganOpen &&
      (this.state === 'taunt' || (this.state === 'skit' && this.director.counter));
    const d = Math.hypot((this.x - a.x) * this.w, ((this.y - a.y) * this.h) / a.tilt);
    const reach = this.radius + this.u * (this.normal ? 0.035 : 0.16);
    const near = d <= reach;
    const sameSurface =
      this.plane(a.y) === this.plane(this.y) || Math.abs(a.y - this.y) * this.h < this.radius * 0.38;
    const sameLayer = sameSurface && Math.abs(this.z - a.z) < 0.2;
    const blocked = a.fake && near && sameLayer;
    // In normal play the tell must have happened at the moment of input.
    const eligible = this.open && (!this.normal || a.beganOpen) && sameLayer && !blocked;
    if (eligible && near) {
      const bite = this.state === 'bite',
        read = this.asleep;
      const created = this.state === 'bait' && this.director.initiated;
      const counter =
        this.normal &&
        (this.state === 'taunt' ||
          this.state === 'theatre' ||
          (this.state === 'skit' && this.director.counter));
      this.director.onHit();
      const s = this.stats;
      this.combo = this.remainingCombo && this.combo ? this.combo + 1 : 1;
      this.lastHit = this.elapsed;
      this.missRun = 0;
      this.nextFace = Math.floor(rand(24, 32));
      this.fakeRun = 0;
      const multiple = [0, 1, 1.2, 1.5, 2][Math.min(this.combo, 4)];
      const points =
        Math.round(100 * multiple) + (bite ? 75 : read ? 50 : 0) + (created ? 80 : counter ? 40 : 0);
      if (created) s.created++;
      if (counter) {
        s.counters++;
        s.rival = Math.max(0, s.rival - 1);
      }
      s.score += points;
      s.best = Math.max(s.best, this.combo);
      s.hits++;
      if (bite) s.interrupts++;
      if (read) s.reads++;
      this.message(
        (bite
          ? '打断叮咬！'
          : read
            ? '看穿演技！'
            : created
              ? '诱招成功！'
              : counter
                ? '反击夺回 1 分！'
                : '啪！') +
          ' +' +
          points,
        0.9,
      );
      this.begin('hit', 0.42);
      a.outcome = 'hit';
      a.cooldown = 0.32;
      this.sound(this.type === 1 ? 'electric' : 'slap');
    } else {
      this.combo = 0;
      const graze = eligible && d < reach + this.u * 0.23;
      if (blocked) {
        a.cooldown += 0.2;
        this.message('中了假死计！', 0.82);
      }
      if (graze) {
        this.stats.grazes++;
        a.cooldown = 0.3;
      }
      a.outcome = blocked ? 'fooled' : graze ? 'graze' : 'miss';
      this.sound(a.outcome);
      if (this.state === 'bite' && !graze) this.bitten();
      if (this.state !== 'face') this.taunt(blocked, graze);
      else this.stats.taunts++;
      if (this.normal && !(this.state === 'bait' && this.director.action === 'curious')) {
        this.stats.rival++;
        if (rushed) {
          this.time = Math.max(0, this.time - 2);
          this.message('追着乱拍！−2 秒', 0.76);
        } else if (!graze && !blocked && near && !a.beganOpen && !this.theatre.waiting)
          this.message('抢拍了！', 0.58);
      }
    }
    this.emit('impact', a);
  }
  tick(dt) {
    this.elapsed += dt;
    if (!this.theatre.waiting) this.time = Math.max(0, this.time - dt);
    const a = this.shot;
    if (a) a.age += dt;
    if (this.combo && !this.remainingCombo) this.combo = 0;
    if (this.elapsed >= this.bubbleUntil) this.bubble = '';
    if (this.elapsed >= this.feedbackUntil) this.feedback = '';
    this.t += dt;
    // Preserve an already signalled opening through the swing's short windup.
    const holding = a && !a.landed && a.beganOpen;
    if (holding) this.t = Math.min(this.t, this.duration);
    this.move();
    if (a && !a.landed && a.age >= a.delay) this.contact();
    if (a && a.landed && a.age - a.delay >= a.cooldown) this.shot = null;
    if (this.t >= this.duration && !holding) this.finishState();
    this.director.observe(dt);
    const arm =
      this.state === 'bite' || (this.state === 'cruise' && this.act === 'bite' && this.progress > 0.48);
    this.arm = clamp(this.arm + (arm ? dt * 3.9 : -dt * 3.35));
  }
  get guidance() {
    if (this.state === 'theatre' && !this.open) return '';
    if (this.normal) {
      if (this.state === 'hit' || this.state === 'skit' || this.state === 'face' || this.state === 'theatre')
        return '';
      if (this.state === 'bait' && this.director.doubleTake && !this.open) return '它记住这招了，小心虚晃！';
      if (this.state === 'taunt') return '它笑弯了腰，翅膀就扇不动了';
      if (this.state === 'bite' || (this.state === 'cruise' && this.act === 'bite' && this.progress > 0.48))
        return '当心！它要下嘴了';
      if (this.asleep) return this.state === 'bait' ? '移开拍影，等它睁眼偷看' : '装死时别动，盯着它的眼睛';
      return this.state === 'bait' ? this.personality.tell : this.personality.tactic;
    }
    if (this.state === 'skit' && !this.open) return '';
    if (this.open) return { fake: '睁眼了，拍！', bite: '快拍！打断叮咬' }[this.state] || '现在拍！';
    if (this.state === 'fake') return '它在装死，等它睁眼';
    if (this.state === 'ear') return '先别拍，等它停住';
    if (this.state === 'feint') return '虚晃一招，别上当';
    if (this.state === 'circle') return '等它绕回交叉点';
    if (this.state === 'launch') return '看准它落在哪儿';
    if (this.state === 'hit') return '';
    if (this.state === 'taunt' && this.stats.hits < 3) return '别追着拍，等黄色光圈出现';
    if (this.state === 'cruise' && this.act === 'bite' && this.progress > 0.48) return '当心！它要下嘴了';
    return this.stats.hits < 2 ? '等它停下，出现黄色光圈再拍' : '';
  }
}

if (typeof module !== 'undefined') module.exports = { Battle, rackets };
