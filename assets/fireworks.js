// 跨年倒计时烟花秀：独立 2D 画布 + 北京时间倒数 + 五种烟花样式 + 比心 + 自动表演。
const STYLES = ['牡丹', '菊花', '垂柳', '彩环', '流星雨'];
const COLORS = [
  [255, 45, 70], [255, 191, 77], [255, 122, 31], [54, 255, 124], [58, 123, 255],
  [64, 232, 255], [165, 77, 255], [255, 79, 184], [223, 232, 255], [255, 241, 92]
];
const PAIRS = [[0, 1], [4, 8], [3, 9], [6, 7], [5, 4], [1, 0], [7, 8], [2, 9], [0, 8], [6, 5], [3, 1], [9, 6]];

const pad = (n) => String(n).padStart(2, '0');
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

// 北京时间（UTC+8），与本机时区无关
function beijingNow() {
  const d = new Date();
  return new Date(d.getTime() + (d.getTimezoneOffset() + 480) * 60000);
}
function newYearOf(now) {
  return now.getFullYear() + (now.getMonth() === 0 && now.getDate() === 1 ? 0 : 1);
}

export function createFireworks({ onExit, onPhoto } = {}) {
  const layer = document.createElement('div');
  layer.className = 'nyfw-layer';
  layer.hidden = true;
  layer.innerHTML = `
<canvas class="nyfw-canvas"></canvas>
<div class="nyfw-hud">
  <div class="nyfw-clock"><div class="nyfw-lab">北京时间 · BEIJING</div><div class="nyfw-time">--:--:--</div><div class="nyfw-date"></div></div>
  <div class="nyfw-count">
    <div class="nyfw-lab nyfw-count-lab">距离 2027 年还有</div>
    <div class="nyfw-blocks"><b><i data-k="d">00</i><small>天</small></b><b><i data-k="h">00</i><small>时</small></b><b><i data-k="m">00</i><small>分</small></b><b><i data-k="s">00</i><small>秒</small></b></div>
  </div>
  <div class="nyfw-big" hidden><span></span></div>
  <div class="nyfw-hny" hidden><div class="nyfw-hny1">新年快乐</div><div class="nyfw-hny2">HAPPY NEW YEAR · 2027</div></div>
  <div class="nyfw-cursor" hidden><i></i><b></b></div>
  <div class="nyfw-demo" hidden></div>
</div>`;
  const world = document.querySelector('.world');
  const wc = world && world.querySelector('#world-canvas');
  if (world) world.insertBefore(layer, wc ? wc.nextSibling : world.firstChild);
  else document.body.append(layer);

  const q = (s) => layer.querySelector(s);
  const canvas = q('.nyfw-canvas');
  const ctx = canvas.getContext('2d');
  const el = {
    time: q('.nyfw-time'), date: q('.nyfw-date'), count: q('.nyfw-count'), countLab: q('.nyfw-count-lab'),
    blocks: Object.fromEntries([...layer.querySelectorAll('.nyfw-blocks i')].map((n) => [n.dataset.k, n])),
    big: q('.nyfw-big'), bigN: q('.nyfw-big span'), hny: q('.nyfw-hny'), hny2: q('.nyfw-hny2'),
    cursor: q('.nyfw-cursor'), demo: q('.nyfw-demo'), clock: q('.nyfw-clock')
  };

  let W = 0, H = 0, dpr = 1;
  let particles = [];
  let rockets = [];
  let styleIdx = 0;
  let active = false;
  let raf = 0;
  let last = 0;
  let autoTimer = 0;
  let lastInput = 0;
  let pointer = { x: 0, y: 0, down: false, downAt: 0 };
  let celebrated = false;
  let demoUntil = 0;
  let photoEl = null;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = layer.clientWidth || window.innerWidth;
    H = layer.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function horizon() { return H * 0.78; }

  function spawnShell(x, y, opts = {}) {
    const pair = PAIRS[Math.floor(Math.random() * PAIRS.length)];
    const style = opts.style ?? styleIdx;
    const scale = opts.scale ?? 1;
    const count = Math.round((style === 2 ? 150 : 190) * scale);
    const pts = [];
    for (let i = 0; i < count; i++) {
      let vx, vy, life, grav = 0.045, drag = 0.985, size = 2.1, color;
      const a = Math.random() * Math.PI * 2;
      if (style === 0) { // 牡丹
        const s = 3.4 + Math.random() * 1.6;
        vx = Math.cos(a) * s; vy = Math.sin(a) * s; life = 1.5 + Math.random() * 0.5;
        color = COLORS[pair[0]];
      } else if (style === 1) { // 菊花
        const s = 3.8 + Math.random() * 0.9;
        vx = Math.cos(a) * s; vy = Math.sin(a) * s; life = 1.7 + Math.random() * 0.5; size = 1.9;
        color = Math.random() < 0.5 ? COLORS[pair[0]] : COLORS[pair[1]];
      } else if (style === 2) { // 垂柳
        const s = 2.4 + Math.random() * 1.8;
        vx = Math.cos(a) * s; vy = Math.sin(a) * s - 0.8; life = 2.6 + Math.random() * 0.9; grav = 0.085; drag = 0.975;
        color = COLORS[pair[1]];
      } else if (style === 3) { // 彩环
        const ring = i % 2;
        const s = ring ? 4.4 : 2.6;
        vx = Math.cos(a) * s; vy = Math.sin(a) * s; life = 1.4 + Math.random() * 0.3;
        color = COLORS[ring ? pair[1] : pair[0]];
      } else { // 流星雨
        const s = 2 + Math.random() * 4.5;
        const dir = Math.PI * 0.62 + (Math.random() - 0.5) * 0.5;
        vx = Math.cos(dir) * s; vy = Math.sin(dir) * s; life = 1.6 + Math.random() * 0.9; grav = 0.06; size = 2.4;
        color = COLORS[pair[0]];
      }
      pts.push({ x, y, vx, vy, life, age: 0, grav, drag, size, color, trail: [] });
    }
    particles.push(...pts);
  }

  function spawnHeart(x, y) {
    const pts = [];
    for (let i = 0; i < 260; i++) {
      const t = (i / 260) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push({
        x, y, vx: hx * 0.24, vy: -hy * 0.24, life: 2.2, age: 0, grav: 0.03, drag: 0.982, size: 2.6,
        color: Math.random() < 0.6 ? [255, 79, 120] : [255, 200, 210], trail: []
      });
    }
    particles.push(...pts);
  }

  function launch(x, y, opts = {}) {
    rockets.push({ x, y: horizon(), tx: x, ty: y, t: 0, dur: 0.55 + Math.random() * 0.25, opts });
  }

  function toast(text) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    t.hidden = false;
    document.body.append(t);
    setTimeout(() => t.remove(), 1400);
  }

  function nextStyle() {
    styleIdx = (styleIdx + 1) % STYLES.length;
    toast('烟花样式：' + STYLES[styleIdx]);
    launch(pointer.x || W / 2, (pointer.y || H * 0.4));
  }

  function draw(dt) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(2,3,9,0.22)';
    ctx.fillRect(0, 0, W, H);

    // 天空底色（首帧铺满）
    if (!draw.seeded) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#01020a'); g.addColorStop(0.55, '#060818'); g.addColorStop(0.78, '#170d1c'); g.addColorStop(1, '#020309');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      draw.seeded = true;
    }
    // 星
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 9973 % 1000) / 1000 * W;
      const sy = (i * 7919 % 1000) / 1000 * horizon() * 0.8;
      ctx.fillStyle = `rgba(200,215,255,${0.25 + 0.25 * Math.sin(performance.now() / 600 + i)})`;
      ctx.fillRect(sx, sy, 1.4, 1.4);
    }
    // 城市剪影
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#070a14';
    ctx.fillRect(0, horizon(), W, H - horizon());
    for (let i = 0; i < 42; i++) {
      const bw = 18 + (i * 37 % 34);
      const bh = 16 + (i * 53 % 78);
      const bx = (i / 42) * W;
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(bx, horizon() - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,205,140,0.5)';
      for (let k = 0; k < 4; k++) {
        if ((i * 7 + k * 3) % 5 === 0) continue;
        ctx.fillRect(bx + 3 + (k % 2) * (bw - 9), horizon() - bh + 5 + Math.floor(k / 2) * 12, 3, 4);
      }
    }

    // 火箭
    ctx.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;
      const k = Math.min(1, r.t / r.dur);
      const cx = r.x + (r.tx - r.x) * k;
      const cy = r.y + (r.ty - r.y) * (1 - Math.pow(1 - k, 2));
      ctx.fillStyle = 'rgba(255,220,160,0.9)';
      ctx.fillRect(cx, cy, 2, 2);
      ctx.fillStyle = 'rgba(255,180,100,0.35)';
      ctx.fillRect(cx, cy + 4, 1.5, 10);
      if (k >= 1) {
        if (r.opts.heart) spawnHeart(r.tx, r.ty);
        else spawnShell(r.tx, r.ty, r.opts);
        rockets.splice(i, 1);
      }
    }
    // 粒子
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) { particles.splice(i, 1); continue; }
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 7) p.trail.shift();
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav;
      p.x += p.vx; p.y += p.vy;
      const fade = 1 - p.age / p.life;
      const [r, g, b] = p.color;
      for (let k = 0; k < p.trail.length; k++) {
        const [tx, ty] = p.trail[k];
        ctx.fillStyle = `rgba(${r},${g},${b},${(k / p.trail.length) * fade * 0.55})`;
        ctx.fillRect(tx, ty, p.size, p.size);
      }
      ctx.fillStyle = `rgba(${r},${g},${b},${fade})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function updateClock() {
    const now = beijingNow();
    el.time.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    el.date.textContent = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 周${WEEK[now.getDay()]}`;
    const year = newYearOf(now);
    const target = new Date(Date.UTC(year, 0, 1) - 8 * 3600000);
    const diff = Math.max(0, target.getTime() - (now.getTime() - now.getTimezoneOffset() * 60000));
    const d = Math.floor(diff / 86400000);
    const h = Math.floor(diff / 3600000) % 24;
    const m = Math.floor(diff / 60000) % 60;
    const s = Math.floor(diff / 1000) % 60;
    el.blocks.d.textContent = pad(d);
    el.blocks.h.textContent = pad(h);
    el.blocks.m.textContent = pad(m);
    el.blocks.s.textContent = pad(s);
    el.countLab.textContent = `距离 ${year} 年还有`;
    el.hny2.textContent = `HAPPY NEW YEAR · ${year}`;
    const lastMin = diff < 60000 && diff > 0;
    el.count.classList.toggle('nyfw-lastmin', lastMin);
    // 最后 10 秒大数字
    if (diff <= 10000 && diff > 0) {
      el.big.hidden = false;
      const n = Math.ceil(diff / 1000);
      if (el.bigN.textContent !== String(n)) {
        el.bigN.textContent = String(n);
        el.big.classList.remove('beat');
        void el.big.offsetWidth;
        el.big.classList.add('beat');
      }
    } else if (!el.big.hidden && diff > 10000) {
      el.big.hidden = true;
    }
    // 零点终场
    if (diff === 0 || (diff < 1500 && !celebrated)) {
      if (!celebrated) {
        celebrated = true;
        el.hny.hidden = false;
        el.count.hidden = true;
        finale();
        setTimeout(() => { celebrated = false; el.hny.hidden = true; el.count.hidden = false; }, 22000);
      }
    }
  }

  function finale() {
    const spots = [[0.2, 0.3], [0.4, 0.22], [0.6, 0.28], [0.8, 0.2], [0.5, 0.36], [0.3, 0.42], [0.7, 0.4]];
    spots.forEach(([fx, fy], i) => setTimeout(() => launch(W * fx, H * fy, { scale: 1.25 }), i * 320));
    setTimeout(() => { for (let i = 0; i < 9; i++) launch(W * (0.12 + i * 0.095), H * (0.18 + (i % 3) * 0.08), { scale: 1.1 }); }, 2800);
  }

  function simulate() {
    const now = performance.now();
    el.demo.hidden = true;
    demoUntil = now + 12000;
    el.demo.textContent = '模拟跨年 · 倒数 10 秒';
    el.demo.hidden = false;
    let left = 10;
    const tick = () => {
      if (!active) return;
      if (left <= 0) {
        el.big.hidden = true;
        el.demo.hidden = true;
        el.hny.hidden = false;
        finale();
        setTimeout(() => { el.hny.hidden = true; }, 9000);
        return;
      }
      el.big.hidden = false;
      el.bigN.textContent = String(left);
      el.big.classList.remove('beat');
      void el.big.offsetWidth;
      el.big.classList.add('beat');
      if (left <= 3) launch(W * (0.3 + Math.random() * 0.4), H * (0.2 + Math.random() * 0.2), { scale: 1.2 });
      left--;
      setTimeout(tick, 1000);
    };
    tick();
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    updateClock();
    // 自动表演
    if (now - lastInput > 6000 && now > demoUntil) {
      autoTimer -= dt;
      if (autoTimer <= 0) {
        autoTimer = 0.5 + Math.random() * 0.9;
        launch(W * (0.12 + Math.random() * 0.76), H * (0.14 + Math.random() * 0.36), { scale: 0.8 + Math.random() * 0.5 });
      }
    }
    draw(dt);
    raf = requestAnimationFrame(loop);
  }

  function onPointerDown(e) {
    pointer = { x: e.clientX, y: e.clientY, down: true, downAt: performance.now() };
    lastInput = performance.now();
    el.cursor.hidden = false;
    el.cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    el.cursor.classList.add('charging');
  }
  function onPointerMove(e) {
    pointer.x = e.clientX; pointer.y = e.clientY;
    lastInput = performance.now();
    if (!el.cursor.hidden) el.cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    if (pointer.down && performance.now() - pointer.downAt > 600) {
      const k = Math.min(1, (performance.now() - pointer.downAt - 600) / 500);
      el.cursor.style.setProperty('--charge', String(k));
    }
  }
  function onPointerUp(e) {
    const held = performance.now() - pointer.downAt;
    pointer.down = false;
    el.cursor.classList.remove('charging');
    el.cursor.style.setProperty('--charge', '0');
    el.cursor.hidden = true;
    lastInput = performance.now();
    launch(e.clientX, e.clientY, held > 600 ? { scale: 1.6 } : { scale: 0.85 });
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', resize);

  return {
    layer,
    get active() { return active; },
    show() {
      if (active) return;
      active = true;
      layer.hidden = false;
      draw.seeded = false;
      resize();
      last = performance.now();
      lastInput = last;
      raf = requestAnimationFrame(loop);
    },
    hide() {
      active = false;
      layer.hidden = true;
      cancelAnimationFrame(raf);
      rockets = []; particles = [];
      el.big.hidden = true; el.hny.hidden = true; el.demo.hidden = true;
      if (photoEl) { photoEl.remove(); photoEl = null; }
    },
    nextStyle,
    burst() {
      for (let i = 0; i < 6; i++) launch(W * (0.14 + i * 0.14), H * (0.2 + (i % 2) * 0.12), { scale: 0.9 });
    },
    big() { launch(W / 2, H * 0.3, { scale: 1.7 }); },
    heart() { launch(W / 2, H * 0.34, { heart: true }); },
    simulate,
    photo(url, caption) {
      if (photoEl) photoEl.remove();
      if (!url) { photoEl = null; return; }
      photoEl = document.createElement('figure');
      photoEl.className = 'nyfw-photo';
      photoEl.style.setProperty('--tilt', (Math.random() * 8 - 4).toFixed(1) + 'deg');
      photoEl.innerHTML = `<img src="${url}" alt=""><figcaption></figcaption>`;
      photoEl.querySelector('figcaption').textContent = caption || '';
      layer.append(photoEl);
      requestAnimationFrame(() => photoEl && photoEl.classList.add('in'));
      setTimeout(() => {
        if (!photoEl) return;
        photoEl.classList.remove('in');
        photoEl.classList.add('out');
        setTimeout(() => { photoEl && photoEl.remove(); photoEl = null; }, 900);
      }, 3600);
      onPhoto && onPhoto(url);
    },
    exit: onExit
  };
}
