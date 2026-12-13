// 节日奇境 · 小游戏中心
// 一个全屏画布宿主 + 九个独立小游戏。全部纯前端，无后端，成绩存在浏览器本地。
import { GAMES_A } from './games-a.js';
import { GAMES_B } from './games-b.js';
import { GAMES_C } from './games-c.js';

export const ALL_GAMES = [...GAMES_A, ...GAMES_B, ...GAMES_C];

/* ---------- 共用工具（各游戏通过 host.util 使用） ---------- */
export const util = {
  TAU: Math.PI * 2,
  rnd: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  store: {
    get(k, d) {
      try { const v = localStorage.getItem('gw-game:' + k); return v == null ? d : JSON.parse(v); } catch { return d; }
    },
    set(k, v) { try { localStorage.setItem('gw-game:' + k, JSON.stringify(v)); } catch { /* 配额满时忽略 */ } }
  },
  // 发光粒子点：加色混合，风格和主场景一致
  dot(ctx, x, y, r, c, a = 1) {
    if (a <= 0.01) return;
    ctx.globalAlpha = a;
    ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.3);
    ctx.fill();
  },
  // 带柔光晕的点
  glow(ctx, x, y, r, c, a = 1) {
    if (a <= 0.01) return;
    ctx.globalAlpha = a * 0.28;
    ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, 6.3);
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.3);
    ctx.fill();
  },
  // 网址参数里的中文安全编码（base64url）
  enc(obj) {
    const s = btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
    return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(str) {
    const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(s))));
  },
  // 生成一个按钮
  btn(text, cls = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gm-btn ' + cls;
    b.textContent = text;
    return b;
  }
};

export function createGames({ app }) {
  const world = app.world_ || document.querySelector('.world');
  const root = app.root || document.body;
  const carMode = () => world.classList.contains('car-mode');

  /* ---------- 游戏层 ---------- */
  const layer = document.createElement('div');
  layer.className = 'gm-layer';
  layer.hidden = true;
  layer.innerHTML = `
<canvas class="gm-canvas"></canvas>
<div class="gm-hud">
  <div class="gm-top">
    <button class="gm-back text-button" type="button">返回</button>
    <div class="gm-title"></div>
    <div class="gm-score"></div>
  </div>
  <div class="gm-hint"></div>
  <div class="gm-ui"></div>
</div>`;
  world.append(layer);

  const q = (s) => layer.querySelector(s);
  const canvas = q('.gm-canvas');
  const ctx = canvas.getContext('2d');
  const titleEl = q('.gm-title');
  const scoreEl = q('.gm-score');
  const hintEl = q('.gm-hint');
  const uiEl = q('.gm-ui');

  let W = 0, H = 0, dpr = 1;
  let game = null, def = null, running = false, raf = 0, last = 0;
  let stars = [];
  let scrollLock = '';

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = layer.clientWidth || window.innerWidth;
    H = layer.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { game?.resize?.(W, H); } catch (e) { console.warn(e); }
  }

  // 背景星点：让每个游戏都有夜色底
  function seedStars() {
    stars = [];
    for (let i = 0; i < 90; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.3, p: Math.random() * 6.28, s: 0.5 + Math.random() * 1.5 });
    }
  }

  function drawStars(t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const s of stars) {
      const a = 0.25 + 0.3 * Math.sin(t * s.s + s.p);
      util.dot(ctx, s.x * W, s.y * H, s.r, [200, 215, 255], a);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!game?.opaque) drawStars(now / 1000);
    try {
      game?.update?.(dt);
      game?.draw?.(ctx, W, H, dt);
    } catch (e) {
      console.warn('游戏出错', e);
      app.toast('这个游戏出了点问题，已返回');
      close();
      return;
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(loop);
  }

  /* ---------- 音效（WebAudio 合成，不依赖音频文件） ---------- */
  let actx = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { actx = new AC(); } catch { actx = null; } }
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, delay = 0) {
    const ac = audio();
    if (!ac) return;
    try {
      const t = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch { /* 忽略 */ }
  }
  const sfx = {
    tap: () => tone(660, 0.07, 'triangle', 0.09),
    ding: () => { tone(880, 0.16, 'sine', 0.11); tone(1320, 0.22, 'sine', 0.07, 0.06); },
    pop: () => tone(430, 0.06, 'square', 0.05),
    boom: () => { tone(130, 0.28, 'sawtooth', 0.09); tone(62, 0.4, 'sine', 0.14); },
    fail: () => { tone(220, 0.18, 'sawtooth', 0.09); tone(165, 0.3, 'sawtooth', 0.09, 0.12); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.11, i * 0.1)),
    note: (f, vol = 0.1) => tone(f, 0.2, 'triangle', vol)
  };

  /* ---------- 背景音乐：进游戏暂停，出来恢复 ---------- */
  let wasPlaying = false;
  function musicPause() {
    const a = app.music?.audio;
    if (!a) return;
    wasPlaying = !a.paused;
    if (wasPlaying) a.pause();
  }
  function musicResume() {
    const a = app.music?.audio;
    if (a && wasPlaying) a.play().catch(() => {});
    wasPlaying = false;
  }

  /* ---------- 宿主接口：游戏通过它和界面打交道 ---------- */
  const host = {
    app,
    util,
    sfx,
    tone,
    audio,
    get W() { return W; },
    get H() { return H; },
    toast: (t) => app.toast(t),
    setScore(t) { if (scoreEl.textContent !== t) scoreEl.textContent = t; },
    setHint(t) { if (hintEl.textContent !== t) hintEl.textContent = t; },
    setUi(...nodes) { uiEl.replaceChildren(...nodes.flat().filter(Boolean)); },
    close: () => close()
  };

  /* ---------- 打开 / 关闭 ---------- */
  function open(id) {
    def = ALL_GAMES.find((g) => g.id === id);
    if (!def) return;
    if (running) close();
    layer.hidden = false;
    // 游戏期间锁住页面滚动，避免手指在 HUD 空白处滑动时把底下的页面带着滚
    scrollLock = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (center.open) center.close();
    resize();
    titleEl.textContent = def.name;
    scoreEl.textContent = '';
    hintEl.textContent = def.hint || '';
    uiEl.replaceChildren();
    game = def.create(host) || {};
    try { game.start?.(); } catch (e) { console.warn(e); }
    running = true;
    last = performance.now();
    musicPause();
    raf = requestAnimationFrame(loop);
  }

  function close() {
    if (!running && !game) return;
    running = false;
    cancelAnimationFrame(raf);
    try { game?.stop?.(); } catch (e) { console.warn(e); }
    game = null;
    def = null;
    layer.hidden = true;
    uiEl.replaceChildren();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    document.body.style.overflow = scrollLock;
    musicResume();
  }

  /* ---------- 输入 ---------- */
  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    canvas.setPointerCapture?.(e.pointerId);
    game?.onDown?.(e.clientX, e.clientY, e);
  });
  canvas.addEventListener('pointermove', (e) => { if (running) game?.onMove?.(e.clientX, e.clientY, e); });
  const up = (e) => { if (running) game?.onUp?.(e.clientX, e.clientY, e); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === 'Escape') { close(); return; }
    if (game?.onKey) { game.onKey(e); if (/^Arrow|Space/.test(e.key)) e.preventDefault(); }
  });
  window.addEventListener('resize', () => { if (running) resize(); });
  q('.gm-back').onclick = () => close();

  /* ---------- 游戏中心 ---------- */
  const center = document.createElement('dialog');
  center.className = 'glass-modal gm-center';
  center.innerHTML = `
<div class="modal-head"><h2>小游戏</h2><button type="button" class="icon-button" data-close aria-label="关闭">✕</button></div>
<p class="hint">成绩都存在这台设备的浏览器里，不会上传。游戏时背景音乐会暂停，退出后自动恢复。</p>
<div class="gm-grid"></div>`;
  root.append(center);
  const grid = center.querySelector('.gm-grid');
  for (const g of ALL_GAMES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gm-card';
    card.dataset.game = g.id;
    card.innerHTML = `<span class="gm-badge">${g.badge}</span><span class="gm-card-text"><b></b><i></i></span>`;
    card.querySelector('b').textContent = g.name;
    card.querySelector('i').textContent = g.desc;
    card.onclick = () => requestOpen(g.id);
    grid.append(card);
  }

  const confirm = document.createElement('dialog');
  confirm.className = 'glass-modal gm-confirm';
  confirm.innerHTML = `
<div class="modal-head"><h2>先确认一下</h2></div>
<p>车机上的小游戏只适合停车时玩。请确认车辆已经挂入 P 档并停稳。</p>
<div class="gm-confirm-row">
  <button type="button" class="text-button" data-no>取消</button>
  <button type="button" class="action-button" data-yes>已停稳，开始玩</button>
</div>`;
  root.append(confirm);
  let pending = null;
  confirm.querySelector('[data-no]').onclick = () => { pending = null; confirm.close(); };
  confirm.querySelector('[data-yes]').onclick = () => { const id = pending; pending = null; confirm.close(); if (id) open(id); };

  function requestOpen(id) {
    if (carMode()) { pending = id; if (!confirm.open) confirm.showModal(); return; }
    open(id);
  }

  function openCenter() {
    if (running) close();
    if (!center.open) center.showModal();
  }

  seedStars();

  return {
    layer,
    center,
    open,
    openCenter,
    close,
    get running() { return running; },
    get current() { return def ? def.id : null; }
  };
}
