(() => {
  'use strict';

  const temporary = new Map();
  const key = (kind, difficulty) => 'swat.records.v1.' + kind + '.' + difficulty;
  const validBoard = (kind, difficulty) =>
    (kind === 'fly' || kind === 'mosquito') && (difficulty === 'easy' || difficulty === 'normal');
  const compare = (a, b) => b.stats.score - a.stats.score || a.date - b.date;
  const clean = (s) =>
    typeof s === 'string' ? s.replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/g, '').trim() : '';
  function snapshot(r) {
    if (
      !r ||
      !validBoard(r.kind, r.difficulty) ||
      !Number.isSafeInteger(r.date) ||
      !Number.isSafeInteger(r.stats?.score) ||
      r.stats.score < 0
    )
      return null;
    const stats = Object.fromEntries(
      Object.entries(r.stats).filter(([k, n]) => /^[a-z]+$/i.test(k) && Number.isSafeInteger(n) && n >= 0),
    );
    return {
      name: clean(r.name) || '匿名玩家',
      kind: r.kind,
      difficulty: r.difficulty,
      date: r.date,
      level: Number.isInteger(r.level) && r.level >= 1 && r.level <= 10 ? r.level : 1,
      personality: clean(r.personality),
      stats,
    };
  }

  function list(kind, difficulty) {
    if (!validBoard(kind, difficulty)) return [];
    const k = key(kind, difficulty);
    try {
      const saved = JSON.parse(temporary.get(k) ?? localStorage.getItem(k) ?? '[]');
      if (!Array.isArray(saved)) return [];
      return saved
        .map(snapshot)
        .filter((r) => r && r.kind === kind && r.difficulty === difficulty)
        .sort(compare)
        .slice(0, 10);
    } catch {
      // Storage access can throw in private sessions or for file: pages.
      return [];
    }
  }

  function add(record) {
    const r = snapshot(record);
    if (!r) return 0;
    const k = key(r.kind, r.difficulty);
    const rows = list(r.kind, r.difficulty);
    const existing = rows.findIndex(
      (s) => s.date === r.date && s.name === r.name && s.stats.score === r.stats.score,
    );
    if (existing !== -1) return existing + 1;
    rows.push(r);
    rows.sort(compare);
    const rank = rows.indexOf(r) + 1;
    if (rank > 10) return 0;
    const json = JSON.stringify(rows.slice(0, 10));
    try {
      localStorage.setItem(k, json);
      temporary.delete(k);
    } catch {
      temporary.set(k, json);
    }
    return rank;
  }

  const mode = (r) => (r.kind === 'fly' ? '苍蝇' : '蚊子');
  const difficultyName = (r) => (r.difficulty === 'easy' ? '新手' : '正常');
  const opponent = (r) => (r.personality ? r.personality + mode(r) : mode(r) + '模式');
  function caption(record) {
    const r = snapshot(record);
    const s = r.stats;
    const challenge = s.taunts ? `被嘲讽了${s.taunts}次，你能比我少吗？` : '一次都没被嘲讽！轮到你了。';
    const duel =
      r.difficulty === 'normal' && s.rival !== undefined ? `我和飞虫的比分是 ${s.hits} ∶ ${s.rival}。\n` : '';
    return `《拍死它！》${opponent(r)}（${difficultyName(r)}）\n${r.name} 拿下 ${s.score} 分，拍中 ${s.hits || 0} 只，最高 ${s.best || 0} 连击。\n${duel}${challenge}`;
  }

  // Check logo exportability without tainting the final poster when running from file:.
  async function titleArt() {
    try {
      const image = document.getElementById('title');
      if (!image.complete) await image.decode();
      const sample = document.createElement('canvas');
      sample.width = sample.height = 1;
      const c = sample.getContext('2d');
      c.drawImage(image, 0, 0, 1, 1);
      c.getImageData(0, 0, 1, 1);
      return image;
    } catch {
      return null;
    }
  }

  const ink = '#36180e';
  const face = 'Hero, "PingFang SC", "Noto Sans CJK SC", sans-serif';
  const numberFace = 'Digits, "Arial Black", sans-serif';

  function paint(ctx, shape, fill, outline, stroke = 6) {
    const path = typeof shape === 'string' ? new Path2D(shape) : shape;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = stroke;
      ctx.stroke(path);
    }
  }
  function gradient(ctx, top, bottom, colors) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function pill(ctx, x, y, w, h, radius, fill, outline, stroke) {
    const path = new Path2D();
    path.roundRect(x, y, w, h, radius);
    paint(ctx, path, fill, outline, stroke);
  }

  // Center the actual ink bounds, including nicknames containing emoji or mixed scripts.
  function label(c, text, x, y, size, maxWidth, fill = ink, numeric = false, outline = null, thickness = 0) {
    const family = numeric ? numberFace : face;
    c.font = '900 ' + size + 'px ' + family;
    if (c.measureText(text).width > maxWidth) {
      size *= maxWidth / c.measureText(text).width;
      c.font = '900 ' + size + 'px ' + family;
    }
    const box = c.measureText(text);
    const baseline = y + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
    if (outline) {
      c.lineWidth = thickness;
      c.strokeStyle = outline;
      c.strokeText(text, x, baseline);
    }
    c.fillStyle = fill;
    c.fillText(text, x, baseline);
  }

  function spark(c, x, y, radius, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(radius / 25, radius / 25);
    paint(c, 'M0 -29 Q5 -4 23 0 Q5 4 0 29 Q-4 5 -23 0 Q-4 -5 0 -29Z', '#fffddf', ink, 4);
    c.restore();
  }

  function background(c) {
    c.fillStyle = gradient(c, 0, 1280, ['#fff678', '#ffba12', '#ff7130']);
    c.fillRect(0, 0, 960, 1280);
    c.save();
    c.translate(480, 560);
    for (let i = 0; i < 24; i++) {
      paint(c, 'M0 0L-6 -1070L122 -1070Z', '#fff8ba65');
      c.rotate(Math.PI / 12);
    }
    c.restore();
    const dots = new Path2D();
    for (let y = 0; y < 1280; y += 22) {
      for (let x = y % 44 ? 11 : 0; x < 960; x += 22) {
        const distance = Math.hypot((x - 480) * 1.3, y - 560);
        const radius = Math.min(6, (distance - 395) / 70);
        if (radius <= 0) continue;
        dots.moveTo(x + radius, y);
        dots.arc(x, y, radius, 0, 2 * Math.PI);
      }
    }
    paint(c, dots, '#e346132a');
    spark(c, 101, 172, 26, -0.14);
    spark(c, 162, 94, 13, 0.24);
    spark(c, 837, 86, 18, 0.13);
    spark(c, 866, 224, 33, 0.21);
  }

  function trophy(c, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.14);
    c.scale(0.85, 0.85);
    const gold = gradient(c, -65, 50, ['#fff565', '#ffc10c', '#df5907']);
    const orange = '#b95713';
    paint(c, 'M-40 -44H-77Q-74 15 -26 10 M40 -44H77Q74 15 26 10', null, ink, 21);
    paint(c, 'M-40 -44H-77Q-74 15 -26 10 M40 -44H77Q74 15 26 10', null, '#ffbf10', 9);
    paint(c, 'M-11 21L-16 52L-39 61V74H39V61L16 52L11 21Z', gold, ink, 7);
    paint(c, 'M-54 -62H54 Q50 27 0 33Q-50 27 -54 -62Z', gold, ink, 7);
    paint(c, 'M-42 -40Q-38 -5 -20 6', null, '#fffbbe', 6);
    pill(c, -60, -74, 120, 19, 8, '#ffdc26', ink, 7);
    pill(c, -48, 66, 96, 19, 6, orange, ink, 7);
    pill(c, -20, 69, 40, 11, 3, '#ffe137');
    paint(c, 'M0 -40L9 -23L29 -20L15 -6L18 14L0 4L-18 14L-15 -6L-29 -20L-9 -23Z', '#fffbcc', orange, 4);
    paint(c, 'M-48 -65H-15', null, '#fff', 5);
    c.restore();
  }

  function ribbon(c) {
    for (const i of [1, -1]) {
      c.save();
      c.translate(480, 0);
      c.scale(i, 1);
      paint(c, 'M235 340L340 327L317 379L345 428L217 440L217 389Z', '#db3016', ink, 7);
      paint(c, 'M217 440L276 404L217 385Z', '#862109', ink, 6);
      c.restore();
    }
    paint(
      c,
      'M202 313 Q480 291 758 313L758 407 Q480 422 202 407Z',
      gradient(c, 310, 415, ['#ff7044', '#fa3514', '#e42513']),
      ink,
      8,
    );
    paint(c, 'M217 325Q480 303 743 325', null, '#ffcc9a', 4);
    label(c, '本局战绩', 480, 361, 53, 498, '#fffced', false, '#9e210b', 8);
    for (const x of [302, 658]) {
      c.save();
      c.translate(x, 364);
      paint(c, 'M0 -26L8 -9L27 -6L13 7L17 24L0 16L-17 24L-13 7L-27 -6L-8 -9Z', '#ffe73e', '#94251b', 5);
      c.restore();
    }
  }

  function score(c, n) {
    const digits = String(n);
    c.font = '900 172px ' + numberFace;
    const w = Math.min(466, c.measureText(digits).width);
    trophy(c, 480 - w / 2 - 61, 572);
    const x = 514;
    const gold = gradient(c, 523, 636, ['#fff685', '#ffcb11', '#ff8310']);
    label(c, digits, x, 586, 172, 466, ink, true, ink, 19);
    label(c, digits, x, 574, 172, 466, gold, true, ink, 15);
    label(c, '分', x + w / 2 + 52, 605, 56, 68);
  }

  function statistics(c, r) {
    const s = r.stats;
    const cells = [
      ['出拍次数', s.shots],
      ['拍中次数', s.hits],
      ['最高连击', s.best],
      r.difficulty === 'normal'
        ? ['诱招成功', s.created]
        : ['命中率', (s.shots ? Math.round((100 * (s.hits || 0)) / s.shots) : 0) + '%'],
      ['看穿假死', s.reads],
      r.kind === 'mosquito' ? ['打断叮咬', s.interrupts] : ['擦边次数', s.grazes],
    ];
    c.save();
    c.setLineDash([9, 13]);
    paint(c, 'M130 775H830M361 815V1036M599 815V1036', null, '#dcb578', 3.5);
    c.restore();
    cells.forEach(([title, n], i) => {
      const x = 480 + ((i % 3) - 1) * 238;
      const y = i < 3 ? 838 : 969;
      label(c, n || 0, x, y, 69, 194, i === 2 ? '#e9431d' : ink, true);
      label(c, title, x, y + 53, 30, 188, '#854324');
    });
  }

  function taunt(c, r) {
    const n = r.stats.taunts;
    const text = n ? `被我嘲讽了 ${n} 次！` : r.stats.hits ? '一次都没嘲讽到你…' : '你也在装死吗？';
    c.save();
    c.translate(340, 1163);
    c.rotate(-0.05);
    paint(
      c,
      'M-203 -62H207Q270 -62 270 -6L300 24L261 22Q251 62 204 62H-203Q-267 62 -267 0Q-267 -62 -203 -62Z',
      '#fffefd',
      ink,
      7,
    );
    label(c, text, 0, 0, 46, 465);
    c.restore();
    const sticker = document.createElement('canvas');
    sticker.width = sticker.height = 300;
    const art = sticker.getContext('2d');
    const actor = {
      kind: r.kind,
      pose: 'taunt',
      t: 0.29,
      size: r.kind === 'fly' ? 232 : 252,
      progress: 0.5,
      facing: -1,
      level: r.level,
    };
    window.drawBug(art, { ...actor, x: 150, y: 150 });
    art.globalCompositeOperation = 'source-in';
    art.fillStyle = '#fff';
    art.fillRect(0, 0, 300, 300);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      c.drawImage(sticker, 618 + Math.cos(a) * 6, 1014 + Math.sin(a) * 6);
    }
    window.drawBug(c, { ...actor, x: 768, y: 1164 });
    spark(c, 898, 1223, 17, 0.25);
  }

  async function poster(record) {
    const r = snapshot(record);
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 1280;
    const c = canvas.getContext('2d');
    const title = await titleArt();
    if (document.fonts) {
      await Promise.allSettled([
        document.fonts.load('900 60px Hero', '拍'),
        document.fonts.load('900 172px Digits', '8'),
      ]);
    }
    c.lineJoin = c.lineCap = 'round';
    c.textAlign = 'center';
    c.imageSmoothingQuality = 'high';
    background(c);
    if (title) {
      const w = Math.min(590, (242 * title.naturalWidth) / title.naturalHeight);
      const h = (w * title.naturalHeight) / title.naturalWidth;
      c.save();
      c.translate(480, 154);
      c.rotate(-0.025);
      c.shadowColor = '#7d351569';
      c.shadowOffsetY = 9;
      c.drawImage(title, -w / 2, -h / 2, w, h);
      c.restore();
    } else {
      label(c, '拍死它！', 485, 124, 126, 720, '#fff6cf', false, ink, 24);
      label(c, '嗡嗡大作战', 480, 242, 52, 620, '#fffdf1', false, '#eb3c15', 18);
    }
    pill(c, 71, 367, 818, 759, 58, '#c77024', ink, 10);
    pill(c, 71, 350, 818, 759, 58, gradient(c, 350, 1109, ['#fff2bc', '#fffcec', '#fff5d0']), ink, 10);
    pill(c, 89, 368, 782, 723, 42, null, '#edc477', 3);
    ribbon(c);
    const duel =
      r.difficulty === 'normal' && r.stats.rival !== undefined
        ? ` · ${r.stats.hits} ∶ ${r.stats.rival} 飞虫`
        : '';
    label(c, r.name + duel, 480, 464, 40, 676);
    score(c, r.stats.score);
    pill(c, 219, 676, 522, 68, 34, ink);
    label(c, `${opponent(r)}  ·  ${difficultyName(r)}  ·  第 ${r.level} 关`, 480, 710, 32, 468, '#fff6cb');
    statistics(c, r);
    taunt(c, r);
    return canvas;
  }

  window.SwatRecords = { add, list, poster, caption };
})();
