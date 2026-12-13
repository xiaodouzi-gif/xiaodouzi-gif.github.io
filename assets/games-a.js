// 小游戏 A 组：装饰圣诞树 / 吹蜡烛 / 许愿签
// 每个游戏都是 { id, name, badge, desc, hint, create(host) }，create 返回
// { start, stop, resize, update, draw, onDown, onMove, onUp, onKey }

const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/* ================= 通用形状 ================= */
function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.75, y - r * 1.25, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.75, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  ctx.closePath();
}

/* ================= 1. 装饰圣诞树 ================= */
const ORNAMENTS = [
  { key: 'ball', label: '彩球', color: [255, 92, 112] },
  { key: 'star', label: '星星', color: [255, 214, 107] },
  { key: 'bell', label: '铃铛', color: [255, 190, 92] },
  { key: 'snow', label: '雪花', color: [200, 236, 255] },
  { key: 'heart', label: '爱心', color: [255, 120, 170] },
  { key: 'gift', label: '礼盒', color: [120, 222, 164] },
  { key: 'light', label: '彩灯', color: [120, 200, 255] },
  { key: 'candy', label: '拐杖糖', color: [255, 255, 255] }
];
const ORN_SVG = {
  ball: (c) => `<circle cx="12" cy="13.5" r="7.2" fill="${c}"/><rect x="10.6" y="3.2" width="2.8" height="4" rx="1" fill="#fff8e6"/>`,
  star: (c) => `<path d="M12 2.6l2.7 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.3 20.1l1.4-6.4L2.8 9.3l6.5-.7z" fill="${c}"/>`,
  bell: (c) => `<path d="M12 3.4c3.3 0 5.2 2.4 5.2 5.6 0 3.4 1.2 4.9 2.4 5.9H4.4c1.2-1 2.4-2.5 2.4-5.9 0-3.2 1.9-5.6 5.2-5.6z" fill="${c}"/><circle cx="12" cy="18.4" r="2" fill="${c}"/>`,
  snow: (c) => `<g stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></g>`,
  heart: (c) => `<path d="M12 20.4S3.6 15.6 3.6 9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8.4 2.2c0 6-8.4 10.8-8.4 10.8z" fill="${c}"/>`,
  gift: (c) => `<rect x="4" y="9.4" width="16" height="10.6" rx="1.6" fill="${c}"/><rect x="3" y="6.2" width="18" height="3.8" rx="1.2" fill="${c}" opacity=".8"/><path d="M12 6.2v13.8" stroke="#fff" stroke-width="2"/>`,
  light: (c) => `<path d="M12 3.2a5.6 5.6 0 0 1 3.4 10v2.2H8.6v-2.2A5.6 5.6 0 0 1 12 3.2z" fill="${c}"/><rect x="9.2" y="16.2" width="5.6" height="3.4" rx="1" fill="#cfd8ea"/>`,
  candy: (c) => `<path d="M8 20.6V8.6a4 4 0 0 1 8 0v1.8" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><path d="M8 14.6l8-2.6M8 18.4l8-2.6" stroke="#ff5e6c" stroke-width="1.6"/>`
};

function drawOrnament(ctx, x, y, r, kind, a, util) {
  const k = ORNAMENTS.find((v) => v.key === kind) || ORNAMENTS[0];
  const c = k.color;
  ctx.globalCompositeOperation = 'lighter';
  util.glow(ctx, x, y, r * 0.55, c, 0.5 * a);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = a;
  ctx.fillStyle = css(c);
  ctx.strokeStyle = css(c);
  ctx.lineWidth = Math.max(1.6, r * 0.2);
  ctx.lineCap = 'round';
  switch (k.key) {
    case 'star': starPath(ctx, x, y, r * 1.2); ctx.fill(); break;
    case 'heart': heartPath(ctx, x, y, r * 1.05); ctx.fill(); break;
    case 'gift':
      ctx.fillRect(x - r, y - r * 0.78, r * 2, r * 1.66);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - r * 0.14, y - r * 0.78, r * 0.28, r * 1.66);
      break;
    case 'snow':
      for (let i = 0; i < 3; i++) {
        const an = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(an) * r, y - Math.sin(an) * r);
        ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r);
        ctx.stroke();
      }
      break;
    case 'candy':
      ctx.beginPath();
      ctx.arc(x, y - r * 0.15, r * 0.72, Math.PI, 0);
      ctx.lineTo(x + r * 0.72, y + r);
      ctx.stroke();
      break;
    case 'light':
      ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.8, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#cfd8ea';
      ctx.fillRect(x - r * 0.34, y + r * 0.6, r * 0.68, r * 0.44);
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(x - r, y + r * 0.6);
      ctx.quadraticCurveTo(x - r * 0.7, y - r, x, y - r);
      ctx.quadraticCurveTo(x + r * 0.7, y - r, x + r, y + r * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y + r * 0.86, r * 0.26, 0, 6.3); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.22, 0, 6.3); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function treeGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const SLOT_N = 12;
  const GREEN = [[58, 196, 120], [38, 168, 100], [112, 228, 160]];
  const TREE_PTS = Array.from({ length: 900 }, () => [Math.random(), Math.random(), Math.random(), Math.random(), Math.random()]);
  const SNOW = Array.from({ length: 70 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.8, Math.random() * 6.28]);

  let placed = (store.get('tree', []) || []).filter(
    (p) => p && p.slot >= 0 && p.slot < SLOT_N && ORNAMENTS.some((k) => k.key === p.kind)
  );
  let selected = ORNAMENTS[0].key;
  let drag = null;
  let t = 0;
  let sparks = [];
  let done = placed.length >= SLOT_N;
  let geom = null;
  let chips = [];

  function layout(W, H) {
    const cx = W / 2;
    const base = H * 0.74;
    const top = H * 0.26;
    const half = Math.min(W * 0.3, (base - top) * 0.46);
    const slots = [];
    for (let i = 0; i < SLOT_N; i++) {
      const tt = 0.1 + (i / (SLOT_N - 1)) * 0.72;
      const rad = (1 - tt) * half;
      const side = i % 2 ? 1 : -1;
      slots.push({ x: cx + side * rad * (0.3 + 0.34 * ((i * 0.37) % 1)), y: base - tt * (base - top) });
    }
    return { cx, base, top, half, slots };
  }

  function inTree(x, y) {
    const g = geom;
    if (!g || y > g.base || y < g.top - 12) return false;
    const tt = (g.base - y) / (g.base - g.top);
    return Math.abs(x - g.cx) <= (1 - tt) * g.half + 20;
  }

  function nearestSlot(x, y) {
    let best = -1, bd = 1e9;
    geom.slots.forEach((s, i) => {
      if (placed.some((p) => p.slot === i)) return;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  function spark(x, y, color, n = 26, speed = 3.2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = speed * (0.3 + Math.random());
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, age: 0, life: 0.7 + Math.random() * 0.7, c: color, r: 1 + Math.random() * 1.8 });
    }
  }

  function sync() {
    host.setScore(`已挂 ${placed.length}/${SLOT_N}`);
    host.setHint(done ? '挂满了！点「重新布置」可以再来一次' : '从下面选一个装饰，点一下树就能挂上去（也可以直接拖）');
  }

  function place(kind, x, y) {
    if (!inTree(x, y)) { host.toast('把它挂到树上'); return false; }
    if (placed.length >= SLOT_N) { host.toast('树上已经挂满啦'); return false; }
    const slot = nearestSlot(x, y);
    if (slot < 0) return false;
    placed.push({ slot, kind });
    store.set('tree', placed);
    const k = ORNAMENTS.find((v) => v.key === kind) || ORNAMENTS[0];
    const s = geom.slots[slot];
    spark(s.x, s.y, k.color);
    sfx.ding();
    if (placed.length === SLOT_N && !done) {
      done = true;
      setTimeout(() => {
        sfx.win();
        host.toast('圣诞树装饰完成！');
        for (let i = 0; i < 6; i++) spark(geom.cx + (Math.random() - 0.5) * geom.half * 2, geom.top + Math.random() * (geom.base - geom.top), [255, 226, 150], 34, 4.2);
      }, 320);
    }
    sync();
    return true;
  }

  function buildUi() {
    const tray = document.createElement('div');
    tray.className = 'gm-tray';
    chips = ORNAMENTS.map((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gm-chip';
      b.title = k.label;
      b.setAttribute('aria-label', k.label);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ORN_SVG[k.key](css(k.color))}</svg>`;
      b.setAttribute('aria-pressed', String(k.key === selected));
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        selected = k.key;
        chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        drag = { kind: k.key, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      });
      tray.append(b);
      return b;
    });
    const reset = host.util.btn('重新布置');
    reset.onclick = () => {
      placed = [];
      done = false;
      store.set('tree', []);
      sfx.tap();
      sync();
    };
    host.setUi(tray, reset);
  }

  function onWinMove(e) {
    if (!drag) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 12) drag.moved = true;
  }
  function onWinUp(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved) place(d.kind, e.clientX, e.clientY);
  }

  return {
    start() {
      buildUi();
      sync();
      window.addEventListener('pointermove', onWinMove);
      window.addEventListener('pointerup', onWinUp);
      window.addEventListener('pointercancel', onWinUp);
    },
    stop() {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    },
    resize(W, H) { geom = layout(W, H); },
    onDown(x, y) { place(selected, x, y); },
    update(dt) {
      t += dt;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.vy += 0.06;
        s.x += s.vx; s.y += s.vy;
      }
    },
    draw(ctx, W, H) {
      if (!geom) geom = layout(W, H);
      const g = geom;
      const R = Math.max(9, Math.min(W, H) * 0.026);

      // 雪
      ctx.globalCompositeOperation = 'lighter';
      for (const s of SNOW) {
        const y = ((s[1] + t * 0.05 * s[2]) % 1) * H;
        const x = s[0] * W + Math.sin(t * 0.7 + s[3]) * 14;
        util.dot(ctx, x, y, 1.2 + s[2], [232, 244, 255], 0.42);
      }
      // 树干
      for (let i = 0; i < 60; i++) {
        const p = TREE_PTS[i];
        util.dot(ctx, g.cx + (p[2] - 0.5) * R * 1.5, g.base + p[0] * R * 2.2, 2 + p[3] * 1.6, [169, 130, 90], 0.7);
      }
      // 树身
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#2fae70';
      ctx.beginPath();
      ctx.moveTo(g.cx, g.top);
      ctx.lineTo(g.cx + g.half, g.base);
      ctx.lineTo(g.cx - g.half, g.base);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < TREE_PTS.length; i++) {
        const p = TREE_PTS[i];
        const rad = (1 - p[0]) * g.half * (0.22 + 0.78 * p[1]);
        const x = g.cx + (p[2] * 2 - 1) * rad;
        const y = g.base - p[0] * (g.base - g.top);
        const tw = 0.55 + 0.45 * Math.sin(t * 1.8 + p[3] * 20);
        util.dot(ctx, x, y, 1.3 + p[3] * 1.5, p[4] < 0.1 ? [255, 255, 255] : GREEN[i % 3], 0.5 * tw);
      }
      ctx.globalCompositeOperation = 'source-over';

      // 树顶星
      const pulse = done ? 1 + 0.12 * Math.sin(t * 4) : 0.55;
      ctx.globalCompositeOperation = 'lighter';
      util.glow(ctx, g.cx, g.top - R * 0.4, R * (done ? 1.5 : 0.8), [255, 236, 170], done ? 0.9 : 0.35);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#fff6d8';
      starPath(ctx, g.cx, g.top - R * 0.4, R * (done ? 1.5 : 1.1));
      ctx.fill();
      ctx.globalAlpha = 1;

      // 空位提示
      if (placed.length < SLOT_N) {
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = '#ecce9f';
        ctx.lineWidth = 1;
        g.slots.forEach((s, i) => {
          if (placed.some((p) => p.slot === i)) return;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.arc(s.x, s.y, R * 0.8, 0, 6.3); ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // 已挂的装饰
      for (const p of placed) {
        const s = g.slots[p.slot];
        if (!s) continue;
        drawOrnament(ctx, s.x, s.y, R, p.kind, 1, util);
      }

      // 拖动中的装饰
      if (drag && drag.moved) drawOrnament(ctx, drag.x, drag.y, R * 1.15, drag.kind, 0.9, util);

      // 火花
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        util.dot(ctx, s.x, s.y, s.r, s.c, 1 - s.age / s.life);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  };
}

/* ================= 2. 吹蜡烛 ================= */
function blowGame(host) {
  const { util, sfx } = host;
  const n = util.clamp(Number(host.app.prefs?.candles ?? 6) || 6, 1, 18);
  let lit = new Array(n).fill(true);
  let t = 0, level = 0, blowAcc = 0, finished = false;
  let stream = null, analyser = null, data = null, song = null;
  let meterFill = null, micBtn = null;
  const smoke = [];
  const PINK = [[255, 179, 167], [224, 86, 110], [255, 240, 234], [255, 217, 160]];
  const DOTS = Array.from({ length: 520 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);

  function geom(W, H) {
    const cx = W / 2;
    const unit = Math.min(W * 0.36, H * 0.46);
    const base = H * 0.74;
    const tiers = [
      { w: unit * 1.5, h: unit * 0.34, y: base },
      { w: unit * 1.08, h: unit * 0.3, y: base - unit * 0.34 },
      { w: unit * 0.68, h: unit * 0.26, y: base - unit * 0.64 }
    ];
    const topY = tiers[2].y - tiers[2].h;
    const candles = [];
    for (let i = 0; i < n; i++) {
      candles.push({ x: cx + ((i + 0.5) / n - 0.5) * tiers[2].w * 0.84, y: topY });
    }
    return { cx, unit, base, tiers, topY, candles };
  }

  function puff(i, g) {
    const c = g.candles[i];
    for (let k = 0; k < 16; k++) {
      smoke.push({ x: c.x + (Math.random() - 0.5) * 6, y: c.y - g.unit * 0.12, vx: (Math.random() - 0.5) * 0.5, vy: -(0.5 + Math.random() * 0.9), age: 0, life: 1.2 + Math.random(), r: 2 + Math.random() * 3 });
    }
  }

  function extinguish(i) {
    if (finished) return;
    if (i == null) i = lit.indexOf(true);
    if (i < 0 || !lit[i]) return;
    lit[i] = false;
    sfx.pop();
    puff(i, geom(host.W, host.H));
    if (lit.every((v) => !v)) {
      finished = true;
      setTimeout(() => {
        sfx.win();
        host.toast('生日快乐！');
        try {
          song = new Audio('audio/birthday-wish.mp3');
          song.volume = 0.6;
          song.play().catch(() => {});
        } catch { /* 忽略 */ }
      }, 280);
    }
    sync();
  }

  function sync() {
    const left = lit.filter(Boolean).length;
    host.setScore(`还亮着 ${left}/${n}`);
  }

  async function startMic() {
    if (stream) { stopMic(); micBtn.textContent = '开始吹气'; host.setHint('已停止麦克风，直接点蜡烛也能吹灭'); return; }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no mic');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      const ac = host.audio();
      const src = ac.createMediaStreamSource(stream);
      analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      data = new Uint8Array(analyser.fftSize);
      micBtn.textContent = '停止吹气';
      host.setHint('对着麦克风吹气，把蜡烛一根根吹灭');
    } catch {
      stream = null; analyser = null; data = null;
      host.setHint('没有麦克风权限，直接点蜡烛也能吹灭');
      micBtn.textContent = '重新尝试麦克风';
    }
  }

  function stopMic() {
    stream?.getTracks().forEach((tr) => tr.stop());
    stream = null; analyser = null; data = null; level = 0;
    if (meterFill) meterFill.style.width = '0%';
  }

  return {
    start() {
      micBtn = host.util.btn('开始吹气', 'wide');
      micBtn.onclick = startMic;
      const meter = document.createElement('div');
      meter.className = 'gm-meter';
      meterFill = document.createElement('i');
      meter.append(meterFill);
      const relight = host.util.btn('重新点燃');
      relight.onclick = () => {
        lit = new Array(n).fill(true);
        finished = false;
        try { song?.pause(); } catch { /* 忽略 */ }
        song = null;
        sfx.tap();
        sync();
      };
      host.setUi(micBtn, meter, relight);
      sync();
      host.setHint('点「开始吹气」后对着麦克风吹；没有麦克风就直接点蜡烛');
    },
    stop() {
      stopMic();
      try { song?.pause(); } catch { /* 忽略 */ }
      song = null;
    },
    onDown(x, y) {
      const g = geom(host.W, host.H);
      // 点在蛋糕范围内就算：取横向最近的那支还亮着的蜡烛，触屏不用瞄得很准
      if (y < g.topY - g.unit * 0.6 || y > g.base + 10) return;
      let best = -1, bd = 1e9;
      g.candles.forEach((c, i) => {
        if (!lit[i]) return;
        const d = Math.hypot(c.x - x, (c.y - g.unit * 0.1 - y) * 0.4);
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0) extinguish(best);
    },
    update(dt) {
      t += dt;
      if (analyser && data) {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        level = level * 0.6 + Math.min(1, rms * 4) * 0.4;
        if (meterFill) meterFill.style.width = Math.round(level * 100) + '%';
        if (rms > 0.085) {
          blowAcc += dt;
          if (blowAcc > 0.2) { blowAcc = 0; extinguish(); }
        } else blowAcc = Math.max(0, blowAcc - dt * 0.6);
      }
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.age += dt;
        if (s.age >= s.life) { smoke.splice(i, 1); continue; }
        s.x += s.vx; s.y += s.vy;
      }
    },
    draw(ctx, W, H) {
      const g = geom(W, H);
      const u = g.unit;

      // 蛋糕三层：粒子描边 + 奶油边
      ctx.globalCompositeOperation = 'lighter';
      g.tiers.forEach((tr, ti) => {
        for (const p of DOTS) {
          const x = g.cx + (p[0] - 0.5) * tr.w;
          const y = tr.y - p[1] * tr.h;
          const edge = Math.abs(p[0] - 0.5) > 0.44 || p[1] < 0.08 || p[1] > 0.92;
          if (!edge && p[2] > 0.35) continue;
          const tw = 0.6 + 0.4 * Math.sin(t * 1.6 + p[3] * 18);
          util.dot(ctx, x, y, 1.3 + p[3] * 1.4, PINK[(ti + (p[2] > 0.8 ? 2 : 0)) % 4], (edge ? 0.85 : 0.4) * tw);
        }
        const cnt = Math.round(tr.w / 9);
        for (let i = 0; i <= cnt; i++) {
          const x = g.cx + (i / cnt - 0.5) * tr.w;
          const bump = Math.abs(Math.sin((i / cnt) * Math.PI * (ti === 0 ? 14 : 10))) * u * 0.04;
          util.dot(ctx, x, tr.y - tr.h - bump, 2.6, [255, 250, 242], 0.9);
        }
      });
      ctx.globalCompositeOperation = 'source-over';

      // 蜡烛
      g.candles.forEach((c, i) => {
        const h = u * 0.2, w = Math.max(4, u * 0.022);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = i % 2 ? '#ffe7d6' : '#fff3e0';
        ctx.fillRect(c.x - w / 2, c.y - h, w, h);
        ctx.globalAlpha = 1;
        if (lit[i]) {
          const fl = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7) + level * 0.5;
          const sway = Math.sin(t * 5 + i) * w * 0.6 + level * w * 3;
          ctx.globalCompositeOperation = 'lighter';
          util.glow(ctx, c.x + sway * 0.3, c.y - h - u * 0.035, u * 0.03 * fl, [255, 196, 90], 0.9);
          util.dot(ctx, c.x + sway, c.y - h - u * 0.04, u * 0.016 * fl, [255, 244, 200], 1);
          ctx.globalCompositeOperation = 'source-over';
        } else {
          ctx.fillStyle = '#6b5a52';
          ctx.fillRect(c.x - 1, c.y - h - 4, 2, 4);
        }
      });

      // 烟
      ctx.globalCompositeOperation = 'lighter';
      for (const s of smoke) {
        util.dot(ctx, s.x, s.y, s.r, [200, 210, 225], 0.35 * (1 - s.age / s.life));
      }
      ctx.globalCompositeOperation = 'source-over';

      if (finished) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#fff6e2';
        ctx.textAlign = 'center';
        ctx.font = `600 ${Math.round(u * 0.16)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText('生日快乐', g.cx, g.topY - u * 0.42);
        ctx.globalAlpha = 1;
      }
    }
  };
}

/* ================= 3. 许愿签 ================= */
function wishGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const MAX = 20;
  let list = (store.get('wishes', []) || []).filter((w) => w && w.text).slice(0, MAX);
  let incoming = null;
  let lanterns = [];
  let t = 0;
  let input, note;

  try {
    const w = new URLSearchParams(location.search).get('w');
    if (w && w.length < 500) {
      const o = util.dec(w);
      const text = String(o.m || '').slice(0, 30);
      const name = String(o.n || '').slice(0, 12);
      if (text) incoming = { text, name };
    }
  } catch { /* 链接里的内容坏了就忽略 */ }

  function makeLantern(w, fromBottom) {
    return {
      text: w.text, name: w.name || '',
      x: 0.1 + Math.random() * 0.8,
      y: fromBottom ? 1.08 : Math.random() * 1.1,
      vy: 0.012 + Math.random() * 0.014,
      ph: Math.random() * 6.28,
      sz: 0.85 + Math.random() * 0.4,
      born: fromBottom ? t : -10
    };
  }

  function sync() {
    host.setScore(`已放飞 ${list.length}/${MAX}`);
  }

  function fly() {
    const text = input.value.trim().slice(0, 30);
    if (!text) { host.toast('先写一句愿望'); return; }
    if (list.length >= MAX) list.shift();
    const w = { text, name: '' };
    list.push(w);
    store.set('wishes', list);
    lanterns.push(makeLantern(w, true));
    input.value = '';
    sfx.ding();
    sync();
  }

  function share() {
    const last = incoming || list[list.length - 1];
    if (!last) { host.toast('先放飞一个愿望'); return; }
    const sp = new URLSearchParams(location.search);
    sp.set('w', util.enc({ n: last.name || '', m: last.text }));
    const url = `${location.origin}${location.pathname}?${sp.toString()}`;
    try { history.replaceState(null, '', url); } catch { /* 忽略 */ }
    const done = () => { note.textContent = '链接已复制，发给朋友，他打开就能看到这份祝福。'; host.toast('已复制祝福链接'); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => { note.textContent = url; });
    else { note.textContent = url; }
  }

  return {
    start() {
      lanterns = list.map((w) => makeLantern(w, false));
      if (incoming) {
        const l = makeLantern(incoming, false);
        l.x = 0.5; l.y = 0.36; l.sz = 1.5; l.vy = 0.004;
        lanterns.push(l);
        setTimeout(() => host.toast(`收到一份祝福：${incoming.name ? incoming.name + ' ' : ''}${incoming.text}`), 400);
      }
      input = document.createElement('input');
      input.className = 'gm-field';
      input.maxLength = 30;
      input.placeholder = '写下一句愿望（30 字以内）';
      input.autocomplete = 'off';
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') fly(); e.stopPropagation(); });
      const flyBtn = host.util.btn('放飞', 'wide');
      flyBtn.onclick = fly;
      const shareBtn = host.util.btn('复制祝福链接');
      shareBtn.onclick = share;
      const clearBtn = host.util.btn('清空');
      clearBtn.onclick = () => {
        list = [];
        store.set('wishes', []);
        lanterns = lanterns.filter((l) => l.text === incoming?.text);
        sfx.tap();
        sync();
      };
      note = document.createElement('p');
      note.className = 'gm-hint';
      note.style.cssText = 'width:100%;margin:4px 0 0';
      host.setUi(input, flyBtn, shareBtn, clearBtn, note);
      sync();
      host.setHint('写下的愿望会变成一盏孔明灯飘进夜空；复制链接发给朋友，他打开就能看到');
    },
    update(dt) {
      t += dt;
      for (const l of lanterns) {
        l.y -= l.vy * dt;
        if (l.y < -0.14) { l.y = 1.12; l.x = 0.1 + Math.random() * 0.8; }
      }
    },
    draw(ctx, W, H) {
      const base = Math.min(W, H);
      for (const l of lanterns) {
        const age = t - l.born;
        const pop = age < 0.6 ? 0.6 + 0.4 * (age / 0.6) : 1;
        const x = l.x * W + Math.sin(t * 0.6 + l.ph) * base * 0.02;
        const y = l.y * H;
        const s = base * 0.03 * l.sz * pop;
        ctx.globalCompositeOperation = 'lighter';
        util.glow(ctx, x, y, s * 0.9, [255, 196, 110], 0.55);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#ffd58a';
        ctx.beginPath();
        ctx.roundRect?.(x - s * 0.62, y - s * 0.8, s * 1.24, s * 1.6, s * 0.3);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        util.dot(ctx, x, y + s * 0.95, s * 0.22, [255, 240, 190], 0.95);
        ctx.globalCompositeOperation = 'source-over';

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff6e2';
        ctx.font = `500 ${Math.round(s * 0.56)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        const label = l.name ? `${l.name}：${l.text}` : l.text;
        ctx.fillText(label, x, y + s * 1.9, Math.min(W * 0.86, s * 16));
      }
    }
  };
}

export const GAMES_A = [
  {
    id: 'tree', name: '装饰圣诞树', badge: '树',
    desc: '把彩球、星星、铃铛挂到树上，挂满 12 个点亮树顶。',
    hint: '从下面选一个装饰，点一下树就能挂上去（也可以直接拖）',
    create: treeGame
  },
  {
    id: 'blow', name: '吹蜡烛', badge: '烛',
    desc: '对着麦克风吹气，把生日蛋糕上的蜡烛一根根吹灭。',
    hint: '点「开始吹气」后对着麦克风吹；没有麦克风就直接点蜡烛',
    create: blowGame
  },
  {
    id: 'wish', name: '许愿签', badge: '愿',
    desc: '写一句愿望，化作孔明灯飘进夜空，还能生成链接发给朋友。',
    hint: '写下的愿望会变成一盏孔明灯飘进夜空',
    create: wishGame
  }
];
