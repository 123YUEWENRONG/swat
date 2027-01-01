// Local coordinates face left. Each actor's center, size and path belong to the game.
(() => {
  'use strict';
  const TAU = 2 * Math.PI,
    ink = '#191522',
    white = '#fffdf1';
  const paths = new Map();
  function shape(data) {
    if (!paths.has(data)) paths.set(data, new Path2D(data));
    return paths.get(data);
  }
  const wave = (t, rate) => Math.sin(t * TAU * rate);
  window.drawBug = function drawBug(
    c,
    {
      x = 0,
      y = 0,
      size = 100,
      t = 0,
      kind = 'mosquito',
      pose = 'cruise',
      progress = 0,
      facing = -1,
      level = 1,
    } = {},
  ) {
    if (size <= 0) return;
    const fly = kind === 'fly',
      still = pose === 'icon';
    const sleep = pose === 'fake',
      wake = pose === 'wake',
      hit = pose === 'hit';
    const startle = pose === 'graze' || pose === 'stop',
      groom = pose === 'groom' || pose === 'result';
    const face = pose === 'face',
      tease = pose === 'taunt' || pose === 'ear' || face;
    const point = pose === 'point',
      dance = pose === 'dance',
      laugh = pose === 'laugh',
      yawn = pose === 'yawn',
      bow = pose === 'bow',
      rage = pose === 'rage',
      scared = pose === 'scared',
      dizzy = pose === 'dizzy';
    const bite = pose === 'bite',
      rush = pose === 'launch' || pose === 'feint' || rage;
    const p = Math.min(1, Math.max(0, progress));
    if (still) t = 0;
    const jitter = wave(t, 16),
      idle = wave(t, 1.9),
      flutter = wave(t, 13.5);
    // Alternate the arms and feet in a quick snap, with a longer hold on each beat.
    const strut = dance ? Math.tanh(2.5 * wave(t, 1.72)) : 0;
    const bend = bow ? Math.sin(Math.PI * p) ** 0.62 : 0;
    const gape = yawn ? Math.sin(Math.PI * p) ** 0.55 : 0;
    const cackle = laugh ? wave(t, 5.8) : 0;
    const jab = point ? (1 + wave(t, 2.6)) / 2 : 0;
    const tucked = sleep || wake || pose === 'stop',
      relax = sleep ? 1 : wake ? 1 - p : 0;
    const kick = wave(t, tease ? 4.2 : 2.3) * (sleep ? 0.2 : 1);
    const squash = hit
      ? 0.54 - p * 0.21
      : sleep
        ? 0.88 + idle * 0.024
        : startle
          ? 1 - 0.13 * Math.sin(p * Math.PI)
          : 1;
    const scale = (size / 320) * (fly ? 1.11 : 1);
    c.save();
    c.translate(x, y);
    c.scale((facing === 1 ? -1 : 1) * scale, scale * squash);
    if (scared) c.translate(5 * jitter, 3 * flutter);
    if (dance) c.translate(-11 * strut, -8 * Math.abs(strut));
    if (bow) c.rotate(-0.41 * bend);
    c.translate(fly ? -178 : -160, -136);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function paint(path, fill, line, width) {
      if (fill) {
        c.fillStyle = fill;
        path ? c.fill(path) : c.fill();
      }
      if (line) {
        c.lineWidth = width;
        c.strokeStyle = line;
        path ? c.stroke(path) : c.stroke();
      }
    }
    function draw(d, fill, line = ink, w = 6) {
      paint(shape(d), fill, line, w);
    }
    function color(d, fill) {
      draw(d, fill, null);
    }
    function curve(d, line = ink, w = 5) {
      draw(d, null, line, w);
    }
    function oval(cx, cy, rx, ry, fill, line, w = 5, a = 0) {
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, a, 0, TAU);
      paint(null, fill, line, w);
    }
    function at(cx, cy, a = 0, sx = 1, sy = sx) {
      c.save();
      c.translate(cx, cy);
      if (a) c.rotate(a);
      if (sx !== 1 || sy !== 1) c.scale(sx, sy);
    }
    function done() {
      c.restore();
    }
    function grad(x1, y1, x2, y2, ...stops) {
      const g = c.createLinearGradient(x1, y1, x2, y2);
      stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
      return g;
    }
    function drop(cx, cy, a, s) {
      at(cx, cy, a, s);
      draw('M0 -21Q10 -7 11 2A11 12 0 1 1 -11 2Q-9 -6 0 -21Z',
        grad(0, -20, 0, 14, '#bffeff', '#41ccff', '#2083ea'), ink, 3.5);
      oval(-4, -1, 3.2, 5.3, white, null, 0, 0.24);
      done();
    }
    function star(cx, cy, a, s) {
      at(cx, cy, a, s);
      draw('M0 -22L7 -8L22 -7L11 5L14 20L0 13L-14 20L-11 5L-22 -7L-7 -8Z',
        grad(0, -19, 0, 16, '#fffaba', '#ffe22c', '#ff930a'), ink, 4.5);
      done();
    }

    // Each wing has an independently turning leading edge and translucent veins.
    function wing(a, sx, sy, back) {
      at(187, 122, a, sx, sy);
      draw(
        'M0 0C7 -22 42 -75 91 -79C115 -81 123 -62 105 -42C83 -16 40 -1 0 0Z',
        grad(27, -76, 71, -13, '#eafffff5', '#a7f5fff0', back ? '#48a7dbe0' : '#60d6f6ea'),
      );
      color('M12 -6Q79 -16 108 -60C104 -26 55 -8 12 -6', '#efffffce');
      curve('M15 -9Q56 -39 83 -42M61 -34L59 -46M42 -24Q69 -22 79 -26', '#3b8fb8ac', 3);
      curve('M48 -53Q72 -72 94 -70', '#fff', 8);
      oval(37, -43, 4.8, 3.4, '#fff', null, 0, -0.65);
      done();
    }
    const beat = still || sleep || hit ? 0 : flutter * (groom || bite || point || yawn ? 0.065 : 0.19);
    const fold = relax + (groom || bite ? 0.52 : 0) + 0.67 * gape + 0.14 * strut;
    wing(-0.66 + beat + 0.65 * fold, 0.82 - 0.07 * fold, 0.78 - beat * 0.55, true);

    function leg(cx, cy, a, sx, sy, right) {
      at(cx, cy, a, right ? sx : -sx, sy);
      curve('M0 0Q9 10 30 11Q39 11 39 16L47 52', ink, 7.8);
      curve('M31 9Q37 9 38 13', '#685c76', 2.5);
      draw('M46 48C54 46 54 59 46 61Q35 65 29 61C25 55 37 52 46 48Z', '#353244', ink, 4.4);
      oval(37, 57, 4, 1.7, '#9b9bb2', null, 0, -0.31);
      done();
    }
    function legs(front) {
      const side = front ? 1 : -1,
        h = front ? 1 : 0.9,
        step = kick * (tucked ? 0.015 : 0.16);
      if (dizzy) {
        leg(193, 153, -0.27 + side * (0.48 + step), 1.57, 1.34, true);
        leg(180, 156, 0.44 + side * (0.45 - step), 1.28, 1.24, false);
      } else if (dance) {
        const lift = Math.max(side * strut, 0);
        leg(206, 157, 0.1 - 0.47 * side - 0.42 * lift, 1.42, 1.4 - lift * 0.26, true);
        leg(180, 162, 0.18 + 0.26 * side - 0.59 * lift, 0.9, 1.3 - 0.2 * lift, false);
      } else if (bow) {
        leg(201, 155, 0.3 + 0.19 * side + 0.39 * bend, 1.12, 1.2 + 0.36 * bend, true);
        leg(179, 159, -0.29 + 0.17 * side + 0.35 * bend, 0.88, 1.21, false);
      } else if (hit) {
        leg(front ? 181 : 176, 148, front ? 0.36 : 0.05, 1.64, 1.33, front);
        leg(front ? 194 : 161, 123, front ? -1.4 : 1.47, 1.4, 1.4, front);
      } else if (tucked) {
        leg(189 + 8 * side, 154, 0.26, 0.7, 0.54 + 0.025 * idle, true);
        leg(183 + 6 * side, 151, 0.5, 0.47, 0.7, true);
      } else {
        const rake = rush ? -0.43 : groom ? 0.18 : 0;
        leg(202, front ? 158 : 146, (front ? -0.28 : 0.12) + step * side + rake, 1.45 * h, 1.24 * h, true);
        leg(184 + 7 * side, 158, (front ? 0.7 : 0.14) - step * 0.53 * side + rake, h, 1.22 * h, true);
      }
    }
    legs(false);

    // Segmented abdomen swinging on its waist.
    const tailLift = 0.22 * strut + 0.11 * cackle + (dizzy ? 0.28 * kick : 0);
    at(192, 136, hit ? 0.25 : 0.05 * idle + tailLift + (bite ? -0.33 : sleep ? 0.22 : 0));
    if (fly) {
      draw(
        'M-8 -2C3 -33 56 -47 91 -26Q123 1 110 34C105 47 68 53 38 46Q-8 37 -8 -2Z',
        grad(30, -37, 45, 49, '#7cf9ce', '#0cb6ab', '#087489', '#292847'),
        ink,
        7,
      );
      color('M33 -30Q67 0 39 45L58 48Q90 4 53 -35Z M75 -31Q107 7 78 46L94 43Q117 12 95 -22Z', '#262336');
      curve('M40 -24Q67 -33 87 -17', '#c4f7ce', 6);
      oval(90, -11, 5, 3, '#fff', null, 0, 0.7);
      curve('M106 -7L114 -10 M111 7L119 6 M111 24L119 26', ink, 3.4);
    } else {
      const tail = 'M0 -1C30 -33 71 -18 95 -28Q111 -35 113 -29Q125 10 88 33Q54 51 0 24Z';
      draw(tail, grad(60, -28, 70, 45, '#ffcb51', '#ff5d35', '#ef3427', '#a9233b'), ink, 7);
      c.save();
      c.clip(shape(tail));
      color('M24 -28Q45 7 23 42L44 44Q65 8 42 -30ZM66 -30Q85 0 67 43L86 39Q104 0 83 -36Z', '#272233');
      color('M14 9Q73 39 115 -5L120 34L20 52Z', '#72113e50');
      curve('M26 -9Q49 -16 85 -15', '#ffdc89', 5.6);
      oval(98, -18, 5.5, 3.5, white, null, 0, -0.42);
      done();
      curve(tail, ink, 7);
    }
    done();
    oval(
      184,
      143,
      42,
      37,
      grad(178, 106, 187, 178, fly ? '#33b8b0' : '#76758c', '#373346', '#24202e'),
      ink,
      7,
      0.25,
    );
    legs(true);
    if (!sleep && !hit && !groom && !bite && !still && !point && !yawn) {
      at(182, 125, beat);
      curve('M103 -43Q122 -55 127 -72M115 -39L124 -48', '#fffce9', 5);
      done();
    }
    if (point) {
      // The leading edge unfolds into a giant translucent pointing finger.
      at(187, 128, -0.05 - 0.04 * jab, 0.92 + 0.08 * jab);
      draw('M0 0Q-3 -39 25 -66Q41 -78 50 -64L103 -105C124 -119 138 -98 119 -83L86 -53Q111 -54 99 -32Q93 -23 84 -23Q91 -6 64 -5Q42 1 0 0Z',
        grad(52, -110, 70, 0, '#f7ffff', '#a1f7ff', '#52b8e7'));
      curve('M19 -12Q38 -30 45 -51M34 -19Q59 -39 77 -42M65 -12L83 -23', '#3396bf', 4);
      curve('M69 -68L108 -98M16 -42Q25 -57 31 -58', white, 7);
      done();
    } else wing(0.06 + beat * 0.9 + 0.53 * fold, 1 - 0.13 * fold, 0.95 + beat * 0.6, false);
    // Light gloves keep hand gestures legible at a distance.
    function glove(cx, cy, a, style, flip, s = 1) {
      at(cx, cy, a, flip ? -s : s, s);
      const shade = grad(-7, -22, 5, 17, '#fff', '#fffdf2', '#cbc9da');
      if (style === 'point') {
        draw('M-10 13Q-28 -1 -23 -17Q-19 -22 -12 -16L-10 -7L-8 -40Q-8 -51 0 -51Q9 -51 9 -40L8 -16Q14 -21 18 -12Q26 -13 24 -2Q22 10 10 15Z', shade, ink, 5.5);
        curve('M-10 -7Q-1 -7 0 1M8 -16L7 -6M17 -11L16 -4', ink, 3.6);
      } else if (style === 'wave') {
        draw(
          'M-13 11C-26 0 -31 -14 -25 -16Q-20 -20 -14 -10C-22 -34 -9 -37 -5 -14C-3 -44 12 -38 7 -10C16 -29 28 -24 18 -4Q16 8 6 13Z',
          shade,
          ink,
          5.2,
        );
        curve('M-13 -6Q0 -7 2 2', ink, 3.4);
      } else if (style === 'rub') {
        draw(
          'M-2 15C-10 9 -24 -8 -20 -19C-18 -24 -13 -24 -11 -20C-9 -31 1 -27 2 -22Q13 -23 14 -10L15 8Q11 16 -2 15Z',
          shade,
          ink,
          5.4,
        );
        curve('M-11 -20L-6 -8M2 -22L5 -12', ink, 3.1);
      } else if (style === 'peace') {
        draw(
          'M-12 13C-19 8 -25 -5 -15 -10L-22 -30C-28 -46 -14 -48 -9 -36L1 -17L7 -37C12 -52 25 -47 22 -32L16 -7Q23 0 10 13Z',
          shade,
          ink,
          5.5,
        );
        curve('M-15 -10Q-8 -15 3 -9Q7 -4 1 0L-7 0M16 -7Q7 -15 4 -7Q1 2 9 4', ink, 3.2);
      } else {
        draw(
          'M-13 12C-20 8 -22 -6 -15 -12Q-10 -19 -3 -16Q4 -21 11 -14Q20 -15 19 -2C19 9 10 14 -2 15Z',
          shade,
          ink,
          5.4,
        );
        curve('M-3 -15L-4 -9M10 -13L9 -8M-16 -4Q-10 -10 1 -4Q3 1 -7 2', ink, 3);
      }
      draw('M-10 10Q1 14 10 9Q14 11 11 18Q1 24 -11 19Q-15 14 -10 10Z', white, ink, 4);
      done();
    }
    function arm(cx, cy, kx, ky, hx, hy, a, style, flip, s = 1) {
      c.beginPath();
      c.moveTo(cx, cy);
      c.quadraticCurveTo(kx, ky, hx, hy);
      paint(null, null, ink, 8.5);
      glove(hx, hy, a, style, flip, s);
    }
    if (dance) arm(147, 145, 46, 185, 40, 136 + 51 * strut, -1.39 - 0.98 * strut, 'point', false, 1.13);
    else if (dizzy) arm(150, 150, 96, 51, 34, 115 + 39 * kick, -0.9 + 0.38 * kick, 'wave', false);
    else if (rage) arm(140, 136, 70, 174, 34, 124 + kick * 5, -1.47, 'fist', true, 1.48);
    else if (bow) arm(169, 150, 249, 176, 278, 154, 1.3, 'rub', true);
    else if (laugh) arm(173, 148, 111, 239, 148, 199 + cackle * 4, 1.17, 'rub', false, 1.02);
    else if (yawn) arm(166, 149, 82, 162, 44, 78 - gape * 21, -0.67, 'wave', false);
    else if (hit || startle || scared) arm(145, 141, 39, 164, 48, 102, -0.67, 'wave', false);
    else if (tease) arm(146, 151, 46, 181, 45, 139, -0.76, 'wave', false);
    else if (groom) arm(159, 157, 119, 222, 113, 198 - jitter * 7, -0.17, 'rub', true, 0.92);
    else if (!tucked) arm(160, 166, 142, 229, 119 - kick * 4, 209, -0.95, 'fist', true, 0.83);

    let angle = sleep
      ? 0.18
      : wake
        ? 0.18 - p * 0.24
        : bite
          ? -0.48 + jitter * 0.032
          : hit
            ? -0.2
            : tease
              ? 0.18 * wave(t, 2.6)
              : pose === 'stop'
                ? 0.15
                : -0.045 + idle * 0.041;
    let nod = sleep ? 5 : 0;
    if (bow) {
      angle = -0.54 * bend;
      nod = 18 * bend;
    } else if (dance) angle = 0.24 * strut;
    else if (laugh) {
      angle = 0.24 + 0.13 * cackle;
      nod = 8 * cackle;
    } else if (yawn) {
      angle = 0.43 * gape - 0.19 * p;
      nod = 13 * p - 9 * gape;
    } else if (point) angle = -0.15 - jab * 0.08;
    else if (rage) angle = 0.17 + 0.045 * jitter;
    else if (scared) angle = -0.1 + 0.08 * jitter;
    else if (dizzy) angle = 0.34 * kick;
    const headScale = face ? 1.14 + 0.06 * idle : fly ? 1.05 : 1;
    at(122, 126 + nod, angle, headScale);
    // Feelers lag behind each change of direction.
    for (const side of [-1, 1]) {
      const s = side === -1 ? 0.92 : 1;
      at(side * 21, -43, 0.11 * kick + side * (relax * 0.58 + 0.19), s, s * (fly ? 0.68 : 1));
      curve('M0 0Q-1 -46 -31 -50', ink, 6.5);
      oval(-31, -50, 7.8, 7.8, ink);
      oval(-33, -53, 3, 2.4, '#9c9eb7');
      done();
    }
    draw(
      'M-64 3C-67 -38 -36 -65 4 -65C42 -67 78 -38 77 3Q76 61 10 66C-32 67 -62 50 -64 3Z',
      grad(-14, -71, 5, 59, rage ? '#ff7638' : fly ? '#349b9a' : '#736f88', rage ? '#b32628' : '#423f59', '#2d293b', '#1c1a26'),
      ink,
      7.4,
    );
    curve('M29 -54Q62 -43 67 -10', fly ? '#53e0d0' : '#9896ad', 5);
    if (fly) curve('M68 -22L78 -29M75 -8L83 -11M74 9L84 8', ink, 3.6);
    const blink = !still && !startle && !wake && !face && !rage && !scared && !dizzy && !point && t % 3.2 > 3.08;
    function eye(right) {
      const closed =
        sleep ||
        blink ||
        yawn ||
        (bow && bend > 0.36) ||
        (point && !right) ||
        (wake && !right && p < 0.72) ||
        ((pose === 'ear' || pose === 'taunt') && !right && p > 0.13 && p < 0.78);
      const amp = (right ? 1.08 : 0.91) * (face ? 1.13 : startle || scared ? 1.12 : 1);
      at(right ? 17 : -41, right ? -12 : -11, right ? 0.16 : -0.13, amp);
      if (laugh) {
        at(0, 0, 0, right ? 1 : -1, 1);
        curve('M20 -16L-14 1L21 10', ink, 17);
        curve('M20 -18L-14 -1L21 9', white, 8);
        done();
        done();
        return;
      }
      if (closed) {
        oval(0, 3, 26, 20, '#19162355');
        curve('M-20 -1Q0 22 20 -1', ink, 12);
        curve('M-20 -4Q0 19 20 -4', white, 5);
        done();
        return;
      }
      if (hit) {
        curve('M-13 -15L14 14M-14 14L14 -15', ink, 17);
        curve('M-13 -15L14 14M-14 14L14 -15', white, 8.5);
        done();
        return;
      }
      const r = fly ? 34 : 32;
      oval(
        0,
        0,
        r,
        35,
        fly && !dizzy
          ? grad(-9, -31, 11, 34, '#ffab5b', '#ff372c', '#b40938', '#690821')
          : grad(-10, -23, 12, 35, '#fffffc', '#fffef7', '#fffbec', '#e1d6cc'),
        ink,
        6,
      );
      if (dizzy) {
        at(0, 0, (right ? -1 : 1) * t * 8);
        curve('M0 1C2 11 17 -3 4 -10C-17 -20 -24 16 -2 20C26 26 33 -12 13 -23', ink, 6.7);
        done();
        done();
        return;
      }
      if (fly) {
        for (let i = 0; i < 7; i++) {
          const a = 0.83 * Math.PI + i * 0.38;
          oval((right ? -1 : 1) * Math.cos(a) * 25, Math.sin(a) * 28, 2.8, 3.2, '#80072777');
        }
        curve('M-19 -18Q-8 -30 8 -27', '#ffe5b8', 5);
      }
      at(
        point ? 11 + jab * 2 : right ? -7 + 3 * idle : 5 + idle,
        (startle ? 1 : bite ? 12 : point ? -5 : 6) + (tease ? 1.8 * kick : 0),
        0,
        scared ? 0.49 : startle ? 0.64 : face ? 1.13 : 1,
      );
      oval(
        0,
        0,
        fly ? 17 : 15.8,
        21,
        grad(0, -20, 0, 20, '#17131c', '#120f19', '#373149'),
        fly ? '#810922' : ink,
        2.2,
      );
      oval(-5, -9, 6, 7.4, '#fff', null, 0, 0.4);
      oval(7, 5, 3.2, 3.6, white);
      done();
      // The hooded brows give the resting expression a knowing squint.
      if (rage) {
        at(0, 0, 0, right ? 1 : -1, 1);
        color('M-31 1Q-22 -47 33 -30L11 -12L-31 4Z', '#d72a17');
        draw('M-31 7L-36 -10Q4 -17 34 -44Q29 -13 -31 7Z', ink, ink, 4);
        curve('M-28 10L1 -3', '#ff5e23', 3.8);
        done();
      } else if (!startle && !face && !scared) {
        at(0, 0, right ? -0.06 + idle * 0.048 : 0, right ? 1 : -1, 1);
        if (groom || pose === 'ear' || wake || point) curve('M-27 -29Q-6 -51 20 -36', ink, 9);
        else {
          color('M-35 -14Q-26 -8 -10 -16Q7 -28 33 -20Q6 -48 -22 -31Z', fly ? '#b61632' : '#4b475c');
          draw('M-36 -19C-12 -11 7 -54 39 -23Q25 -47 -2 -38Q-25 -26 -36 -29Z', '#211c26', ink, 5);
          curve('M-31 -20Q-13 -13 7 -28Q20 -33 30 -27', ink, 6);
        }
        done();
      } else curve('M-23 -32Q-13 -50 9 -42', ink, 7.6);
      done();
    }
    eye(false);
    eye(true);
    if (dance) {
      const shades = grad(0, -27, 0, 15, '#5934a8', '#241d44', '#130e21');
      draw('M-73 -27L-6 -25L-14 2Q-27 20 -55 10Q-70 6 -73 -27Z M-3 -25L64 -30Q58 13 32 13Q8 18 -3 -25Z', shades);
      curve('M-76 -27L63 -30', ink, 9);
      curve('M-48 -17L-59 -1M-34 -17L-47 2M33 -17L20 0M48 -16L34 2', '#92f8ff', 5);
      star(53, -24, 0.2 * kick, 0.6);
    }
    if (!sleep) {
      oval(50, 22, 11, 5.5, '#fa7865ad', null, 0, -0.22);
      oval(-50, 24, 8.3, 4.1, '#fa7865ad', null, 0, 0.12);
    }

    if (sleep) oval(-3, 38, 8, 5 + idle * 2, '#120e18');
    else if (laugh) {
      at(4, 29, 0, 1, 1 + 0.13 * cackle);
      draw('M-39 -21Q-4 -6 37 -23C35 49 -34 51 -39 -21Z', '#490e23', ink, 5);
      color('M-35 -16Q-5 -6 33 -19L30 -6Q-1 3 -31 -5Z', white);
      color('M-21 20Q1 0 21 19Q-1 36 -21 20Z', '#ff6372');
      done();
    } else if (yawn) {
      at(4, 28, 0, 0.48 + 0.6 * gape);
      oval(0, 0, 24, 33, '#4c112e', ink, 5.5);
      oval(0, 19, 15, 9, '#ff7088');
      curve('M-9 -22Q1 -28 11 -22', white, 5.5);
      done();
    } else if (scared || rage) {
      draw('M-25 45Q-13 24 14 25Q33 25 38 49L-25 48Z', white, ink, 5.5);
      curve('M-19 42L31 39M-5 31L-2 46M14 27L16 45', ink, 3);
    } else if (dizzy) {
      curve('M-22 42Q-14 28 -3 40T16 39Q23 31 33 42', ink, 12);
      curve('M-22 42Q-14 28 -3 40T16 39Q23 31 33 42', white, 5.5);
    } else if (startle || bite) {
      oval(0, 39, 14, 16, '#200e14', '#110e17', 4);
      oval(-1, 46, 9, 5.3, '#ff666b');
    } else if (tease || hit) {
      draw('M-27 26Q6 39 37 20C30 69 -13 73 -27 26Z', '#44142a', '#130f19', 5);
      color('M-21 30Q2 39 33 24L27 34Q7 43 -17 36Z', white);
      at(-1, 47, 0.16 * jitter + (hit ? 0.45 : 0), 1, face ? 1.2 + kick * 0.22 : 1);
      draw(
        'M-18 -3Q-6 -12 10 -4C21 19 3 40 -11 26Q-17 18 -18 -3Z',
        grad(-18, 3, 3, 25, '#ee2857', '#ff7571'),
        '#351022',
        4.5,
      );
      curve('M-5 0L-4 9', '#ae1b48', 3.3);
      done();
    } else {
      draw('M-24 30Q6 39 41 19C36 55 -6 68 -24 30Z', '#381126', '#0d0c13', 5.5);
      color('M-19 33Q8 40 37 24L32 35Q13 44 -10 42Z', white);
      curve('M13 33L15 39', ink, 1.8);
      color('M1 50Q14 41 24 45Q11 54 1 50', '#ff6476');
      curve('M37 18L45 21', ink, 4.5);
    }
    if (fly) {
      oval(-25, 27, 11, 8, '#383246', ink, 4.5, -0.3);
      oval(-28, 24, 4.5, 2.1, '#8d8d9d');
    } else {
      const noseAngle = bite ? -0.31 : sleep ? -0.26 : rage ? 0.29 : laugh ? 0.21 : bow ? bend * 0.33 : 0;
      at(-28, 24, noseAngle, face ? 0.84 : 1);
      draw('M3 6Q-37 24 -87 39Q-54 21 -5 -7Z', '#464157', ink, 5);
      color('M-11 0L-62 28L-9 4Z', '#bbb6cf');
      oval(-2, -1, 10, 8, '#383447', ink, 4.5, -0.45);
      oval(-4, -4, 4, 2, '#918eaa', null, 0, -0.32);
      done();
    }
    // Accessories follow the tilt of the head, with a little secondary motion.
    if (level > 1) {
      at(4, -57, 0.065 + kick * 0.04, face ? 0.87 : 1);
      const gold = grad(-20, -48, 12, 8, '#fff69d', '#ffcb20', '#ff9413');
      const red = grad(-10, -30, 8, 12, '#ff7b4a', '#ff3433', '#b41931');
      switch (level) {
        case 2:
          draw('M36 6Q62 -26 99 -15L81 -2L93 5Q66 0 49 14Z', red);
          draw('M38 5Q77 -1 88 18L73 17L80 34Q63 18 47 18Z', red);
          draw('M-60 15Q-52 -14 -14 -17Q36 -21 57 10L51 24Q7 -5 -60 15Z', red);
          curve('M-41 -2Q-5 -18 31 -2', '#ffb077', 4.5);
          break;
        case 3:
          at(8, -3, 0.08 * kick);
          curve('M2 1Q-5 -21 5 -31', ink, 9);
          draw('M5 -24Q-3 -65 51 -57Q46 -15 5 -24Z', grad(21, -57, 23, -22, '#d5fc64', '#65cc45'));
          draw('M1 -22Q-11 -63 -55 -42Q-37 -9 1 -22Z', grad(-38, -42, -31, -16, '#ccec27', '#4da93f'));
          curve('M3 -23L26 -40M1 -22L-27 -32', '#34822f', 4);
          done();
          break;
        case 4:
          draw(
            'M-44 4C-49 -54 44 -64 51 11Q6 21 -44 4Z',
            grad(-4, -44, 1, 12, '#6cddff', '#3679ff', '#2c37bd'),
          );
          oval(1, -41, 9, 5, '#4488ff', ink, 4);
          curve('M1 -38Q-17 -27 -16 -3', '#263985', 4);
          draw('M-70 8Q-47 -13 -12 -7Q14 -4 22 9Q-22 14 -70 8Z', '#47a0ff', ink, 5);
          curve('M14 -28Q23 -25 26 -18', '#9eedff', 5);
          break;
        case 5:
          at(25, -13, 0.25 + kick * 0.05);
          draw(
            'M-2 -9Q-41 -38 -47 -21Q-59 4 -42 23Q-33 30 0 10Q42 35 46 20Q59 -1 46 -23Q38 -37 -2 -9Z',
            grad(-3, -25, 6, 28, '#ff94dc', '#ff52ac', '#d62280'),
          );
          curve('M-24 -2L-8 1M6 1L24 -4', '#b5196a', 4);
          oval(-1, 1, 13, 14, '#ff6bc1', ink, 5);
          oval(-35, -13, 6, 4, '#ffd7f6', null, 0, -0.35);
          done();
          break;
        case 6:
          draw('M-50 0C-49 -54 48 -60 50 8Z', gold);
          draw('M-19 -7Q-18 -32 -6 -42L10 -41Q2 -26 2 -5', gold, ink, 4);
          draw('M-65 10Q-70 -9 -20 -10Q64 -7 56 12Q54 20 42 18Q4 6 -65 10Z', gold);
          curve('M-36 -4Q-11 -8 18 -3', '#fff7bc', 5);
          break;
        case 7:
          draw(
            'M-39 4Q-18 -37 21 -59L54 -34L27 -33L37 -1Z',
            grad(-24, -38, 36, -24, '#bf89ff', '#723fc0', '#4e3282'),
          );
          draw('M-30 -14L32 -18L36 -3L-35 0Z', gold, ink, 4);
          oval(1, 3, 64, 10, '#7e49ce', ink, 6, 0.04);
          break;
        case 8:
          draw(
            'M-50 7L-66 -28Q-46 -14 -33 -29Q-4 -70 32 -31Q48 -12 68 -26L54 10Q0 3 -50 7Z',
            grad(-15, -49, -4, 10, '#574a6f', '#2a263b', '#251e2e'),
          );
          curve('M-49 -1Q-3 -6 52 2', '#ffd456', 4.5);
          oval(0, -25, 15, 12, white);
          color('M-8 -18H8V-9H-8Z', white);
          oval(-6, -24, 4, 4, ink);
          oval(6, -24, 4, 4, ink);
          break;
        case 9:
          for (const side of [-1, 1]) {
            at(32 * side, -4, 0, side, 1);
            draw('M-16 0Q6 -8 15 -42Q30 -16 13 12Q-5 14 -16 0Z', red);
            curve('M11 -10L15 -18', '#ffb48b', 4.5);
            done();
          }
          break;
        default:
          draw('M-39 4L-53 -43L-22 -26L-5 -57L16 -26L50 -43L36 8Z', gold);
          draw('M-39 -4Q0 -11 39 1L36 12Q-2 3 -38 9Z', gold, ink, 4.5);
          draw('M-3 -31L6 -20L-3 -10L-13 -21Z', red, ink, 3.6);
          for (const [ax, ay] of [
            [-53, -43],
            [-5, -57],
            [50, -43],
          ])
            oval(ax, ay, 6, 6, '#ffe56d', ink, 4);
      }
      done();
    }
    if (laugh) {
      for (const side of [-1, 1]) {
        const distance = (t * 3 + (side === 1 ? 0.4 : 0)) % 1;
        drop(-6 + side * 54, 7, -side * 0.24, 0.84);
        drop(-4 + side * (73 + 28 * distance), -6 + distance * distance * 37, -side * 1.17, 0.93 - 0.2 * distance);
      }
    } else if (scared) {
      drop(60, -31 + kick * 5, -0.24, 1.18);
      drop(81, -54 + jitter * 4, -2.47, 0.89);
      drop(-72, -41 + idle * 5, 2.43, 0.82);
    } else if (rage) {
      // The red anger mark and white puffs remain visible over darker backgrounds.
      const mark = 'M43 -36Q51 -27 42 -19M64 -39Q55 -29 64 -21M44 -40Q54 -32 60 -43M46 -16Q53 -26 63 -15';
      curve(mark, ink, 10);
      curve(mark, '#ff4e34', 5.5);
      for (const side of [-1, 1]) {
        const puff = (t * 3 + (side === 1 ? 0.5 : 0)) % 1;
        at(4 + side * (59 + 13 * puff), -19 - puff * 13, side * 0.4, side * (0.85 + puff * 0.23), 1);
        draw('M0 0L6 -21C-7 -20 -8 -40 5 -41C2 -59 29 -65 33 -48C53 -46 50 -19 34 -21Q35 -11 20 -14Z', white, ink, 4);
        curve('M26 -23Q37 -24 38 -33', '#bfc9dc', 4);
        done();
      }
    } else if (dizzy) {
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (TAU * i) / 3;
        star(94 * Math.cos(a), -71 - 23 * Math.sin(a), a, 0.74 + 0.18 * Math.cos(a));
      }
    }
    done();
    if (point) arm(181, 164, 213, 194, 235 + 13 * jab, 146 - jab * 12, 0.78 - 0.1 * jab, 'point', true, 1.4);
    else if (dance) arm(185, 160, 233, 184, 256, 142 - strut * 48, 1.46 - strut * 0.82, 'point', true, 1.16);
    else if (laugh) arm(186, 143, 253, 214, 181, 195 + cackle * 6, -1.45, 'rub', true, 1.18);
    else if (yawn) arm(186, 158, 198, 236, 132, 198 - 19 * gape, -0.39, 'rub', false, 1.15);
    else if (bow) arm(186, 157, 247, 218, 176, 186, -0.69, 'rub', false, 1.14);
    else if (rage) arm(179, 166, 150, 235, 92, 208 + kick * 8, -1.32, 'fist', false, 1.54);
    else if (scared) arm(186, 163, 211, 227, 145 + 5 * jitter, 181 + 3 * flutter, -0.36, 'wave', true, 1.04);
    else if (dizzy) arm(193, 162, 209, 240, 253, 182 + 27 * idle, 1.6 + 0.37 * idle, 'wave', true);
    else if (hit || startle) arm(194, 162, 259, 214, 259, 144, 0.49, 'wave', true);
    else if (pose === 'ear')
      arm(188, 163, 218, 196, 181, 166 + kick * 2, 0.34 + kick * 0.14, 'wave', true, 1.08);
    else if (tease)
      arm(185, 163, 221, 218, 234, 165 + kick * 5, 0.28 + kick * 0.21, face ? 'wave' : 'peace', true, 1.2);
    else if (tucked) arm(192, 157, 215, 219, 176, 188, -0.5, 'fist', false, 0.76);
    else if (groom) arm(182, 160, 201, 221, 137, 193 + 7 * jitter, -0.49 + jitter * 0.13, 'rub', false);
    else if (bite) arm(189, 157, 191, 221, 139, 213 + jitter * 4, -1.72, 'wave', false, 0.9);
    else if (pose === 'circle') arm(181, 146, 201, 202, 236, 170, 0.7 + kick * 0.2, 'wave', true);
    else arm(183, 160, 197, 224, 152 + kick * 4, 207 - kick * 3, -0.44, 'fist', false);
    done();
  };
})();
