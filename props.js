// Small stage props in a 200 x 170 local frame. Time is seconds except for the spring's extension.
(() => {
  'use strict';
  const ink = '#351b10';
  const ivory = '#fff8dd';
  const lemon = '#ffe657';
  const paths = new Map();
  const clamp = (n) => Math.max(0, Math.min(1, n));

  function shape(d) {
    if (typeof d !== 'string') return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }

  function paint(c, drawing, fill, edge = ink, width = 5) {
    const path = shape(drawing);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(path);
    }
  }

  function stroke(c, d, color, w) {
    paint(c, d, null, color, w);
  }

  function box(c, x, y, w, h, r, ...style) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    paint(c, p, ...style);
    return p;
  }

  function oval(c, x, y, rx, ry, ...style) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    paint(c, p, ...style);
  }

  function gradient(c, x1, y1, x2, y2, ...colors) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  function gold(c, l, r) {
    return gradient(c, l, 0, r, 0, '#ec7614', '#ffce23', '#fff895', '#ffd51a', '#f88c0a', '#ffce28');
  }

  function red(c, top, bottom) {
    return gradient(c, 0, top, 0, bottom, '#ff8a58', '#ff4833', '#ef1f20', '#b31021', '#821423');
  }

  function label(c, text, x, y, size, width, color) {
    c.font = '900 ' + size + 'px Hero, "PingFang SC", "Noto Sans CJK SC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, x, y, width);
  }

  function star(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.scale(r / 20, r / 20);
    paint(
      c,
      'M0 -21L6 -7L21 -6L10 5L13 19L0 12L-13 19L-10 5L-21 -6L-6 -7Z',
      gradient(c, 0, -19, 0, 17, '#fffccc', '#ffdd24', '#ff920d'),
      ink,
      3,
    );
    stroke(c, 'M-10 -3L-4 -3L0 -11', '#fffce4', 2.7);
    c.restore();
  }

  function sparkle(c, x, y, r, t) {
    c.save();
    c.translate(x, y);
    c.rotate(0.17 * Math.sin(t * 5));
    const s = (r * (0.74 + 0.26 * Math.sin(t * 7))) / 16;
    c.scale(s, s);
    paint(c, 'M0 -20Q2 -2 16 0Q2 2 0 20Q-2 2 -16 0Q-2 -2 0 -20Z', '#fffdea', '#e37b09', 3);
    c.restore();
  }

  function clapper(c, t, count) {
    const close = clamp((t - 0.22) / 0.28);
    const snap = Math.max(0, 1 - Math.abs(t - 0.555) / 0.09);
    const angle = -0.255 * (1 - close * close);
    box(c, -89, -18, 178, 94, 12, '#9f1c1b', ink, 5.7);
    box(c, -89, -18, 178, 88, 10, red(c, -12, 81), ink, 4.5);
    box(c, -81, -5, 162, 68, 6, gradient(c, -42, -8, -21, 72, '#554f59', '#34303d', '#221e28'), ink, 3.5);
    stroke(c, 'M-69 13H69M-69 55H69', '#eee9d880', 2);
    label(c, '第 ' + count + ' 次', 0, 33, 34, 138, '#fffdf4');
    function stripedBar(top) {
      const y = top ? -38 : -16;
      const bar = box(c, -90, y, 180, 22, 5, '#29252e', ink, 5);
      c.save();
      c.clip(bar);
      for (let x = -63; x < 104; x += 37) {
        c.save();
        c.translate(x, y + 11);
        c.scale(1, top ? -1 : 1);
        paint(c, 'M-19 -13H0L19 13H0Z', ivory, null);
        c.restore();
      }
      stroke(c, top ? 'M-86 -33H87' : 'M-86 -10H87', '#ffffff59', 3);
      c.restore();
      paint(c, bar, null, ink, 4.8);
    }
    stripedBar(false);
    c.save();
    c.translate(-78, -16);
    c.rotate(angle);
    c.translate(78, 16);
    stripedBar(true);
    c.restore();
    paint(c, 'M-89 -29Q-89 -36 -81 -36H-77L-50 -1Q-47 6 -55 6H-82Q-89 6 -89 -1Z', red(c, -35, 10), ink, 4.5);
    oval(c, -78, -23, 5, 5, ivory, ink, 2.8);
    oval(c, -66, -4, 4, 4, ivory, ink, 2.5);
    if (snap) {
      c.save();
      c.translate(77, -45);
      c.scale(snap, snap);
      paint(c, 'M-12 0L-17 -24L-6 -11L2 -34L6 -10L22 -18L13 1Z', lemon, ink, 3.6);
      c.restore();
    }
  }

  function trophy(c, t) {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const handle = 'M48 -49C108 -76 96 -8 45 -5';
      stroke(c, handle, ink, 19);
      stroke(c, handle, '#ea8013', 10);
      stroke(c, 'M53 -51C102 -66 90 -16 50 -8', '#ffdc1c', 6.1);
      stroke(c, 'M65 -54Q79 -56 82 -46', '#fffeb7', 4);
      c.restore();
    }
    paint(c, 'M-21 0Q-3 16 -16 33L-32 42H32L16 33Q3 16 21 0Z', gold(c, -22, 22));
    box(c, -20, 13, 40, 11, 6, gold(c, -20, 20), ink, 3.7);
    const cup = 'M-57 -62H57C55 -15 36 10 0 10C-36 10 -55 -15 -57 -62Z';
    paint(c, cup, gold(c, -57, 57), ink, 5.5);
    c.save();
    c.clip(shape(cup));
    paint(c, 'M-59 -48Q0 -39 59 -48V-66H-59Z', '#b75a1a7a', null);
    paint(c, 'M-50 -32Q-10 28 54 -26L48 12H-49Z', '#d7650d8c', null);
    stroke(c, 'M-44 -39Q-41 -23 -31 -16', '#fffec8', 7);
    c.translate(((t * 108) % 200) - 100, 0);
    paint(c, 'M-8 -70H15L-11 13H-34Z', '#fffedc6a', null);
    c.restore();
    box(c, -63, -73, 126, 20, 9, gold(c, -62, 62));
    stroke(c, 'M-53 -66H-28M-19 -66H-15', '#fffef2', 4);
    oval(c, 0, -24, 23, 23, red(c, -51, 0), '#7a370b', 4);
    star(c, 0, -24, 17);
    box(c, -41, 32, 82, 16, 7, gold(c, -42, 42));
    box(c, -63, 41, 126, 37, 8, gradient(c, 0, 41, 0, 78, '#bc4621', '#60221a', '#431e16'));
    box(c, -56, 46, 112, 26, 5, gradient(c, 0, 46, 0, 72, '#fff492', '#ffd744', '#ffac23'), ink, 3);
    for (const side of [-1, 1]) oval(c, side * 47, 59, 2.7, 2.7, '#a76011', null);
    label(c, '空拍王', 0, 57, 22, 81, ink);
    sparkle(c, -62, -66, 14, t);
    sparkle(c, 78, 8, 16, t + 0.3);
    sparkle(c, -71, 19, 9, t + 1.2);
    sparkle(c, 46, -57, 10, t + 0.6);
  }

  function hammer(c, t) {
    // Center of the hitting face stays at (0, -48) while the bellows flex.
    box(c, -13, -37, 26, 113, 8, gold(c, -13, 13));
    box(c, -18, 19, 36, 59, 12, gradient(c, -18, 0, 18, 0, '#138ba8', '#5aefef', '#15b9c2', '#0c7389'));
    stroke(c, 'M-14 39L13 29M-14 54L13 44M-14 69L13 59', '#106280', 4);
    box(c, -21, 14, 42, 13, 6, gold(c, -21, 21), ink, 4.2);
    box(c, -20, 69, 40, 12, 6, gold(c, -19, 19), ink, 4.2);
    box(c, -21, -29, 42, 23, 9, red(c, -26, -4));
    c.save();
    c.translate(0, -48);
    c.scale(1 + 0.018 * Math.sin(t * 22), 1 - 0.023 * Math.sin(t * 22));
    box(c, -81, -23, 162, 46, 14, red(c, -24, 25));
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let i = 0; i < 4; i++) {
        const x = 23 + 13 * i;
        box(c, x, -27, 19, 54, 9, red(c, -28, 28), '#771d15', 3.7);
        stroke(c, 'M' + (x + 6) + ' -12v-5', '#ffc8a8', 4);
      }
      box(c, 73, -33, 20, 66, 9, red(c, -35, 31));
      stroke(c, 'M81 -16V-21Q81 -25 85 -25', '#ffe2bd', 5);
      c.restore();
    }
    box(c, -31, -33, 62, 66, 14, red(c, -34, 35));
    oval(c, 0, 0, 23, 23, '#a61c1b', '#85140c', 3.8);
    star(c, 0, -1, 20);
    stroke(c, 'M-22 -20Q-22 -25 -14 -25H-8', '#ffdab2', 4.5);
    c.restore();
  }

  function spring(c, t) {
    const extension = clamp(t);
    const cuff = 43 - extension * 37;
    const step = (61 - cuff) / 3.5;
    // Rear halves of the helix go behind the crossing segments.
    for (const front of [false, true]) {
      for (let i = 0; i < 4; i++) {
        const y = cuff + step * i;
        const coil = new Path2D();
        if (front) {
          coil.moveTo(-28, y);
          coil.bezierCurveTo(-28, y + 5, 28, y + step / 2 + 5, 28, y + step / 2);
        } else {
          coil.moveTo(28, y - step / 2);
          coil.bezierCurveTo(28, y - step / 2 - 5, -28, y - 5, -28, y);
        }
        stroke(c, coil, ink, 10.5);
        stroke(c, coil, front ? '#a2c5db' : '#536273', 4.8);
        if (front) {
          c.save();
          c.translate(-18, y + 4);
          stroke(c, 'M0 0L9 1', '#f5ffff', 3);
          c.restore();
        }
      }
    }
    box(c, -63, 58, 126, 21, 9, red(c, 56, 80));
    box(c, -72, 68, 144, 13, 6, gold(c, -71, 71), ink, 4.4);
    for (const side of [-1, 1]) oval(c, side * 58, 74, 3.1, 3.1, ink, null);

    c.save();
    c.translate(0, cuff);
    c.scale(1.12 - 0.12 * extension, 0.88 + 0.12 * extension);
    paint(
      c,
      'M-32 -20C-51 -43 -51 -75 -26 -82C-1 -91 31 -88 43 -75Q59 -54 39 -22Q2 -6 -32 -20Z',
      red(c, -85, -17),
      ink,
      5.6,
    );
    paint(c, 'M-37 -59C-25 -40 23 -34 42 -57C39 -31 21 -21 -25 -22Z', '#99112777', null);
    stroke(c, 'M-35 -58Q-35 -73 -17 -75M-7 -77H5', '#ffdbbe', 6);
    stroke(c, 'M22 -46Q34 -45 39 -54M8 -43Q16 -39 22 -44', '#a2181b', 3.5);
    paint(
      c,
      'M-31 -19C-59 -23 -64 -53 -51 -61Q-36 -68 -29 -51Q-25 -39 -11 -40Q-1 -29 -16 -20Z',
      red(c, -67, -20),
      ink,
      5,
    );
    stroke(c, 'M-49 -47Q-50 -54 -44 -55', '#ffc3a1', 5);
    box(c, -38, -26, 76, 27, 8, red(c, -24, 3));
    box(c, -29, -23, 58, 20, 5, gradient(c, 0, -25, 0, 0, '#fffcea', '#fff5db', '#ccadaa'), ink, 2.7);
    star(c, 0, -13, 12);
    c.restore();
  }

  function camera(c, t) {
    const silver = gradient(c, -43, -42, 37, 52, '#fffdfa', '#e9f6fa', '#9bb3be', '#536177', '#e7f2ed');
    const flash = t >= 0.55 && t <= 0.72 ? Math.sin(Math.PI * ((t - 0.55) / 0.17) ** 0.6) : 0;
    box(c, -67, -64, 35, 20, 7, red(c, -65, -45), ink, 4.5);
    box(c, 7, -79, 66, 40, 9, '#494654');
    box(c, 14, -72, 52, 24, 4, flash ? '#fffecc' : '#fff2be', ink, 3);
    for (let x = 19; x <= 62; x += 7) box(c, x, -68, 3, 16, 1.5, '#ffbf5d', null);
    box(
      c,
      -90,
      -49,
      180,
      120,
      20,
      gradient(c, -70, -41, -37, 76, '#fffefd', '#fff0ce', '#e2bd92', '#a17960'),
      ink,
      5.8,
    );
    stroke(c, 'M-80 -23Q-80 -39 -65 -39H-35', '#fff', 6);
    box(c, -90, -13, 180, 66, 12, gradient(c, 0, -10, 0, 54, '#564755', '#302d37', '#1c1d29'), ink, 4);
    for (let i = 0; i < 6; i++) {
      box(
        c,
        31,
        -9 + i * 8,
        56,
        8,
        0,
        ['#ff3c2a', '#ff9114', '#ffdf2d', '#7ee255', '#22b9d3', '#7573e6'][i],
        null,
      );
    }
    box(c, -86, -12, 29, 63, 8, red(c, -10, 58), ink, 4.5);
    stroke(c, 'M-76 2V19', '#ffceb2', 5);
    box(c, -72, -35, 21, 13, 4, '#39455b', ink, 3);
    box(c, -69, -32, 9, 4, 2, '#baf4ff', null);
    box(c, 45, -38, 29, 18, 4, '#302634', ink, 3);
    box(c, 49, -34, 18, 10, 3, '#62abb7', null);
    box(c, -47, 55, 94, 9, 4, '#391e1b', null);
    oval(c, 0, 12, 48, 47, '#27182985', null);
    oval(c, 0, 6, 48, 48, silver, ink, 5.3);
    oval(c, 0, 6, 39, 39, '#2a2336', '#19141d', 3.8);
    for (let i = 0; i < 28; i++) {
      c.save();
      c.translate(0, 6);
      c.rotate((i * Math.PI) / 14);
      stroke(c, 'M0 -36V-33', '#887684', 2);
      c.restore();
    }
    oval(
      c,
      0,
      6,
      30,
      30,
      gradient(c, -12, -22, 18, 31, '#64eee9', '#326cbf', '#28194f', '#9569f0'),
      '#0f101f',
      3.5,
    );
    oval(c, 0, 6, 18, 18, '#100e28', '#5050a1', 3.2);
    oval(c, -10, -6, 8, 7, '#ffffffed', null);
    oval(c, 12, 19, 4.7, 4.7, '#a6f1ff', null);
    stroke(c, 'M-24 -1Q-21 -12 -12 -16', '#acffff', 3.2);
    oval(c, 33, -32, 4, 4, flash ? '#fff57b' : '#fb3923', ink, 2);
    if (flash > 0) {
      const glow = c.createRadialGradient(40, -58, 3, 40, -58, 65);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(1, '#fff57800');
      c.save();
      c.globalAlpha *= flash;
      const bounds = new Path2D();
      bounds.rect(-98, -85, 198, 169);
      c.clip(bounds);
      oval(c, 40, -58, 65, 65, glow, null);
      box(c, 13, -72, 53, 26, 4, '#fff', null);
      c.translate(40, -58);
      c.scale(flash, flash);
      paint(
        c,
        'M-60 -5L-22 -12L-32 -25L-5 -15L8 -27L12 -16L41 -25L25 -7L57 9L23 7L33 34L8 16L-8 46L-13 10L-49 23L-25 3Z',
        '#fff',
        '#ffe463',
        2.5,
      );
      c.restore();
    }
  }

  const painters = new Map(Object.entries({ clapper, trophy, hammer, spring, camera }));
  window.drawTheatreProp = function drawTheatreProp(c, kind, t = 0, count = 1) {
    const draw = painters.get(kind);
    if (!draw) return;
    c.save();
    try {
      c.lineCap = c.lineJoin = 'round';
      draw(c, Math.max(0, t), count);
    } finally {
      c.restore();
    }
  };
})();
