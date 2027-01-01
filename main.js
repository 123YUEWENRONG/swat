'use strict';
const $ = (selector) => document.querySelector(selector),
  $$ = (selector) => Array.from(document.querySelectorAll(selector));
const icons = {
  trophy:
    '<path d="M9 12H3Q3 27 16 28M39 12h6q0 15-13 16" fill="#ffc21a" stroke-width="3.9"/><path fill="#ec881a" d="M21 27h6l1 8 7 2v5H13v-5l7-2Z"/><rect x="11" y="38" width="26" height="6" rx="2" fill="#b65a21"/><path d="M9 6H39Q39 31 24 32Q9 31 9 6" fill="#ffbf13"/><path d="M10 6h24q-1 18-13 21Q12 26 10 6" fill="#ffdf34" stroke="none"/><path d="m24 10 2.8 5 5.6 1-4 4 .8 5.5-5.2-2.6-5.2 2.6.8-5.5-4-4 5.6-1Z" fill="#fff8c6" stroke="#e1830c" stroke-width="1.6"/><rect x="7" y="4" width="34" height="5" rx="2.5" fill="#ffdf35"/><path d="M13 6h8" stroke="white" stroke-width="2"/>',
  star: '<path fill="#ffcb18" d="M22 4q2-3 4 0l6.1 11 12 2q3 1 1 4l-9 9 1.8 12q0 3-3 2L24 38l-11 6q-3 1-3-2l1.8-12-9-9q-2-3 1-4l12-2Z"/><path d="m23 11-4 8-8 1.5" stroke="white" fill="none" stroke-width="3"/>',
  volume:
    '<path fill="currentColor" d="M5 17h7L24 7q2-1 2 2v30q0 3-2 2L12 31H5Q3 31 3 29V19q0-2 2-2Z"/><path d="M33 16q7 8 0 16M39 10q12 14 0 28" stroke-width="4.6" fill="none"/>',
  mute: '<path fill="currentColor" d="M5 17h7L24 7q2-1 2 2v30q0 3-2 2L12 31H5Q3 31 3 29V19q0-2 2-2Z"/><path d="m33 18 11 12m0-12L33 30" stroke-width="4.5"/>',
  settings:
    '<path fill="currentColor" fill-rule="evenodd" d="M20 3h8l1.6 5.6 4 1.6 5-2.8 5.4 6-3.5 5 1.3 3.4L46 23v6l-5.2 1.6-1.6 3.4 2 5-5 4-5-3-3.2 1.3L26.6 46h-7l-1.5-5.4-3.5-1.8-4.8 2.3-5-5.4 3.1-5-1.2-3.2L2 26v-7l5.4-1.5L9 14l-2.5-5 6-4 4.3 3L19 7Z M32.7 24a8.7 8.7 0 1 0-17.4 0 8.7 8.7 0 0 0 17.4 0" stroke-width="1.2"/>',
  play: '<path d="M7 6Q7 0 13 3L43 21Q47 24 43 27L13 45Q7 48 7 42Z" fill="currentColor" stroke-width="4"/>',
  pause:
    '<g fill="currentColor"><rect x="9" y="7" width="10" height="34" rx="3"/><rect x="29" y="7" width="10" height="34" rx="3"/></g>',
  check:
    '<circle cx="24" cy="24" r="22" fill="#47c76e" stroke-width="4.5"/><path d="m13.7 24 7.4 7.4 13.7-15" fill="none" stroke="white" stroke-width="6"/>',
  book: '<path d="M3 10Q12 7 24 15Q36 7 45 10v32Q36 40 24 45Q12 40 3 42Z" fill="#3b96dd"/><path d="M6 6Q16 5 24 12Q32 5 42 6L42 36Q32 35 24 41Q16 35 6 36Z" fill="#fff8da" stroke-width="2.6"/><path d="M24 12V40" stroke-width="2"/><path d="M11 15l8 2M11 21l8 2M11 27l6 1M29 22l8-2M29 28l8-2" fill="none" stroke="#925c36" stroke-width="2.4"/><path d="M30 9v10l4-4 3 2V7Z" fill="#ff4525" stroke-width="1.7"/>',
  close: '<path d="m10 10 28 28M10 38l28-28" fill="none" stroke-width="8"/>',
  clock:
    '<rect x="18" y="2" width="12" height="7" rx="2" fill="#fc593d"/><circle cx="24" cy="27" r="18.8" fill="#ffbd1c"/><circle cx="24" cy="27" r="14.4" fill="#fffde9" stroke-width="1.6"/><path d="m24 17 0 11 7 4" fill="none" stroke-width="3.6"/>',
};
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 48 48" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' +
  icons[name] +
  '</svg>';
function swatch(canvas, type) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    s = w * 0.429;
  c.clearRect(0, 0, w, w);
  drawSwatter(c, {
    x: w * 0.5 + s * 0.28,
    y: w * 0.5 - s * 0.5,
    width: s,
    type,
    angle: 0.68,
    tilt: 1,
    grip: false,
    shadow: false,
  });
}
function actor(c, kind, pose = 'icon', t = 0, level = 1) {
  const w = c.width,
    h = c.height,
    ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  drawBug(ctx, { x: w / 2, y: h * 0.53, size: w, t, kind, pose, level, progress: 0.4, facing: -1 });
}
const audio = new BugAudio(),
  sheet = $('#sheet'),
  veil = $('#veil'),
  canvas = $('#world');
let view = 'home',
  modal = '',
  game = null,
  prevFocus,
  levelUntil = 0,
  stamp = 0,
  resultsAt = 0,
  high = false;
const prefs = {
  muted: false,
  fx: 0.84,
  buzz: 0.65,
  assist: true,
  bubbles: true,
  vibrate: true,
  kind: 'mosquito',
  type: 0,
  mosquito: 0,
  fly: 0,
};
try {
  const stored = JSON.parse(localStorage.getItem('swat.games.v1'));
  if (stored) Object.assign(prefs, stored);
} catch {}
function persist() {
  audio.set(prefs);
  try {
    localStorage.setItem('swat.games.v1', JSON.stringify(prefs));
  } catch {}
}
function sync() {
  $$('.sound').forEach((el) => {
    el.innerHTML = icon(prefs.muted ? 'mute' : 'volume');
    el.setAttribute('aria-label', prefs.muted ? '开启声音' : '静音');
    el.title = el.getAttribute('aria-label');
  });
  $('#record').textContent = prefs[prefs.kind];
  $$('.mode').forEach((el) => el.setAttribute('aria-pressed', el.dataset.action === prefs.kind));
  for (const id of ['#equipped', '#weapon']) swatch($(id), prefs.type);
  persist();
}
$$('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
$$('[data-bug]').forEach((el) => actor(el, el.dataset.bug));
sync();
const actionButton = (act, label, style = 'cream') =>
  '<button class="' + style + '" data-action="' + act + '">' + label + '</button>';
const toggle = (id, label) =>
  '<div class="setting">' +
  label +
  '<button aria-label="' +
  label +
  '" class="switch" data-action="toggle" data-key="' +
  id +
  '" role="switch" aria-checked="' +
  !!prefs[id] +
  '"></button></div>';
const slider = (id, label) =>
  '<label class="setting">' +
  label +
  '<input type="range" min="0" max="100" value="' +
  Math.round(prefs[id] * 100) +
  '" data-key="' +
  id +
  '"><span>' +
  Math.round(prefs[id] * 100) +
  '</span></label>';
const tip = (name, title, body) =>
  '<div class="tip"><canvas width="230" height="196" data-pose="' +
  name +
  '"></canvas><div>' +
  title +
  '<p>' +
  body +
  '</p></div></div>';
const titles = {
  settings: '游戏设置',
  gear: '拍子选择',
  help: '玩法说明',
  pause: '暂停一下',
  result: '本局战绩',
};
function contents(name) {
  if (name === 'settings')
    return (
      slider('buzz', '嗡鸣音量') +
      slider('fx', '动作音量') +
      toggle('muted', '全部静音') +
      toggle('bubbles', '嘲讽气泡') +
      toggle('assist', '触屏辅助吸附') +
      toggle('vibrate', '触屏振动') +
      actionButton('close', '完成', 'gold')
    );
  if (name === 'gear')
    return (
      rackets
        .map(
          (r, i) =>
            '<button class="choice cream" data-action="equip" data-id="' +
            i +
            '" aria-pressed="' +
            (prefs.type === i) +
            '"><canvas width="200" height="200"></canvas><div><b>' +
            r.name +
            '</b><span>' +
            r.desc +
            ' · ' +
            Math.round(r.delay * 1000) +
            ' 毫秒</span></div><i>' +
            icon('check') +
            '</i></button>',
        )
        .join('') + actionButton('close', '选好了', 'gold')
    );
  if (name === 'help')
    return (
      tip(
        'stop',
        '等黄色光圈出现再拍',
        '移动鼠标瞄准，点击出拍。手机上轻点，或拖动拍影后松手。追着飞虫拍只会拍空。',
      ) +
      tip(
        'fake',
        '装死时忍住，睁眼再拍',
        '看穿假死加 50 分。被骗会多冷却 0.2 秒，连续被嘲讽 3 次后，它会更早睁眼。',
      ) +
      tip(
        prefs.kind === 'mosquito' ? 'bite' : 'groom',
        prefs.kind === 'mosquito' ? '别让它叮到手臂' : '盯紧它搓手的瞬间',
        prefs.kind === 'mosquito'
          ? '打断叮咬加 75 分，被叮一次扣 3 秒。听见「叮」就准备出拍。'
          : '苍蝇会搓手、假死、折返，还会贴耳挑衅。注意它刚停下来的那一刻。',
      ) +
      tip(
        'taunt',
        '120 秒挑战，连续拍中翻倍',
        '每拍中 3 只升一关，共 10 关。3 秒内连拍得分依次为 120、150、200，最高 2 倍。',
      ) +
      actionButton('close', '知道了', 'gold')
    );
  if (name === 'pause')
    return (
      '<div class="sheet-buttons">' +
      actionButton('resume', '继续游戏', 'gold') +
      actionButton('gear', '切换拍子') +
      actionButton('settings', '游戏设置') +
      actionButton('start', '重新开始') +
      actionButton('home', '返回主菜单') +
      '</div>'
    );
  if (name === 'result') {
    const s = game.stats;
    let stats = [
      ['最高连击', s.best],
      ['出拍次数', s.shots],
      ['成功拍中', s.hits],
      ['被嘲讽', s.taunts],
      ['看穿假死', s.reads],
      ['擦边次数', s.grazes],
    ];
    if (game.kind === 'mosquito') stats.push(['打断叮咬', s.interrupts], ['被叮包数', s.bites]);
    return (
      '<small>' +
      (high ? '刷新纪录！ · ' : '') +
      (game.kind === 'fly' ? '苍蝇' : '蚊子') +
      '模式 · 第 ' +
      game.level +
      ' 关</small><div class="total num">' +
      s.score +
      '</div><div class="stats">' +
      stats.map(([label, value]) => '<div>' + label + '<b class="num">' + value + '</b></div>').join('') +
      '</div><div class="report"><canvas id="tease" width="300" height="260"></canvas><span>被假死骗了 ' +
      s.fooled +
      ' 次，拍空 ' +
      (s.shots - s.hits - s.grazes) +
      ' 次！</span></div><div class="actions">' +
      actionButton('home', '主菜单') +
      actionButton('start', '再来一局', 'gold') +
      '</div>'
    );
  }
}
function dialog(name) {
  if (!modal) prevFocus = document.activeElement;
  modal = name;
  veil.hidden = false;
  sheet.className = name;
  sheet.innerHTML =
    '<h2 id="dialogTitle">' +
    titles[name] +
    '</h2>' +
    (name === 'result' ? '' : actionButton('close', icon('close'), 'cream close')) +
    contents(name);
  sheet.querySelector('.close')?.setAttribute('aria-label', '关闭');
  $$('.choice canvas').forEach((c, i) => swatch(c, i));
  $$('[data-pose]').forEach((c) => actor(c, prefs.kind, c.dataset.pose, 0.77));
  $('#home').inert = true;
  $('#hud').inert = true;
  sheet.focus({ preventScroll: true });
  sheet.scrollTop = 0;
  audio.update({ state: 'silent' });
}
function hide() {
  veil.hidden = true;
  modal = '';
  sheet.innerHTML = '';
  $('#home').inert = false;
  $('#hud').inert = false;
  if (prevFocus?.isConnected) prevFocus.focus({ preventScroll: true });
  prevFocus = null;
}
function closeModal() {
  if (view === 'result') {
    menu();
    return;
  }
  if (view === 'play' && modal !== 'pause') {
    dialog('pause');
    return;
  }
  hide();
}
function menu() {
  view = 'home';
  game = null;
  hide();
  sync();
  $('#game').classList.remove('playing');
  $('#home').hidden = false;
  $('#hud').hidden = true;
  art.clear();
  audio.update({ state: 'silent' });
}
function nextLevel() {
  levelUntil = game.elapsed + 1.45;
  $('#level').textContent = '第 ' + game.level + ' 关  ·  ' + variants[game.level - 1];
}
function effects(name, data) {
  if (name === 'sound') audio.play(data);
  if (name === 'level') nextLevel();
  if (name === 'impact') {
    art.impact(game, data);
    if (prefs.vibrate && art.touch && navigator.vibrate)
      navigator.vibrate(data.outcome === 'hit' ? [30, 18, 35] : 20);
  }
  if (name === 'bite') art.hurt = 1;
}
function start() {
  hide();
  view = 'play';
  $('#game').classList.add('playing');
  $('#home').hidden = true;
  $('#hud').hidden = false;
  game = new Battle(prefs.kind, prefs.type, effects);
  game.resize(innerWidth, innerHeight);
  art.clear();
  nextLevel();
  audio.play('start');
  refreshHud();
}
function end() {
  view = 'result';
  resultsAt = performance.now();
  high = game.stats.score > prefs[game.kind];
  if (high) {
    prefs[game.kind] = game.stats.score;
    persist();
  }
  $('#hud').hidden = true;
  $('#game').classList.remove('playing');
  audio.play('end');
  dialog('result');
}
const art = new Stage(canvas, $('#room'));
function refreshHud() {
  const g = game,
    a = g.shot,
    seconds = Math.ceil(g.time);
  $('#points').textContent = g.stats.score;
  $('#clock').textContent =
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  $('.time').classList.toggle('danger', seconds <= 10);
  $('#stage').textContent = '第 ' + g.level + ' 关';
  $('#streak').hidden = g.combo < 2;
  if (g.combo > 1) {
    $('#streak strong').textContent =
      g.combo + ' 连击 ×' + (g.combo === 2 ? '1.2' : g.combo === 3 ? '1.5' : '2');
    $('#streak i').style.transform = 'scaleX(' + g.remainingCombo / 3 + ')';
  }
  $('#hint').hidden = !g.guidance;
  $('#hint').textContent = g.guidance;
  $('#hint').style.color = g.open ? '#ffe244' : '';
  $('#hint').classList.toggle('above', g.y > 0.73);
  $('#feedback').hidden = !g.feedback;
  $('#feedback').textContent = g.feedback || '';
  $('#level').hidden = !!g.feedback || g.elapsed > levelUntil;
  $('#coolword').textContent = a ? (a.landed ? '冷却中' : '出拍！') : '就绪';
  $('#coolbar').style.transform = 'scaleX(' + (a ? clamp((a.age - a.delay) / a.cooldown) : 1) + ')';
  $('#coolbar').style.background = a ? '#ffae23' : '';
}
let pointer = null;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const act = b.dataset.action;
  audio.unlock();
  if (act !== 'start' && act !== 'sound') audio.play('click');
  switch (act) {
    case 'sound':
      prefs.muted = !prefs.muted;
      sync();
      audio.play('click');
      break;
    case 'settings':
    case 'gear':
    case 'help':
    case 'pause':
      dialog(act);
      break;
    case 'mosquito':
    case 'fly':
      prefs.kind = act;
      sync();
      break;
    case 'equip':
      prefs.type = Number(b.dataset.id);
      sync();
      if (view === 'play') {
        game.type = prefs.type;
        game.gear = rackets[prefs.type];
      }
      $$('.choice').forEach((el) => el.setAttribute('aria-pressed', el === b));
      if (prefs.type === 1) audio.play('electric');
      else audio.play('swing');
      break;
    case 'toggle': {
      const key = b.dataset.key;
      prefs[key] = !prefs[key];
      sync();
      b.setAttribute('aria-checked', prefs[key]);
      break;
    }
    case 'resume':
    case 'close':
      closeModal();
      break;
    case 'start':
      start();
      break;
    case 'home':
      menu();
      break;
  }
});
sheet.addEventListener('input', (e) => {
  if (e.target.type !== 'range') return;
  prefs[e.target.dataset.key] = e.target.value / 100;
  e.target.nextElementSibling.textContent = e.target.value;
  persist();
});
sheet.addEventListener('change', (e) => audio.play(e.target.dataset.key === 'buzz' ? 'graze' : 'slap'));
veil.addEventListener('click', (e) => {
  if (e.target === veil && modal !== 'result') closeModal();
});
function aim(e) {
  art.touch = e.pointerType === 'touch';
  game.setAim(e.clientX, e.clientY, art.touch, prefs.assist);
  art.aiming = true;
}
canvas.addEventListener('pointerdown', (e) => {
  if (modal || e.button !== 0 || !e.isPrimary || view !== 'play') return;
  e.preventDefault();
  audio.unlock();
  aim(e);
  if (art.touch) {
    pointer = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
  } else game.swing(false);
});
canvas.addEventListener('pointermove', (e) => {
  if (!e.isPrimary || view !== 'play' || modal) return;
  if (e.pointerType !== 'touch' || pointer === e.pointerId) aim(e);
});
canvas.addEventListener('pointerup', (e) => {
  if (pointer !== e.pointerId) return;
  pointer = null;
  if (!modal && view === 'play') {
    aim(e);
    game.swing(true);
    art.aiming = false;
  }
});
canvas.addEventListener('pointercancel', () => {
  pointer = null;
  art.aiming = false;
});
canvas.addEventListener('pointerleave', () => {
  art.aiming = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (modal) closeModal();
    else if (view === 'play') dialog('pause');
  } else if (modal && e.key === 'Tab') {
    const focusables = sheet.querySelectorAll('button,input');
    const first = focusables[0],
      last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  } else if (!modal && view === 'play' && e.code === 'Space') {
    e.preventDefault();
    audio.unlock();
    game.swing();
  } else if (!modal && view === 'home' && e.key === 'Enter' && !e.target.closest('button')) {
    audio.unlock();
    start();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pointer = null;
    if (view === 'play' && !modal) dialog('pause');
    audio.update({ state: 'silent' });
  }
  stamp = performance.now();
});
window.addEventListener('resize', () => {
  art.resize();
  game?.resize(innerWidth, innerHeight);
  if (game && modal) art.draw(game, 0, prefs);
});
function frame(now) {
  const dt = Math.min(0.25, Math.max(0, (now - stamp) * 0.001));
  stamp = now;
  if (view === 'home') {
    if (!modal) art.home(now * 0.001);
  } else if (view === 'play' && !modal) {
    // Substep for consistent impact timing on slower mobile browsers.
    let rest = dt;
    while (rest > 0 && game.time > 0) {
      const step = Math.min(rest, 1 / 100);
      game.tick(step);
      rest -= step;
    }
    art.draw(game, dt, prefs);
    refreshHud();
    audio.update({
      species: game.kind,
      state: game.state,
      x: game.x,
      y: game.y,
      depth: game.z,
      t: game.t,
      duration: game.state === 'fake' ? game.wind : game.duration,
    });
    if (game.time <= 0) end();
  } else if (view === 'result') {
    const t = (now - resultsAt) * 0.001;
    actor($('#tease'), game.kind, 'result', t, game.level);
    if (t < 3.1)
      audio.update({ species: game.kind, state: 'result', x: 0.27, y: 0.72, depth: 0.55, t, duration: 3 });
    else audio.update({ state: 'silent' });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
