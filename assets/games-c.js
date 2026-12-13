// 小游戏 C 组：找彩蛋 / 手势挑战 / 粒子画板

/* ================= 7. 找彩蛋 ================= */
function eggGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const ROUNDS = 3;
  const PTS = Array.from({ length: 1300 }, () => {
    const u = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - u * u);
    return [Math.cos(a) * s, u, Math.sin(a) * s];
  });
  let yaw = 0, pitch = 0.15, drag = null;
  let egg = [0, 0, 1];
  let round = 1, t = 0, since = 0, over = false, sparks = [];
  let best = store.get('egg-best', 0) || 0;

  function newEgg() {
    const u = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - u * u);
    egg = [Math.cos(a) * s, u, Math.sin(a) * s];
    since = 0;
  }

  function reset() {
    round = 1; t = 0; over = false; sparks = [];
    yaw = Math.random() * 6; pitch = 0.15;
    newEgg();
    host.setHint('拖动旋转这个粒子球，把藏在里面的金蛋转到正面，点它一下');
    sync();
  }

  function sync() {
    host.setScore(over ? `总用时 ${t.toFixed(1)} 秒` : `第 ${round}/${ROUNDS} 关 · ${t.toFixed(1)} 秒`);
  }

  function proj(v, R, cx, cy) {
    const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = v[0] * cy1 + v[2] * sy1;
    const z1 = -v[0] * sy1 + v[2] * cy1;
    const y2 = v[1] * cp - z1 * sp;
    const z2 = v[1] * sp + z1 * cp;
    return { x: cx + x1 * R, y: cy + y2 * R, z: z2 };
  }

  function spark(x, y) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.28, s = 1.5 + Math.random() * 3.5;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.6 + Math.random() * 0.6, c: [255, 214, 107] });
    }
  }

  return {
    start() {
      const again = host.util.btn('重新开始');
      again.onclick = reset;
      host.setUi(again);
      reset();
    },
    onDown(x, y) {
      if (over) { reset(); return; }
      drag = { x, y, moved: 0 };
      const R = Math.min(host.W, host.H) * 0.34;
      const p = proj(egg, R, host.W / 2, host.H * 0.52);
      const hitR = Math.max(30, R * 0.16);
      if (p.z > 0.12 && Math.hypot(p.x - x, p.y - y) < hitR) {
        sfx.ding();
        spark(p.x, p.y);
        if (round >= ROUNDS) {
          over = true;
          if (!best || t < best) { best = Number(t.toFixed(1)); store.set('egg-best', best); }
          setTimeout(() => sfx.win(), 250);
          host.setHint('三颗都找到了 · 点一下画面再来');
          host.toast(`找彩蛋 ${t.toFixed(1)} 秒`);
        } else {
          round++;
          newEgg();
          host.toast('找到一颗！');
        }
        sync();
      } else if (p.z > 0.12) sfx.pop();
    },
    onMove(x, y) {
      if (!drag || over) return;
      const dx = x - drag.x, dy = y - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.008;
      pitch = util.clamp(pitch + dy * 0.008, -1.2, 1.2);
      drag.x = x; drag.y = y;
    },
    onUp() { drag = null; },
    onKey(e) {
      const k = e.key;
      if (k === 'ArrowLeft') yaw -= 0.12;
      else if (k === 'ArrowRight') yaw += 0.12;
      else if (k === 'ArrowUp') pitch = util.clamp(pitch - 0.1, -1.2, 1.2);
      else if (k === 'ArrowDown') pitch = util.clamp(pitch + 0.1, -1.2, 1.2);
      else if ((k === ' ' || k === 'Enter') && over) reset();
    },
    update(dt) {
      t += dt;
      since += dt;
      if (!drag && !over) yaw += 0.22 * dt;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.x += s.vx; s.y += s.vy;
      }
      sync();
    },
    draw(ctx, W, H) {
      const R = Math.min(W, H) * 0.34;
      const cx = W / 2, cy = H * 0.52;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < PTS.length; i++) {
        const p = proj(PTS[i], R, cx, cy);
        const a = p.z > 0 ? 0.2 + 0.6 * p.z : 0.06;
        util.dot(ctx, p.x, p.y, 1.1 + (p.z > 0 ? p.z * 1.2 : 0), i % 5 === 0 ? [255, 226, 160] : [143, 200, 255], a);
      }
      // 金蛋
      const e = proj(egg, R, cx, cy);
      if (e.z > 0.05) {
        const size = R * (0.105 - (round - 1) * 0.018) * (since > 12 ? 1 + 0.25 * Math.sin(since * 6) : 1);
        const a = Math.min(1, e.z * 1.6);
        util.glow(ctx, e.x, e.y, size, [255, 214, 107], 0.6 * a);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffd66b';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, size * 0.72, size, 0, 0, 6.3);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath();
        ctx.ellipse(e.x - size * 0.22, e.y - size * 0.3, size * 0.18, size * 0.28, -0.4, 0, 6.3);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
      }
      for (const s of sparks) util.dot(ctx, s.x, s.y, 1.8, s.c, 1 - s.age / s.life);
      ctx.globalCompositeOperation = 'source-over';

      ctx.textAlign = 'center';
      if (over) {
        ctx.fillStyle = '#fff6e2';
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.06)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`${t.toFixed(1)} 秒`, cx, cy - R * 0.2);
        ctx.fillStyle = '#ecce9f';
        ctx.font = `400 ${Math.round(Math.min(W, H) * 0.03)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(best ? `最快纪录 ${best} 秒` : '点一下画面再来', cx, cy + R * 0.1);
      }
    }
  };
}

/* ================= 8. 手势挑战 ================= */
function gestureGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const ROUND = 15;
  let count = 0, last = null, t = 0, started = false, over = false;
  let best = store.get('gesture-best', 0) || 0;
  let camBtn = null, camLabel = '';

  function sync() {
    const left = Math.max(0, Math.ceil(ROUND - t));
    host.setScore(started && !over ? `剩 ${left} 秒` : `最高 ${Math.max(best, count)}`);
  }

  function reset() {
    count = 0; last = null; t = 0; started = false; over = false;
    host.setHint('在「握拳」和「张开手掌」之间来回切换，15 秒看能做多少次');
    sync();
  }

  function hit(g) {
    if (over) return;
    if (!started) started = true;
    if (g !== last) {
      if (last) { count++; sfx.tap(); }
      last = g;
    }
    sync();
  }

  const hook = (g) => { if (g === 'FIST' || g === 'OPEN') hit(g); };

  return {
    start() {
      host.app.gameGestureHook = hook;
      const fist = host.util.btn('握拳', 'wide');
      fist.onclick = () => hit('FIST');
      const open = host.util.btn('张开手掌', 'wide');
      open.onclick = () => hit('OPEN');
      camBtn = host.util.btn('开启摄像头');
      camBtn.onclick = () => {
        if (host.app.stream) host.app.stopCamera?.();
        else host.app.toggleCamera?.();
      };
      const again = host.util.btn('重新开始');
      again.onclick = reset;
      host.setUi(fist, open, camBtn, again);
      reset();
    },
    stop() {
      if (host.app.gameGestureHook === hook) host.app.gameGestureHook = null;
    },
    update(dt) {
      if (started && !over) {
        t += dt;
        if (t >= ROUND) {
          over = true;
          if (count > best) { best = count; store.set('gesture-best', best); }
          sfx.win();
          host.setHint('结束 · 点「重新开始」再来');
          host.toast(`手势挑战 ${count} 次`);
        }
      }
      const on = !!host.app.stream;
      const label = on ? '关闭摄像头' : '开启摄像头';
      if (camBtn && camLabel !== label) { camLabel = label; camBtn.textContent = label; }
      sync();
    },
    draw(ctx, W, H) {
      const cx = W / 2, cy = H * 0.46;
      const u = Math.min(W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff6e2';
      ctx.font = `700 ${Math.round(u * 0.2)}px "DIN Alternate","Bahnschrift",system-ui,sans-serif`;
      ctx.fillText(String(count), cx, cy);
      ctx.font = `500 ${Math.round(u * 0.04)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
      ctx.fillStyle = '#ecce9f';
      const label = last === 'FIST' ? '握拳' : last === 'OPEN' ? '张开手掌' : started ? '换个手势' : '先做一个手势开始';
      ctx.fillText(label, cx, cy + u * 0.07);

      // 进度条
      const bw = Math.min(W * 0.7, 420), bx = cx - bw / 2, by = cy + u * 0.13;
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#ecce9f';
      ctx.beginPath(); ctx.roundRect?.(bx, by, bw, 6, 3); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ecce9f';
      ctx.beginPath(); ctx.roundRect?.(bx, by, bw * Math.min(1, t / ROUND), 6, 3); ctx.fill();

      if (!host.app.stream) {
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = '#9fb0c8';
        ctx.font = `400 ${Math.round(u * 0.028)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText('没开摄像头也能玩：直接点下面的「握拳」「张开手掌」', cx, by + u * 0.06);
        ctx.globalAlpha = 1;
      }
      if (over) {
        ctx.fillStyle = '#ecce9f';
        ctx.font = `500 ${Math.round(u * 0.036)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`最高纪录 ${best} 次`, cx, by + u * 0.12);
      }
    }
  };
}

/* ================= 9. 粒子画板 ================= */
function drawGame(host) {
  const { util, sfx } = host;
  const COLORS = [
    { c: [255, 92, 112], name: '红' }, { c: [255, 196, 92], name: '金' },
    { c: [110, 255, 160], name: '绿' }, { c: [110, 200, 255], name: '蓝' },
    { c: [180, 120, 255], name: '紫' }, { c: [255, 255, 255], name: '白' }
  ];
  const MAX = 4000;
  let parts = [], color = COLORS[0].c, idx = 0, drawing = false, lastPt = null, t = 0;
  let swatches = [];

  function pick(i) {
    idx = (i + COLORS.length) % COLORS.length;
    color = COLORS[idx].c;
    swatches.forEach((b, k) => b.setAttribute('aria-pressed', String(k === idx)));
  }

  function emit(x, y) {
    for (let i = 0; i < 3; i++) {
      if (parts.length >= MAX) parts.shift();
      parts.push({
        x: x + (Math.random() - 0.5) * 5, y: y + (Math.random() - 0.5) * 5,
        vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7 - 0.12,
        age: 0, life: 2.6 + Math.random() * 1.8, c: color, r: 1.4 + Math.random() * 1.8
      });
    }
  }

  function stroke(x, y) {
    if (!lastPt) { emit(x, y); lastPt = { x, y }; return; }
    const d = Math.hypot(x - lastPt.x, y - lastPt.y);
    const steps = Math.max(1, Math.ceil(d / 6));
    for (let i = 1; i <= steps; i++) {
      emit(lastPt.x + ((x - lastPt.x) * i) / steps, lastPt.y + ((y - lastPt.y) * i) / steps);
    }
    lastPt = { x, y };
  }

  function render(ctx, a = 1) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const f = 1 - p.age / p.life;
      util.glow(ctx, p.x, p.y, p.r, p.c, f * a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function save() {
    const cv = document.createElement('canvas');
    const w = host.W, h = host.H;
    cv.width = Math.round(w); cv.height = Math.round(h);
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.7);
    g.addColorStop(0, '#141d38'); g.addColorStop(0.5, '#0b1124'); g.addColorStop(1, '#060913');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (const p of parts) util.glow(c, p.x, p.y, p.r, p.c, 1 - p.age / p.life);
    try {
      const a = document.createElement('a');
      a.download = '粒子画板.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      host.toast('已保存图片');
    } catch { host.toast('这个浏览器不支持保存图片'); }
  }

  const hook = (g) => { if (g === 'FIST') { pick(idx + 1); sfx.tap(); host.toast('颜色：' + COLORS[idx].name); } };

  return {
    start() {
      host.app.gameGestureHook = hook;
      const tray = document.createElement('div');
      tray.className = 'gm-tray';
      swatches = COLORS.map((k, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'gm-chip';
        b.title = k.name;
        b.setAttribute('aria-label', k.name + '色');
        b.style.background = `radial-gradient(circle at 35% 30%,#fff,rgb(${k.c.join(',')}) 55%)`;
        b.setAttribute('aria-pressed', String(i === idx));
        b.onclick = () => pick(i);
        tray.append(b);
        return b;
      });
      const clear = host.util.btn('清除');
      clear.onclick = () => { parts = []; sfx.tap(); };
      const saveBtn = host.util.btn('保存图片');
      saveBtn.onclick = save;
      host.setUi(tray, clear, saveBtn);
      host.setHint('在画面上拖动就能画；开了摄像头的话握拳切换颜色');
    },
    stop() {
      if (host.app.gameGestureHook === hook) host.app.gameGestureHook = null;
    },
    onDown(x, y) { drawing = true; lastPt = null; stroke(x, y); },
    onMove(x, y) { if (drawing) stroke(x, y); },
    onUp() { drawing = false; lastPt = null; },
    onKey(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= COLORS.length) pick(n - 1);
      else if (e.key === 'c' || e.key === 'C') parts = [];
    },
    update(dt) {
      t += dt;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age >= p.life) { parts.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy;
      }
    },
    draw(ctx) {
      if (!parts.length) {
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#9fb0c8';
        ctx.font = `400 ${Math.round(Math.min(host.W, host.H) * 0.035)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText('在这里拖动，画出你的第一笔', host.W / 2, host.H * 0.48);
        ctx.globalAlpha = 1;
      }
      render(ctx);
    }
  };
}

export const GAMES_C = [
  {
    id: 'egg', name: '找彩蛋', badge: '蛋',
    desc: '拖动旋转粒子球，把藏在里面的金蛋转到正面再点它，连找三颗。',
    hint: '拖动旋转这个粒子球，把藏在里面的金蛋转到正面，点它一下',
    create: eggGame
  },
  {
    id: 'gesture', name: '手势挑战', badge: '手',
    desc: '在握拳和张开手掌之间来回切换，15 秒看你能做多少次。',
    hint: '在「握拳」和「张开手掌」之间来回切换，15 秒看能做多少次',
    create: gestureGame
  },
  {
    id: 'draw', name: '粒子画板', badge: '画',
    desc: '手指划过留下发光粒子轨迹，可以换颜色、保存成图片。',
    hint: '在画面上拖动就能画；开了摄像头的话握拳切换颜色',
    create: drawGame
  }
];
