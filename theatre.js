'use strict';
// Props and actors share the simulation clock, including pause and fast forward.
const ComicTheatre = (() => {
  const scripts = {
    portrait: {
      title: '拍照教学',
      lines: ['卡！你管这叫拍？', '瞧好，拍是这样的！', '这张……不许发！'],
      prompt: '点相机，闪它一下',
      sound: 'shutter',
    },
    award: {
      title: '空拍颁奖礼',
      lines: ['本届空拍王得主是……', '屏幕前的你！', '哎哟，奖杯太重了！'],
      prompt: '点奖杯，让它脱手',
      sound: 'clang',
    },
    hammer: {
      title: '大师示范课',
      lines: ['我闭着眼都比你准！', '瞄准，一锤下去！', '谁装的弹簧？！'],
      prompt: '点拳套，抢先弹它',
      sound: 'boing',
    },
  };
  const sat = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const strike = 2.56,
    recover = 3.36;
  class Show {
    constructor(game) {
      this.g = game;
      this.deck = [];
      this.last = '';
    }
    next() {
      if (!this.deck.length) {
        this.deck = Object.keys(scripts);
        for (let i = this.deck.length - 1; i > 0; i--) {
          const k = Math.floor(Math.random() * (i + 1));
          [this.deck[i], this.deck[k]] = [this.deck[k], this.deck[i]];
        }
        if (this.deck[0] === this.last) this.deck.reverse();
      }
      return this.deck.shift();
    }
    start(name = this.next()) {
      const g = this.g;
      this.name = this.last = name;
      this.script = scripts[name];
      this.misses = g.director.misses;
      this.tricked = false;
      this.previous = -1;
      this.events = [
        [0.7, 'slate'],
        [1.15, name === 'award' ? 'cheer' : 'point'],
        [strike, this.script.sound],
        [strike + 0.29, 'whistle'],
        [recover, 'dizzy'],
      ];
      if (name === 'portrait') this.events.push([strike + 0.14, 'print']);
      if (name === 'hammer') this.events.push([strike - 0.08, 'bonk']);
      g.wind = recover;
      g.window = g.normal ? 0.43 : 0.94;
      g.begin('theatre', g.wind + g.window);
      g.stats.shows++;
      g.stats.skits++;
      g.director.showAt = g.elapsed + 16;
      g.director.idleAt = g.elapsed + 13;
      g.feedback = '';
      this.move();
    }
    get unit() {
      return Math.min(this.g.w / 5.35, this.g.h / 4.55, 246);
    }
    get waiting() {
      return this.g.state === 'theatre' && !this.g.open;
    }
    get interactive() {
      return this.waiting && this.g.t >= 1.23 && this.g.t < strike - 0.1;
    }
    get mount() {
      if (this.name === 'hammer') return { x: 0.79, y: 0.78 };
      if (this.name === 'award') return { x: 0.77, y: 0.02 };
      return { x: 0.76, y: 0.28 };
    }
    interact(x, y) {
      if (!this.interactive) return false;
      const g = this.g,
        u = this.unit,
        p = this.mount;
      if (Math.hypot(x - g.w * 0.5 - u * p.x, y - g.h * 0.5 - u * p.y) > u * 0.96) return false;
      this.tricked = true;
      g.window += g.normal ? 0.19 : 0.12;
      g.duration = g.wind + g.window;
      g.stats.pranks++;
      g.t = strike - 0.09;
      this.previous = g.t;
      return true;
    }
    skip() {
      if (!this.waiting) return;
      const g = this.g;
      const busy = g.shot ? Math.max(0, g.shot.delay + g.shot.cooldown - g.shot.age) : 0;
      g.t = Math.max(g.t, recover - Math.max(0.29, busy + 0.08));
      this.previous = g.t;
      this.move();
    }
    move() {
      const g = this.g,
        t = g.t,
        u = this.unit;
      for (const [at, sound] of this.events) if (this.previous < at && at <= t) g.sound(sound);
      this.previous = t;
      const enter = ease(t / 0.4),
        walk = ease((t - 0.88) / 0.39),
        s = sat((t - strike) / 0.76);
      const origin = this.name === 'hammer' ? -0.58 : -0.82;
      let dx = lerp(-0.55, origin, walk);
      let dy = lerp(-0.18, 0.06, walk) - 0.11 * Math.sin(7 * t) * (1 - sat((t - 2) / 0.5));
      let rotation = 0.08 * Math.sin(t * 6),
        size = 1.79;
      g.facing = 1;
      this.pose =
        t < 0.34
          ? 'cruise'
          : t < 1.04
            ? 'bow'
            : this.name === 'award'
              ? 'point'
              : this.name === 'hammer'
                ? 'rage'
                : 'laugh';
      if (t >= strike) {
        const bounce = Math.sin(Math.PI * s),
          direction = this.name === 'portrait' ? 1 : -1;
        const end = this.name === 'hammer' ? -0.48 : this.name === 'award' ? -0.84 : 0.64;
        dx = lerp(origin, end, ease(s)) - 0.4 * bounce;
        dy = 0.06 - bounce * (this.name === 'hammer' ? 1.13 : 0.65) + 0.22 * ease(s);
        rotation = direction * Math.PI * 2 * ease(s);
        size = lerp(1.79, 1.34, ease(s));
        this.pose = s < 0.58 ? 'scared' : 'dizzy';
      }
      g.x = lerp(g.sx, 0.5 + (dx * u) / g.w, enter);
      g.y = lerp(g.sy, 0.5 + (dy * u) / g.h, enter);
      g.z = g.height(g.y);
      g.scale = lerp(g.startScale, (u * size) / (g.u * (0.84 + g.z * 0.36)), enter);
      g.angle = rotation;
      g.open = t >= recover;
    }
    draw(c, front, reduced, subtitles) {
      const g = this.g,
        t = g.t,
        w = g.w,
        h = g.h,
        u = this.unit;
      const s = sat((t - strike) / 0.76),
        fade = ease(t / 0.22) * (1 - ease((t - 3.06) / 0.3));
      if (!fade) return;
      c.save();
      c.globalAlpha = fade;
      if (!front) {
        const glow = c.createRadialGradient(w * 0.5, h * 0.49, 0.16 * u, w * 0.5, h * 0.49, 3.95 * u);
        glow.addColorStop(0, '#ffeeb18a');
        glow.addColorStop(0.53, '#66341a7d');
        glow.addColorStop(1, '#281425da');
        c.fillStyle = glow;
        c.fillRect(0, 0, w, h);
      }
      c.translate(w * 0.5, h * 0.5);
      c.scale(u, u);
      if (!front) {
        for (const side of [-1, 1]) {
          const x = side * (1.55 + (reduced ? 0 : 0.27 * Math.sin(2.16 * t)));
          c.beginPath();
          c.moveTo(x, (-h / u) * 0.5);
          c.lineTo(-1.84, 1.42);
          c.lineTo(1.84, 1.42);
          c.closePath();
          c.fillStyle = '#fff0ae30';
          c.fill();
        }
        oval(c, 0, 1.31, 2.24, 0.26, '#fff5b977');
        if (this.name === 'award') {
          for (let i = 0; i < 48; i++) {
            const life = (i * 0.037 + (reduced ? 0 : t * (0.26 + (i % 4) * 0.03))) % 1;
            c.save();
            c.translate(Math.sin(i * 81) * 2.45 + 0.12 * Math.sin(5 * life), -2.36 + life * 4.34);
            c.rotate(life * 10 + i);
            c.fillStyle = ['#ffd647', '#fa5a36', '#6af6e4', '#fffce9'][i % 4];
            c.fillRect(-0.024, -0.072, 0.052, 0.14);
            c.restore();
          }
        }
      }
      const draw = (kind, x, y, width, angle, phase) => {
        if (width < 0.01) return;
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.scale(width / 200, width / 200);
        drawTheatreProp(c, kind, phase, this.misses);
        c.restore();
      };
      const arrive = ease((t - 0.9) / 0.32),
        flee = ease((t - strike) / 0.72),
        p = this.mount;
      if (front) {
        const clap = ease((t - 0.12) / 0.22) * (1 - ease((t - 0.88) / 0.24));
        draw('clapper', 0.38, 0.39, 1.71 * clap, -0.09, t - 0.2);
      }
      if (this.name === 'hammer') {
        if (!front) {
          const punch = ease(s * 5) * (1 - ease((s - 0.3) / 0.47));
          draw('spring', p.x - 0.9 * punch, p.y + 0.08 - 0.84 * punch, 1.38 * arrive, -0.92 * punch, punch);
        } else {
          const arc = ease((t - strike + 0.27) / 0.21);
          c.save();
          c.translate(-0.06, 0.35);
          c.rotate(0.27 + arc * 1.49 - 4.7 * flee);
          draw('hammer', 0, -0.64 - flee, 0.98 * arrive, 0, t);
          c.restore();
        }
      } else if (this.name === 'award' && front) {
        draw(
          'trophy',
          p.x - 1.5 * ease(s * 2.5),
          p.y -
            0.31 * ease((t - 1.21) / 0.65) -
            0.74 * Math.sin(Math.PI * Math.min(1, s * 2.4)) +
            1.36 * ease((s - 0.38) / 0.62),
          (1.35 + 0.33 * ease((t - 1.2) / 1.1)) * arrive,
          0.095 * Math.sin(t * 7) + 1.7 * flee,
          t,
        );
      } else if (this.name === 'portrait' && front) {
        draw(
          'camera',
          p.x,
          p.y + flee * 1.3,
          1.6 * arrive,
          -0.075 + 0.34 * flee,
          Math.max(0, t - strike + 0.55),
        );
        if (s > 0 && !reduced) {
          c.fillStyle = 'rgba(255,248,206,' + 0.49 * (1 - ease(s * 6)) + ')';
          c.fillRect(-w / u, -h / u, (2 * w) / u, (2 * h) / u);
        }
        if (s > 0.12) {
          const pop = ease((s - 0.12) / 0.44);
          c.save();
          c.translate(0.72 - 1.48 * pop, 0.22 - 0.38 * Math.sin(Math.PI * pop));
          c.rotate(0.2 - 0.54 * pop);
          c.scale(pop, pop);
          box(c, -0.72, -0.83, 1.44, 1.7, 0.035, '#fffbec', '#321812', 0.038);
          box(c, -0.62, -0.73, 1.24, 1.15, 0.02, '#90d6f5');
          c.save();
          c.beginPath();
          c.rect(-0.62, -0.73, 1.24, 1.15);
          c.clip();
          c.scale(0.01, 0.01);
          drawSwatter(c, {
            x: 8,
            y: -21,
            width: 72,
            type: g.type,
            angle: -0.34,
            tilt: 0.96,
            grip: false,
            shadow: false,
          });
          c.restore();
          c.textAlign = 'center';
          c.font = '900 .202px Hero,sans-serif';
          c.fillStyle = '#321812';
          c.fillText('空气特写', 0, 0.69);
          c.restore();
        }
      }
      if (front && s > 0.12 && s < 0.83) {
        c.save();
        c.translate(((g.x - 0.5) * w) / u, ((g.y - 0.5) * h) / u);
        for (let i = 0; i < 10; i++) {
          c.rotate(Math.PI / 5);
          c.beginPath();
          c.moveTo(1.02, 0);
          c.lineTo(1.32 + s * 0.16, 0.065);
          c.lineTo(1.27, -0.07);
          c.closePath();
          paint(c, i % 2 ? '#fff9ca' : '#ffcd25', '#532415', 0.028);
        }
        c.restore();
      }
      c.restore();
      if (!front) return;
      c.save();
      c.globalAlpha = fade;
      const unit = Math.min(h / 700, w / 440, 1.65),
        margin = 18 * unit;
      const fs = Math.max(14, Math.min(23, unit * 18)),
        bar = Math.max(56, unit * 69);
      c.fillStyle = '#251513';
      c.fillRect(0, 0, w, bar);
      c.fillStyle = '#ffd449';
      c.font = '900 ' + fs + 'px Hero,sans-serif';
      c.textBaseline = 'middle';
      c.fillText('连空 ' + this.misses + ' 拍', margin, bar * 0.5);
      c.fillStyle = '#fff9df';
      c.fillText('·  ' + this.script.title, margin + fs * 5.15, bar * 0.5);
      c.textAlign = 'center';
      const size = Math.max(18, Math.min(39, Math.min(w * 0.054, h * 0.055)));
      const y = h - Math.max(51, 0.14 * h);
      c.lineJoin = 'round';
      if (subtitles) {
        const line = this.script.lines[t < 1.08 ? 0 : t < strike ? 1 : 2];
        c.font = '900 ' + size + 'px Hero,sans-serif';
        c.strokeStyle = '#32170f';
        c.lineWidth = 0.31 * size;
        c.strokeText(line, w / 2, y);
        c.fillStyle = '#fff8e4';
        c.fillText(line, w / 2, y);
      }
      if (this.interactive || this.tricked) {
        const hint = this.tricked ? '反将一军！等它落下' : this.script.prompt;
        const sub = Math.max(13, size * 0.6);
        c.font = '900 ' + sub + 'px Hero,sans-serif';
        const len = c.measureText(hint).width + sub * 2,
          base = y + size * 1.49;
        box(c, w * 0.5 - len / 2, base - sub * 0.92, len, sub * 1.94, sub, '#ffda43', '#32170f', 2.4);
        c.fillStyle = '#32170f';
        c.fillText(hint, w / 2, base);
      }
      c.restore();
    }
  }
  return Show;
})();
if (typeof module !== 'undefined') module.exports = ComicTheatre;
