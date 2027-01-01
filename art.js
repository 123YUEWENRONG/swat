'use strict';
const cocoa = '#351b10';
function paint(c, fill, stroke, width = 2) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function oval(c, x, y, w, h, fill, stroke, width) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  paint(c, fill, stroke, width);
}
function box(c, x, y, w, h, r, fill, stroke, width) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(c, fill, stroke, width);
}
function sparkle(c, x, y, r, color, border) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      s = i % 2 ? r * 0.31 : r;
    c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 1.27);
  }
  c.closePath();
  paint(c, color, border, Math.max(1, r * 0.13));
}
class Stage {
  constructor(canvas, room) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.room = room;
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dust = Array.from({ length: 57 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: rand(0.6, 2.5),
      rate: rand(0.35, 1.4),
    }));
    this.resize();
    this.clear();
  }
  resize() {
    const c = this.canvas,
      dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = innerWidth;
    this.h = innerHeight;
    c.width = this.w * dpr;
    c.height = this.h * dpr;
    c.style.width = this.w + 'px';
    c.style.height = this.h + 'px';
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.c.lineJoin = this.c.lineCap = 'round';
  }
  clear() {
    this.burst = null;
    this.hurt = 0;
    this.aiming = false;
    this.kick = 0;
    this.trail = [];
    this.room.style.transform = '';
    this.canvas.style.transform = '';
    this.prevState = null;
    this.objects = [
      { x: 0.425, y: 0.877, v: 0, a: 0.08 },
      { x: 0.56, y: 0.87, v: 0, a: -0.45 },
    ];
    this.c.clearRect(0, 0, this.w, this.h);
  }
  air(t) {
    const c = this.c;
    c.clearRect(0, 0, this.w, this.h);
    if (this.still) return;
    for (const p of this.dust) {
      const life = (1 + Math.sin(t * p.rate + 33 * p.x)) * 0.31;
      const x = p.x * this.w + Math.cos(t * p.rate * 0.51) * 16;
      const y = p.y * this.h + Math.sin(p.x * 7 + t * p.rate * 0.41) * 25;
      if (life < 0.08) continue;
      oval(c, x, y, p.size, p.size, 'rgba(255,255,224,' + life + ')');
    }
  }
  home(t) {
    this.air(t);
  }
  impact(g, shot) {
    const hit = shot.outcome === 'hit',
      table = shot.y >= g.table;
    this.kick = hit ? 1 : 0.7;
    this.burst = { x: shot.x, y: shot.y, t: 0, hit, electric: hit && g.type === 1, bits: [] };
    for (let i = 0; i < (hit ? 22 : 11); i++) {
      const a = (i * tau) / (hit ? 22 : 11) + rand(-0.22, 0.22),
        v = rand(1.2, 3.3);
      this.burst.bits.push({ dx: Math.cos(a) * v, dy: Math.sin(a) * v - 0.48, s: rand(0.5, 1.4), a });
    }
    if (table) {
      for (const o of this.objects) {
        const d = Math.abs(o.x - shot.x);
        o.v = (shot.x > o.x ? -1 : 1) * rand(0.05, 0.28) * Math.max(0.25, 1 - d * 2);
      }
      if (Math.abs(shot.x - this.cupX) < 0.4) g.sound('cup');
    }
  }
  tabletop(g, dt) {
    const c = this.c,
      w = this.w,
      h = this.h,
      u = g.u;
    this.cupX = 0.3;
    const mx = this.cupX * w,
      my = (g.table + 0.105) * h;
    const jiggle = this.burst?.t ?? 1;
    const power = this.burst && this.burst.y >= g.table ? 1 : 0.24;
    c.save();
    c.translate(mx, my);
    c.scale(u / 106, u / 106);
    oval(c, 7, 3, 59, 11, '#85430c48');
    c.rotate(Math.sin(jiggle * 48) * 0.22 * Math.exp(-jiggle * 7) * power);
    c.translate(0, -5 * Math.abs(Math.sin(jiggle * 46)) * Math.exp(-jiggle * 7) * power);
    oval(c, 43, -52, 22, 24, '#f8edd5', '#945e39', 2);
    oval(c, 43, -52, 13, 15, '#ce893d', '#c9936e', 3);
    const m = c.createLinearGradient(-40, 0, 40, 0);
    ['#a8d6cc', '#e6fff9', '#9cd3d9', '#529ab3', '#448098'].forEach((color, i) =>
      m.addColorStop(i / 4, color),
    );
    c.beginPath();
    c.moveTo(-40, -82);
    c.lineTo(-36, -11);
    c.bezierCurveTo(-36, 4, 35, 4, 36, -11);
    c.lineTo(40, -82);
    c.closePath();
    paint(c, m, '#4e6462', 1.65);
    oval(c, 0, -82, 40, 10, '#f3fffa', '#516e74', 1.55);
    oval(c, 0, -82, 36, 7, '#85543a');
    oval(c, 1, -81, 32, 5, '#aa7140');
    oval(c, -9, -79, 15, 1.8, '#d4a975');
    sparkle(c, -4, -40, 12, '#fff9d2');
    sparkle(c, 12, -55, 5, '#fff9d2');
    c.restore();
    this.objects.forEach((o, i) => {
      o.x += o.v * dt;
      o.a += o.v * dt * 18;
      o.v *= Math.exp(-dt * 2.3);
      if (o.x < 0.37 || o.x > 0.7) o.v *= -1;
      o.x = clamp(o.x, 0.37, 0.7);
      c.save();
      c.translate(w * o.x, h * o.y);
      c.scale(u / 110, u / 110);
      c.rotate(o.a * 0.18);
      if (i) {
        oval(c, 6, 4, 16, 6, '#8c50115e');
        const grad = c.createRadialGradient(-3, -15, 1, 0, -10, 14);
        grad.addColorStop(0, '#e9fff7');
        grad.addColorStop(0.3, '#3de1df');
        grad.addColorStop(0.76, '#167b90');
        grad.addColorStop(1, '#065365');
        oval(c, 0, -9, 12, 12, grad, '#305354', 1);
        oval(c, Math.cos(o.a) * 6, -11 + Math.sin(o.a) * 6, 3, 2.6, '#f8feff');
      } else {
        box(c, -58, 1, 124, 10, 4, '#94520c5c');
        box(c, -53, -6, 112, 12, 2, '#e35932', '#8f4d2c', 1);
        box(c, -52, -5, 107, 4, 1, '#ffb357');
        box(c, 39, -6, 9, 12, 1, '#f5d788', '#a77d48', 1);
        c.beginPath();
        c.moveTo(-53, -6);
        c.lineTo(-72, 0);
        c.lineTo(-53, 6);
        paint(c, '#ffe1a8', '#915230', 1);
        c.beginPath();
        c.moveTo(-66, -2);
        c.lineTo(-73, 0);
        c.lineTo(-66, 2);
        paint(c, '#32353e');
      }
      c.restore();
    });
  }
  drawBubble(g) {
    if (!g.bubble) return;
    const c = this.c,
      fs = clamp(g.u * 0.205, 16, 29);
    c.font = '900 ' + fs + 'px Hero,sans-serif';
    const w = c.measureText(g.bubble).width + fs * 2,
      h = fs * 2.22;
    const bx = g.x * this.w,
      by = g.y * this.h,
      up = !g.director.pointTarget && by - h - g.size * 0.5 > this.h * 0.14;
    const x = clamp(bx - w / 2 + g.facing * g.size * 0.3, 7, this.w - w - 7);
    const y = clamp(up ? by - g.size * 0.52 - h : by + g.size * 0.48, 8, this.h - h - 8);
    const tx = clamp(bx - x, w * 0.24, w * 0.76);
    c.save();
    c.translate(x, y);
    c.lineWidth = fs * 0.16;
    box(c, 0, fs * 0.16, w, h, h * 0.47, cocoa);
    box(c, 0, 0, w, h, h * 0.47, '#fffdf3', cocoa, fs * 0.16);
    c.save();
    c.translate(tx, up ? h : 0);
    c.scale(1, up ? 1 : -1);
    c.beginPath();
    c.moveTo(-0.39 * fs, -1);
    c.lineTo(0, fs * 0.57);
    c.lineTo(0.42 * fs, -1);
    paint(c, '#fffdf3', cocoa, fs * 0.16);
    box(c, -0.38 * fs, -0.23 * fs, fs * 0.79, fs * 0.32, 2, '#fffdf3');
    c.restore();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = cocoa;
    c.fillText(g.bubble, w / 2, h * 0.47);
    c.restore();
  }
  drawMark(g, x, y) {
    const c = this.c,
      u = g.u;
    c.save();
    c.translate(x, y);
    if (g.open && !g.normal) {
      const r = u * (0.63 + 0.045 * Math.sin(g.t * 18));
      const halo = c.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.46);
      halo.addColorStop(0, '#ffffaadc');
      halo.addColorStop(0.65, '#ffdc0099');
      halo.addColorStop(1, '#ffdf0010');
      oval(c, 0, 0, 1.45 * r, 1.45 * r, halo);
      oval(c, 0, 0, r, r, '#ffffde81', '#703610', u * 0.091);
      oval(c, 0, 0, r, r, null, '#ffe335', u * 0.061);
      c.beginPath();
      c.arc(0, 0, r - 0.09 * u, -Math.PI / 2, -Math.PI / 2 + tau * clamp(1 - (g.t - g.wind) / g.window));
      paint(c, null, 'white', u * 0.038);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + g.t * 1.1;
        sparkle(c, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, u * 0.112, '#fff063', cocoa);
      }
    } else if (g.asleep && !g.open) {
      c.fillStyle = '#fffdf0';
      c.strokeStyle = cocoa;
      c.textAlign = 'center';
      c.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (g.t * 1.35 + i * 0.33) % 1;
        c.globalAlpha = 1 - a * a;
        c.lineWidth = 3 + u * 0.012;
        c.font = u * (0.2 - a * 0.075) + 'px Digits';
        c.strokeText('Z', u * (0.24 + a * 0.17), -u * (0.25 + a * 0.4));
        c.fillText('Z', u * (0.24 + a * 0.17), -u * (0.25 + a * 0.4));
      }
      if (g.wind - g.t < 0.15) {
        c.globalAlpha = 1;
        sparkle(c, -u * 0.29, -u * 0.26, u * 0.14, '#fff', cocoa);
      }
    } else if (
      (!g.open && g.state === 'bite') ||
      (g.state === 'cruise' && g.act === 'bite' && g.progress > 0.69)
    ) {
      c.rotate(0.28);
      c.font = u * 0.46 + 'px Digits';
      c.fillStyle = '#ff5028';
      c.lineWidth = u * 0.065;
      c.strokeStyle = cocoa;
      c.strokeText('!', 0, -u * 0.47);
      c.fillText('!', 0, -u * 0.47);
    }
    c.restore();
  }
  drawGesture(g, x, y) {
    const c = this.c,
      u = g.u,
      target = g.director.pointTarget;
    if (target && g.pose === 'point' && g.t > 0.46) {
      // Use the actual control's bounds so the gesture follows safe-area insets.
      if (this.lastTarget !== target || this.anchorWidth !== this.w || this.anchorHeight !== this.h) {
        this.anchor = document.getElementById(target).getBoundingClientRect();
        this.anchorWidth = this.w;
        this.anchorHeight = this.h;
      }
      this.lastTarget = target;
      const dx = this.anchor.left + this.anchor.width * 0.5 - x,
        dy = this.anchor.bottom + u * 0.12 - y;
      const span = Math.hypot(dx, dy);
      const start = g.size * 0.52;
      if (span < start + u * 0.2) return;
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx));
      const end = mix(start, span, smooth((g.t - 0.46) / 0.19));
      c.globalAlpha = clamp((g.t - 0.46) * 10);
      for (let px = start; px < end - u * 0.13; px += u * 0.15)
        oval(c, px, 0, u * 0.039, u * 0.039, '#ffda40', cocoa, u * 0.022);
      c.translate(end, 0);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-u * 0.15, -u * 0.1);
      c.lineTo(-u * 0.12, 0);
      c.lineTo(-u * 0.15, u * 0.1);
      c.closePath();
      paint(c, '#ffce1f', cocoa, u * 0.032);
      c.restore();
    } else this.lastTarget = '';
    if (g.pose === 'dance' || g.pose === 'bow') {
      c.save();
      for (let i = 0; i < 8; i++) {
        const a = (g.t * 1.35 + i * 0.341) % 1;
        c.globalAlpha = Math.sin(Math.PI * a);
        const dx = (i % 2 ? -1 : 1) * (0.54 + 0.32 * a),
          dy = (i % 4 < 2 ? -0.28 : 0.4) - 0.26 * a;
        sparkle(c, x + u * dx, y + u * dy, u * (i % 3 ? 0.055 : 0.115), i % 3 ? '#ff7660' : '#fff369', cocoa);
      }
      c.restore();
    }
  }
  drawActor(g) {
    const c = this.c,
      u = g.u,
      x = g.x * this.w,
      y = g.y * this.h;
    const flat = g.state === 'hit' || g.asleep || g.pose === 'groom';
    c.save();
    const sx = x + (flat ? 0.04 : 0.24) * u,
      sy = y + (flat ? 0.26 : 0.41) * u;
    const shadow = flat ? u * 0.33 : u * 0.5;
    c.translate(sx, sy);
    c.scale(1, 0.32);
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, shadow);
    shade.addColorStop(0, flat ? '#41230669' : '#41230644');
    shade.addColorStop(1, '#41230600');
    oval(c, 0, 0, shadow, shadow, shade);
    c.restore();
    if (
      g.state === 'circle' ||
      (g.state === 'bait' && !g.open && ['hot', 'shy'].includes(g.director.action)) ||
      g.state === 'launch' ||
      g.state === 'feint'
    ) {
      if (this.prevState !== g.state) this.trail = [];
      this.trail.push({ x, y });
      if (this.trail.length > 24) this.trail.shift();
      c.save();
      c.setLineDash([u * 0.08, u * 0.105]);
      c.beginPath();
      for (const p of this.trail) c.lineTo(p.x, p.y);
      paint(c, null, '#4125119a', u * 0.031);
      c.restore();
    }
    this.prevState = g.state;
    this.drawGesture(g, x, y);
    this.drawMark(g, x, y);
    c.save();
    c.translate(x, y);
    c.rotate(g.angle);
    if (g.state === 'stop' && !g.open) c.scale(1, 1 - 0.25 * Math.sin(g.progress * Math.PI));
    if (g.asleep && !g.open) c.scale(1, 1 + 0.055 * Math.sin(g.t * 7));
    drawBug(c, {
      x: 0,
      y: 0,
      size: g.size,
      t: g.elapsed,
      kind: g.kind,
      pose: g.pose,
      progress: g.pose === 'wake' ? clamp((g.t - g.wind) / g.window) : g.progress,
      facing: g.facing,
      level: g.level,
    });
    c.restore();
  }
  aim(g) {
    if (!this.aiming || g.shot) return;
    const c = this.c,
      x = g.aim.x * this.w,
      y = g.aim.y * this.h;
    drawSwatter(c, { x, y, width: g.radius * 2, type: g.type, angle: -0.25, tilt: g.tilt, shadow: true });
    if (g.normal) return;
    c.save();
    c.translate(x, y);
    c.scale(1, g.tilt);
    oval(c, 0, 0, g.radius, g.radius, null, '#49291273', 3);
    c.setLineDash([g.u * 0.108, g.u * 0.08]);
    oval(c, 0, 0, g.radius, g.radius, null, '#fffceab8', 2.2);
    c.restore();
  }
  swatter(g) {
    const c = this.c,
      u = g.u,
      a = g.shot;
    const handX = this.w * (this.w > this.h ? 0.83 : 0.835) + (g.aim.x - 0.5) * u * 0.48;
    const handY = this.h - u * (g.type === 1 ? 2.58 : 2.34) + u * 0.04 * Math.sin(g.elapsed * 3.5);
    const idleW = u * (g.type === 1 ? 1.93 : g.type === 2 ? 1.4 : 1.7);
    let x = handX,
      y = handY,
      width = idleW,
      angle = -0.39,
      tilt = 0.88;
    if (a) {
      const t = a.age / a.delay,
        after = a.age - a.delay;
      const lunge = a.landed ? 1 - smooth((after / a.cooldown - 0.46) / 0.54) : t * t * t;
      const anticipation = t < 1 ? Math.sin(t * Math.PI) : 0;
      x = mix(x, a.x * this.w, lunge) + anticipation * u * 0.53;
      y = mix(y, a.y * this.h, lunge) - anticipation * u * 0.67;
      angle = mix(angle, -0.12 - (1 - a.x) * 0.51, lunge) + 0.34 * anticipation;
      width = mix(width, g.radius * 2, lunge) + anticipation * u * 0.4;
      tilt = mix(tilt, a.tilt, lunge);
      if (a.landed) y -= Math.abs(Math.sin(after * 32)) * Math.exp(-after * 14) * u * 0.09;
    }
    // Lower the hand if it would hide the approaching actor.
    const overlap = Math.hypot(x - g.x * this.w, y - g.y * this.h);
    if (!a && overlap < width * 1.35) {
      const k = clamp(1 - overlap / (width * 1.35));
      x += width * k * 0.8;
      y += width * k * 0.86;
    }
    c.save();
    if (!a && overlap < width) c.globalAlpha = 0.24 + (overlap / width) * 0.76;
    drawSwatter(c, { x, y, width, type: g.type, angle, tilt, grip: true });
    c.restore();
  }
  particles(g, dt) {
    const b = this.burst;
    if (!b || b.t > 0.72) return;
    b.t += dt;
    const c = this.c,
      u = g.u,
      t = b.t,
      x = b.x * this.w,
      y = b.y * this.h,
      r = g.radius;
    c.save();
    c.translate(x, y);
    if (b.hit && t < 0.22) {
      c.globalAlpha = 1 - t / 0.22;
      c.beginPath();
      for (let i = 0; i < 32; i++) {
        const a = (tau * i) / 32,
          s = r * (i % 2 ? 1 : 1.38 + Math.sin(i * 86) * 0.35) * (0.65 + 3 * t);
        c.lineTo(s * Math.cos(a), s * Math.sin(a));
      }
      c.closePath();
      paint(c, b.electric ? '#e1ffff' : '#fff37c', cocoa, u * 0.038);
    }
    for (let [i, p] of b.bits.entries()) {
      const d = Math.hypot(p.dx, p.dy);
      const px = p.dx * ((r * 0.89) / d + t * u * 0.88),
        py = p.dy * ((r * 0.89) / d + t * u * 0.88) + u * (b.hit ? 1.76 * t * t : -0.57 * t);
      const s = u * p.s;
      c.globalAlpha = clamp(1 - t / 0.63);
      if (b.hit) {
        if (i % 3 === 1 && b.electric) {
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(px - s * 0.14, py - s * 0.22);
          c.lineTo(px, py - s * 0.19);
          c.lineTo(px - s * 0.11, py - s * 0.38);
          paint(c, null, '#83fdff', u * 0.055);
        } else if (i % 2) sparkle(c, px, py, s * 0.112, i % 3 ? '#ffe315' : '#fff9df', cocoa);
        else oval(c, px, py, s * 0.039, s * 0.039, '#ff860d', cocoa, 0.8);
      } else {
        c.globalAlpha *= 0.7;
        oval(c, px, py, s * (0.08 + 0.31 * t), s * (0.06 + 0.21 * t), '#ffefd0');
      }
    }
    c.restore();
  }
  draw(g, dt, prefs) {
    const c = this.c,
      u = g.u;
    this.air(g.elapsed);
    this.kick = Math.max(0, this.kick - dt * 6);
    if (!this.still) {
      const effect = this.kick
        ? 'translate(' +
          this.kick * Math.sin(148 * g.elapsed) * 4 +
          'px,' +
          this.kick * Math.cos(112 * g.elapsed) * 5 +
          'px)'
        : '';
      this.room.style.transform = this.canvas.style.transform = effect;
    }
    this.tabletop(g, dt);
    if (g.arm > 0) {
      const shift = (1 - smooth(g.arm)) * this.h * 0.64;
      drawArm(c, {
        x: this.w * g.armX - u * 0.2,
        y: this.h * (g.armY + 0.016) + u * 0.41 + shift,
        width: u * 1.41,
        bites: g.stats.bites,
      });
    }
    if (g.theatre.waiting) {
      g.theatre.draw(c, false, this.still, prefs.bubbles);
      this.drawActor(g);
      g.theatre.draw(c, true, this.still, prefs.bubbles);
      return;
    }
    this.aim(g);
    const inFront =
      ['face', 'ear', 'taunt', 'graze', 'skit', 'bait', 'theatre'].includes(g.state) ||
      (g.state === 'hit' && g.t > 0.115);
    if (!inFront) this.drawActor(g);
    this.swatter(g);
    if (inFront) this.drawActor(g);
    this.particles(g, dt);
    if (prefs.bubbles) this.drawBubble(g);
    if (this.hurt > 0) {
      this.hurt = Math.max(0, this.hurt - dt * 2);
      const fill = c.createRadialGradient(
        this.w / 2,
        this.h / 2,
        0,
        this.w / 2,
        this.h / 2,
        Math.hypot(this.w, this.h) / 2,
      );
      fill.addColorStop(0, '#fa120000');
      fill.addColorStop(0.4, '#fa120000');
      fill.addColorStop(1, 'rgba(255,48,0,' + this.hurt * 0.55 + ')');
      c.fillStyle = fill;
      c.fillRect(0, 0, this.w, this.h);
    }
  }
}
