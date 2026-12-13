// FSD 实景 · V15：程序化街景巡航（北京 → 上海 → 广州），HUD 与原站一致。
// 街景为自绘程序化道路与天际线，不含原站的第三方实景照片与车模。
const CITIES = [
  { key: '1', name: '北京', road: '长安街', dest: '天安门', sky: ['#8fb0d6', '#d8e4f0'], far: '#9fb3c8', near: '#b9c6d4', accent: '#c8402f' },
  { key: '2', name: '上海', road: '外滩', dest: '陆家嘴', sky: ['#7fa6d8', '#e6edf5'], far: '#93aac6', near: '#aebfd2', accent: '#3a82ff' },
  { key: '3', name: '广州', road: '珠江新城', dest: '广州塔', sky: ['#86a8cf', '#e9eef4'], far: '#98b0c4', near: '#b4c4d3', accent: '#2fae70' }
];

const HTML = `
<div id="fsd-prnd" class="sh">P R N <b>D</b><i>▮▮▮▯ 81%</i></div>
<div id="fsd-spd" class="sh">42</div><div id="fsd-unit" class="sh">km/h</div>
<div id="fsd-sd">自动辅助驾驶<small class="sh">标准 · 实景</small></div>
<div id="fsd-lim">60</div>
<div id="fsd-nav" class="sh"><svg id="fsd-navi" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V6M6.5 11.5 12 6l5.5 5.5"/></svg><div><span id="fsd-navt">300 米</span><small id="fsd-navs">长安街</small></div></div>
<div id="fsd-tr" class="sh"><span id="fsd-clock">14:20</span>　☀ 6°C</div>
<div id="fsd-btnl"><span data-act="exit">‹ 返回首页</span><span data-act="photo">◉ 拍照</span></div>
<div id="fsd-cards"><div>♪ 节日歌单<small>FSD 实景 · 正在播放</small></div><div><span id="fsd-dest">前往 广州塔</span><small id="fsd-destt">北京 → 上海 → 广州 · 2,140 公里</small><div class="bar"></div></div></div>
<div id="fsd-dock">🚘 <span>‹</span><b>22</b><span>›</span> ♨ 📞 ▶ ✱ ◉ ▦ ♫ <span>🔊</span></div>
<div id="fsd-ghint"><b id="fsd-gico">🚘</b><span id="fsd-gtxt">自动巡航 · 北京 → 上海 → 广州 循环</span><i id="fsd-gcity">北京 · 长安街</i></div>
<div id="fsd-ghelp">✋ 张开手掌（爆散）下一城 · ✊ 握拳 停车 / 继续<br>♥ 比心 心形开场 · 🤏 捏合 拍照<br>👍 竖拇指 切换 实景 / 粒子 模式<br>不开摄像头也会一直循环：北京 → 上海 → 广州</div>
<div id="fsd-cityb"><span data-k="heart">♥ 比心 · 心形开场</span><span data-k="1">① 北京</span><span data-k="2">② 上海</span><span data-k="3">③ 广州</span><span data-k="next">✋ 爆散 · 下一城</span><span data-k="pause">✊ 握拳 · 停车/继续</span></div>
<div id="fsd-tools">
  <button type="button" class="fsd-tool" data-act="hideui" aria-label="隐藏界面" title="隐藏全部界面（点画面或 Esc 恢复）"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 2.8l18.4 18.4"/><path d="M10.4 5.3A10.6 10.6 0 0 1 12 5.1c5.2 0 9.2 4.2 9.2 6.9 0 .9-.6 2-1.6 3.1"/><path d="M6.5 7.6C4.4 9.1 2.8 10.9 2.8 12c0 2 4.1 6.9 9.2 6.9 1.6 0 3-.4 4.2-1.1"/></svg><i>隐藏</i></button>
</div>
<div id="fsd-preload" hidden>实景加载 0%</div>
<div id="fsd-restore">点一下画面，恢复界面</div>
<div id="fsd-exitv"><div>✊ 握拳 · 返回圣诞展台</div></div>
<div id="fsd-fade"></div><div id="fsd-swap"></div><div id="fsd-flash"></div>
<div class="fsd-loading"><div>正在载入 FSD 实景街景…</div><div class="fsd-bar"><i></i></div><small>首次约 5 MB，之后秒开</small><button type="button" data-act="exit">返回首页</button></div>`;

export function createStreet({ onExit, onPhoto } = {}) {
  const layer = document.createElement('div');
  layer.className = 'fsd-layer fsd-theme';
  layer.hidden = true;
  layer.innerHTML = `<canvas class="fsd-canvas"></canvas>` + HTML;
  document.body.append(layer);
  const q = (s) => layer.querySelector(s);
  const canvas = q('.fsd-canvas');
  const ctx = canvas.getContext('2d');
  const loading = q('.fsd-loading');
  const bar = q('.fsd-bar i');
  const swap = q('#fsd-swap');
  const flash = q('#fsd-flash');
  const fade = q('#fsd-fade');

  let W = 0, H = 0, dpr = 1;
  let active = false, raf = 0, last = 0;
  let cityIdx = 0;
  let paused = false;
  let clean = false;
  let z = 0;           // 路面滚动
  let speed = 42;
  let heart = 0;       // 心形开场计时
  let curve = 0;
  let autoTimer = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = layer.clientWidth || window.innerWidth;
    H = layer.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setCity(i, announce = true) {
    cityIdx = (i + CITIES.length) % CITIES.length;
    const c = CITIES[cityIdx];
    q('#fsd-gcity').textContent = `${c.name} · ${c.road}`;
    q('#fsd-navs').textContent = c.road;
    q('#fsd-dest').textContent = `前往 ${c.dest}`;
    layer.querySelectorAll('#fsd-cityb span').forEach((n) => n.classList.toggle('on', n.dataset.k === c.key));
    if (announce) {
      swap.style.opacity = '1';
      setTimeout(() => { swap.style.opacity = '0'; }, 320);
    }
  }

  function nextCity() { setCity(cityIdx + 1); }

  function draw(dt) {
    const c = CITIES[cityIdx];
    const hz = H * 0.46;
    // 天空
    const g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, c.sky[0]); g.addColorStop(1, c.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
    // 远景天际线
    const shift = (z * 0.6) % 1;
    for (let layer2 = 0; layer2 < 2; layer2++) {
      const base = hz - (layer2 ? 0 : 6);
      const color = layer2 ? c.near : c.far;
      const n = layer2 ? 26 : 18;
      for (let i = -1; i < n; i++) {
        const seed = i + Math.floor(z * (layer2 ? 0.6 : 0.3));
        const h = (layer2 ? 60 : 34) + ((seed * 97) % 53) * (layer2 ? 1.3 : 1);
        const w = W / n * 1.05;
        const x = (i + (layer2 ? shift : shift * 0.5)) * (W / n);
        ctx.fillStyle = color;
        ctx.fillRect(x, base - h, w, h + 4);
        if (cityIdx === 2 && !layer2 && i % 7 === 3) {
          // 广州塔
          ctx.fillRect(x + w * 0.4, base - h - 60, 6, 60);
          ctx.fillRect(x + w * 0.4 - 8, base - h - 62, 22, 5);
        }
      }
    }
    // 路面
    const road = ctx.createLinearGradient(0, hz, 0, H);
    road.addColorStop(0, '#5b6470'); road.addColorStop(1, '#3b424c');
    ctx.fillStyle = road; ctx.fillRect(0, hz, W, H - hz);
    // 车道线（透视）
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    for (let lane = -2; lane <= 2; lane++) {
      const x0 = W / 2 + lane * W * 0.045 + curve * 20;
      const x1 = W / 2 + lane * W * 0.36 + curve * 160;
      ctx.lineWidth = lane === 0 ? 2 : 3;
      ctx.beginPath(); ctx.moveTo(x0, hz); ctx.lineTo(x1, H); ctx.stroke();
    }
    ctx.setLineDash([26, 30]);
    ctx.lineDashOffset = -(z * 260) % 56;
    ctx.strokeStyle = 'rgba(255,220,120,.9)';
    ctx.lineWidth = 4;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(W / 2 + s * W * 0.022 + curve * 20, hz);
      ctx.lineTo(W / 2 + s * W * 0.19 + curve * 160, H);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // 规划带
    ctx.fillStyle = 'rgba(74,141,255,.28)';
    ctx.beginPath();
    ctx.moveTo(W / 2 - W * 0.03 + curve * 20, hz);
    ctx.lineTo(W / 2 + W * 0.03 + curve * 20, hz);
    ctx.lineTo(W / 2 + W * 0.2 + curve * 160, H);
    ctx.lineTo(W / 2 - W * 0.2 + curve * 160, H);
    ctx.closePath(); ctx.fill();
    // 前车
    const cy = hz + (H - hz) * 0.34;
    const cw = W * 0.11;
    ctx.fillStyle = '#20242b';
    ctx.beginPath();
    ctx.roundRect(W / 2 - cw / 2 + curve * 60, cy - cw * 0.34, cw, cw * 0.34, 6);
    ctx.fill();
    ctx.fillStyle = '#c9302c';
    ctx.fillRect(W / 2 - cw / 2 + curve * 60 + 4, cy - cw * 0.2, cw - 8, 4);
    // 心形开场
    if (heart > 0) {
      heart -= dt;
      ctx.save();
      ctx.translate(W / 2, H * 0.3);
      ctx.scale(Math.min(1, (2.4 - heart) * 2) * W / 900, Math.min(1, (2.4 - heart) * 2) * W / 900);
      ctx.fillStyle = 'rgba(255,79,120,.85)';
      ctx.beginPath();
      for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.05) {
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        ctx.lineTo(x * 6, y * 6);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  function hud() {
    const now = new Date();
    q('#fsd-clock').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    q('#fsd-spd').textContent = String(paused ? 0 : Math.round(speed));
    layer.classList.toggle('fsd-paused', paused);
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!paused) {
      z += dt * 1.1;
      curve = Math.sin(z * 0.35) * 0.5;
      autoTimer += dt;
      if (autoTimer > 26) { autoTimer = 0; nextCity(); }
    }
    draw(dt);
    hud();
    raf = requestAnimationFrame(loop);
  }

  layer.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]');
    const key = e.target.closest('[data-k]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'exit') { onExit && onExit(); return; }
      if (a === 'photo') { snap(); return; }
      if (a === 'hideui') { clean = true; layer.classList.add('fsd-clean'); return; }
    }
    if (key) {
      const k = key.dataset.k;
      if (k === 'heart') { heart = 2.4; return; }
      if (k === 'next') { nextCity(); return; }
      if (k === 'pause') { paused = !paused; return; }
      setCity(Number(k) - 1);
      return;
    }
    if (clean) { clean = false; layer.classList.remove('fsd-clean'); }
  });
  window.addEventListener('keydown', (e) => { if (active && e.key === 'Escape' && clean) { clean = false; layer.classList.remove('fsd-clean'); } });
  window.addEventListener('resize', resize);

  function snap() {
    flash.style.opacity = '0.9';
    setTimeout(() => { flash.style.opacity = '0'; }, 120);
    try {
      const url = canvas.toDataURL('image/jpeg', 0.85);
      onPhoto && onPhoto(url, `${CITIES[cityIdx].name} · ${CITIES[cityIdx].road}`);
    } catch (e) { /* 忽略 */ }
  }

  return {
    layer,
    get active() { return active; },
    show() {
      if (active) return;
      active = true;
      layer.hidden = false;
      resize();
      loading.classList.remove('done');
      let p = 0;
      const t = setInterval(() => {
        p = Math.min(100, p + 20);
        bar.style.width = p + '%';
        if (p >= 100) {
          clearInterval(t);
          loading.classList.add('done');
        }
      }, 90);
      setCity(0, false);
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    hide() {
      active = false;
      layer.hidden = true;
      cancelAnimationFrame(raf);
      heart = 0;
    },
    nextCity,
    setCity,
    snap,
    togglePause() { paused = !paused; },
    heart() { heart = 2.4; }
  };
}
