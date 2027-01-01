/* Swatters and the player's hands. Local coordinates are in 1/200 of a head width. */
(() => {
  const ink = '#341912',
    skinLine = '#6f3526';
  const palettes = [
    ['#7f100b', '#ce170e', '#ff3c24', '#ff7762', '#ffd7aa'],
    ['#974111', '#eb8113', '#ffbd16', '#ffdf44', '#fff9c4'],
    ['#054454', '#047989', '#0abac4', '#58f5ec', '#e6ffff'],
  ];
  const heads = [
    'M-96 -69 Q-96 -97 -68 -99 Q0 -103 68 -99 Q96 -97 96 -69 L90 52 Q89 72 67 81 L29 94 Q0 103 -29 94 L-67 81 Q-89 72 -90 52Z',
    'M0 -116 C58 -116 96 -71 96 -12 C96 48 57 112 0 112 C-57 112 -96 48 -96 -12 C-96 -71 -58 -116 0 -116Z',
    'M-96 -33 Q-96 -63 -76 -81 Q-52 -106 0 -106 Q52 -106 76 -81 Q96 -63 96 -33 L92 17 Q90 50 62 71 L22 97 Q0 111 -22 97 L-62 71 Q-90 50 -92 17Z',
  ].map((d) => new Path2D(d));

  const mesh = new Path2D();
  for (let i = -20; i <= 20; i++) {
    mesh.moveTo(-128, i * 14 - 128);
    mesh.lineTo(128, i * 14 + 128);
    mesh.moveTo(-128, i * 14 + 128);
    mesh.lineTo(128, i * 14 - 128);
  }
  const grid = new Path2D();
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 7; i++) {
      grid.roundRect(-74 + i * 22.5, -77 + j * 21.5, 13, 13, 1.7);
    }
  }

  function linear(c, x0, y0, x1, y1, colors) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }

  function draw(c, d, fill, stroke, weight = 2) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
      c.fillStyle = fill;
      c.fill(p, 'evenodd');
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = weight;
      c.stroke(p);
    }
  }

  function spot(c, x, y, rx, ry, fill, angle = 0, edge, weight) {
    const o = new Path2D();
    o.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    draw(c, o, fill, edge, weight);
  }

  function scalePath(p, sx, sy) {
    const scaled = new Path2D();
    scaled.addPath(p, new DOMMatrix().scale(sx, sy));
    return scaled;
  }
  const holes = [grid, scalePath(heads[1], 0.81, 0.83), scalePath(heads[2], 0.87, 0.86)];
  const rims = heads.map((p, i) => {
    const rim = new Path2D(p);
    rim.addPath(holes[i]);
    return rim;
  });
  const rimHighlights = heads.map((p) => scalePath(p, 0.95, 0.95));

  function paddle(c, type, shadow) {
    const p = palettes[type],
      frame = heads[type];
    const face = rims[type];
    if (shadow) {
      draw(c, face, '#37231a');
      if (type) {
        c.clip(holes[type]);
        draw(c, mesh, null, '#37231a', 1.35);
      }
      return;
    }

    // Extruded outer and inner edges.
    c.save();
    c.translate(1.4, 5.2);
    draw(c, face, p[0], ink, 5);
    c.restore();
    draw(c, face, linear(c, -65, -102, 34, 91, [p[3], p[2], p[1]]), p[0], 2.2);
    draw(c, frame, null, ink, 5.2);

    if (type === 0) {
      c.save();
      c.clip(face, 'evenodd');
      c.translate(0, 2.6);
      draw(c, grid, null, '#ff8260', 2.4);
      c.restore();
      draw(c, grid, null, '#b41209', 1.9);
      draw(c, 'M-89 -32L-89 -69Q-89 -91 -66 -92Q-10 -96 49 -93Q-10 -92 -66 -86Q-83 -85 -84 -66Z', p[3]);
      draw(c, 'M-84 -56L-84 -69Q-84 -88 -68 -89L-34 -91', null, '#fff2d5', 4);
      draw(c, 'M-22 -91L-8 -91 M86 -66L85 -50', null, p[4], 3.5);
      draw(c, 'M85 -11L82 48Q81 67 56 75L19 87 Q0 93 -20 87 L-53 76', null, p[0], 4);
      draw(c, 'M-77 63Q-73 69 -50 76L-22 84', null, '#ff7047', 3);
      draw(c, 'M-83 8L-82 28', null, p[4], 3);
    } else {
      c.save();
      c.clip(holes[type]);
      draw(c, frame, type === 1 ? '#c6edff35' : '#5fefec16');
      draw(c, mesh, null, type === 1 ? '#4b4745' : '#175161', type === 1 ? 2.5 : 1.55);
      c.translate(-0.3, -0.55);
      draw(c, mesh, null, type === 1 ? '#e9f6fc' : '#befeff', type === 1 ? 1.3 : 0.78);
      c.restore();
      draw(c, holes[type], null, ink, 3.1);
      draw(c, rimHighlights[type], null, p[3], 3.4);
      if (type === 1) {
        draw(c, 'M-87 -20 C-86 -78 -41 -111 9 -108 M23 -105L33 -102', null, '#fffbd9', 5.3);
        draw(c, 'M52 77Q81 50 86 6', null, p[0], 4);
        draw(c, 'M-82 21Q-78 37 -70 50', null, p[4], 3);
        draw(c, 'M-43 92Q0 109 43 92L21 119Q0 133 -21 119Z', p[0], ink, 3.8);
        draw(c, 'M3 83L-16 108L-3 106L-8 125L17 97L4 100L13 83Z', '#fff87d', ink, 3);
      } else {
        draw(c, 'M-89 -34Q-89 -97 -12 -99M1 -99L15 -98', null, '#fff', 4);
        draw(c, 'M86 14L83 28 M-79 31L-72 45', null, '#cbffff', 4);
        for (const d of [-1, 1]) {
          c.save();
          c.scale(d, 1);
          draw(c, 'M6 91Q61 65 87 24L74 51L89 43Q61 84 13 104Z', p[3], ink, 3);
          draw(c, 'M20 89Q48 79 66 61', null, p[4], 3);
          c.restore();
        }
      }
    }
  }

  function shaft(c, type, tilt, shadow) {
    const p = palettes[type];
    const h = type === 1 ? 12 : type === 2 ? 6.5 : 8;
    const start = (shadow ? [97, 110, 101][type] : [88, 103, 88][type]) * tilt;
    const stem = `M-19 ${start} Q${-h} ${start + 28} ${-h} ${start + 45}
      L-12 222 H12 L${h} ${start + 45} Q${h} ${start + 28} 19 ${start}Z`;
    const handle = 'M-12 196Q-19 198 -19 214L-23 347 Q-25 376 0 376 Q25 376 23 347 L19 214 Q19 198 12 196Z';
    if (shadow) {
      c.fillStyle = '#37231a';
      c.fill(new Path2D(stem + handle));
      return;
    }
    const stemColors = type === 2 ? ['#1a4144', '#dbffff', '#5facae', '#123739'] : [p[2], p[3], p[1], p[0]];
    draw(c, stem, linear(c, -h, 0, h, 0, stemColors), ink, 5);
    draw(c, 'M-3 ' + (start + 37) + 'L-5 177', null, p[4], 2.7);
    const grip =
      type === 0 ? [p[2], p[3], p[2], p[1], p[0]] : ['#403944', '#625559', '#3e3540', '#2e2934', '#231e2b'];
    draw(c, handle, linear(c, -20, 0, 21, 0, grip), ink, 5.2);
    draw(c, 'M-19 214Q0 220 19 214L19 229Q0 234 -19 229Z', p[2], ink, 3);
    draw(c, 'M-14 218L-5 220', null, p[4], 2.7);
    if (type === 1) {
      draw(c, 'M-13 247Q0 240 13 247L13 291Q0 298 -13 291Z', '#191626', p[0], 2);
      spot(c, 0, 254, 5, 4, '#82ff84');
      draw(c, 'M2 262L-9 278H-1L-4 288L9 273H2L6 262Z', p[3]);
    }
    for (let y = type === 1 ? 304 : 249; y < 338; y += 14) {
      draw(c, 'M-14 ' + y + 'q14 5 28 0', null, p[0], 3.3);
      draw(c, 'M-14 ' + (y + 3) + 'q8 2 16 2', null, p[3], 1.7);
    }
    draw(c, 'M-13 244L-15 290', null, type === 0 ? p[4] : '#ab9282', 2.1);
    spot(c, 0, 355, 9, 9, ink, 0, p[3], 3);
    spot(c, 0, 357, 6.3, 5.7, '#ffce84');
  }

  function hand(c) {
    // Right hand wrapped around the handle. The thumb crosses the curled fingers.
    const base = linear(c, 6, 254, 111, 344, ['#ffdb9d', '#ffb071', '#eb8352']);
    draw(
      c,
      'M-19 252Q-9 229 23 239Q44 238 60 258Q82 282 86 311Q89 327 105 347Q213 469 1780 2400L1430 2400Q88 415 58 388L27 360Q7 352 -17 343Z',
      base,
      ink,
      5,
    );
    draw(c, 'M-15 328Q38 340 68 364Q90 382 193 548L1430 2392Q90 414 60 388L27 357Q3 351 -13 341Z', '#d96640');
    draw(c, 'M69 281Q76 295 77 310Q81 329 98 349L172 444Q109 378 89 352Q65 324 69 281Z', '#ffc98a');
    draw(c, 'M35 340Q48 348 54 360 M76 319Q73 329 77 338', null, skinLine, 2.1);
    const fingers = [
      'M8 316Q-29 309 -34 326Q-37 339 -17 345Q-4 348 12 345Q25 344 24 333Q25 318 8 316Z',
      'M7 291Q-29 278 -40 297Q-47 316 -22 321L6 324Q23 324 23 310Q22 297 7 291Z',
      'M6 265Q-33 253 -43 270Q-51 288 -29 295L2 299Q21 298 22 284Q21 271 6 265Z',
      'M9 239Q-31 226 -41 245Q-49 263 -25 269L5 272Q26 272 25 257Q25 245 9 239Z',
    ];
    fingers.forEach((d, i) => {
      const y = [313, 288, 262, 235][i];
      draw(c, d, linear(c, 0, y, -7, y + 35, ['#ffe0a5', '#ffaf74', '#df7045']), ink, 4.4);
      spot(c, -21, y + 9, 9, 3.2, '#fff0c1', -0.13);
    });
    draw(
      c,
      'M50 312Q33 302 27 285Q18 266 5 260Q-22 255 -21 239Q-20 223 -1 222Q26 222 46 239Q58 249 66 265',
      base,
      ink,
      4.6,
    );
    draw(c, 'M39 299Q29 288 27 276Q22 264 11 259Q1 255 -10 253Q5 254 13 252Q28 262 32 279Z', '#e98753');
    draw(c, 'M-15 237Q-14 226 -3 227L8 230Q13 241 5 248L-8 246Q-15 245 -15 237Z', '#ffd4ae', '#b45e42', 2);
    draw(c, 'M-10 234Q-8 229 1 232', null, '#fff3cf', 2.6);
    draw(c, 'M28 247Q33 246 36 241M34 252L39 249M43 302Q45 312 38 320', null, '#a14c30', 2.3);
    draw(c, 'M20 232Q35 235 45 245', null, '#ffe7ad', 3.8);
  }

  window.drawSwatter = function (
    c,
    { x, y, width, type = 0, angle = 0, tilt = 1, grip = false, shadow = false },
  ) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.translate(x, y);
    c.rotate(angle);
    c.scale(width / 200, width / 200);
    if (shadow) c.globalAlpha *= 0.24;
    shaft(c, type, tilt, shadow);
    if (grip && !shadow) hand(c);
    c.scale(1, tilt);
    paddle(c, type, shadow);
    c.restore();
  };

  window.drawArm = function (c, { x, y, width, bites = 0 }) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.28);
    c.scale(width / 200, width / 200);
    c.lineJoin = c.lineCap = 'round';
    // Left wrist and the back of a loosely curled hand.
    const surface = linear(c, 0, -111, 0, 109, ['#fff0bd', '#ffdda1', '#ffc283', '#ffad6f', '#e67d4d']);
    const shape =
      'M-520 -124 Q-225 -124 94 -83Q151 -75 179 -88Q221 -109 257 -115 Q309 -124 332 -108Q375 -96 405 -69Q426 -52 418 -30Q438 -13 425 10Q444 34 424 50Q434 80 399 88L366 91Q346 95 332 86Q309 108 269 112Q232 118 195 98Q155 78 119 81Q-238 130 -520 133Z';
    draw(c, shape, surface, ink, 6);
    draw(
      c,
      'M-284 91Q-87 80 83 64Q183 51 221 80Q254 99 279 96Q311 96 332 70Q348 82 394 77Q421 73 422 60Q428 78 400 85L361 89Q344 92 332 82Q308 105 269 109Q232 115 195 95Q155 75 119 78L-284 120Z',
      '#e98a56',
    );
    draw(
      c,
      'M415 -32Q406 -36 392 -33M424 8Q406 2 393 5M420 50Q407 46 393 49M333 84Q343 63 357 53M205 51Q218 68 236 74M173 58Q178 68 186 73',
      null,
      skinLine,
      3.3,
    );
    draw(c, 'M329 75Q313 80 301 97Q320 93 329 75Z', '#cf6743');
    draw(c, 'M227 -87Q275 -107 305 -99M315 -97L325 -94M-241 -84Q-136 -88 -87 -82', null, '#fff4c3', 8);
    draw(c, 'M167 -57Q210 -72 236 -72M189 -19Q226 -27 259 -23M221 26L274 29', null, '#e69254', 3.1);
    draw(c, 'M384 -65Q398 -61 407 -51M399 -20Q411 -21 416 -14M403 17L412 22', null, '#fff1b7', 5);
    draw(c, 'M-4200 -208L-344 -149Q-277 0 -344 149L-4200 204Z', '#478ac3', ink, 6);
    draw(
      c,
      'M-359 -148Q-319 -156 -286 -129Q-245 -31 -274 97Q-288 137 -323 148L-379 145Q-322 -1 -359 -148Z',
      linear(c, -340, -147, -340, 147, ['#f7fcff', '#a1d7f7', '#5389b1']),
      ink,
      5.5,
    );
    draw(c, 'M-312 -121Q-264 -7 -308 121', null, '#4a7aa0', 4.2);
    draw(c, 'M-335 -132Q-318 -105 -317 -82', null, '#fff', 6.5);
    // Keep the fresh landing spot clear of earlier bites.
    const sites = [
      [-118, 26],
      [99, -19],
      [-186, -55],
      [52, 49],
      [-64, -59],
      [170, 24],
      [-210, 54],
      [18, -58],
    ];
    for (let i = 0; i < Math.min(bites, sites.length); i++) {
      const [u, v] = sites[i];
      const g = c.createRadialGradient(u, v, 7, u, v, 39);
      g.addColorStop(0, '#f94e48cf');
      g.addColorStop(1, '#ff746100');
      spot(c, u, v, 42, 37, g);
      spot(c, u, v, 15, 12, '#ff8e70', -0.14, '#d45439', 2.6);
      spot(c, u, v, 3.5, 3.5, '#c94e36');
      spot(c, u - 5, v - 6, 4.5, 2.1, '#ffd7b7', -0.35);
    }
    c.restore();
  };
})();
