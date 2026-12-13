// 小游戏 B 组：粒子贪吃蛇 / 节奏挑战 / 点击放烟花

/* ================= 4. 粒子贪吃蛇 ================= */
function snakeGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const N = 18;
  let cell = 20, ox = 0, oy = 0;
  let snake = [], dir = { x: 1, y: 0 }, queue = [], food = { x: 12, y: 9 };
  let score = 0, best = store.get('snake-best', 0) || 0;
  let over = false, stepAcc = 0, speed = 7, t = 0;
  let swipe = null;

  function layout(W, H) {
    const board = Math.min(W * 0.92, H * 0.62);
    cell = Math.max(8, Math.floor(board / N));
    ox = (W - cell * N) / 2;
    oy = Math.max(H * 0.16, (H - cell * N) / 2 - H * 0.04);
  }

  function placeFood() {
    for (let i = 0; i < 200; i++) {
      const f = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
      if (!snake.some((s) => s.x === f.x && s.y === f.y)) { food = f; return; }
    }
  }

  function sync() {
    host.setScore(`得分 ${score} · 最高 ${Math.max(best, score)}`);
  }

  function reset() {
    snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
    dir = { x: 1, y: 0 };
    queue = [];
    score = 0; over = false; stepAcc = 0; speed = 7;
    placeFood();
    host.setHint('滑动屏幕、点方向键或用键盘方向键控制');
    sync();
  }

  function turn(nx, ny) {
    if (over) return;
    const last = queue[queue.length - 1] || dir;
    if (last.x === -nx && last.y === -ny) return;
    if (last.x === nx && last.y === ny) return;
    if (queue.length < 2) queue.push({ x: nx, y: ny });
  }

  function step() {
    if (queue.length) dir = queue.shift();
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.some((s) => s.x === head.x && s.y === head.y)) {
      over = true;
      if (score > best) { best = score; store.set('snake-best', best); }
      sfx.fail();
      host.setHint('撞到了 · 点一下画面或「重新开始」再来');
      sync();
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++;
      speed = Math.min(14, 7 + score * 0.35);
      sfx.ding();
      placeFood();
      sync();
    } else snake.pop();
  }

  return {
    start() {
      const pad = document.createElement('div');
      pad.className = 'gm-dpad';
      const mk = (d, label, nx, ny) => {
        const b = host.util.btn(label);
        b.dataset.dir = d;
        b.setAttribute('aria-label', label);
        b.onclick = () => turn(nx, ny);
        pad.append(b);
      };
      mk('up', '↑', 0, -1);
      mk('left', '←', -1, 0);
      mk('down', '↓', 0, 1);
      mk('right', '→', 1, 0);
      const again = host.util.btn('重新开始');
      again.onclick = reset;
      host.setUi(pad, again);
      reset();
    },
    resize(W, H) { layout(W, H); },
    onDown(x, y) {
      if (over) { reset(); return; }
      swipe = { x, y };
    },
    onMove(x, y) {
      if (!swipe) return;
      const dx = x - swipe.x, dy = y - swipe.y;
      if (Math.hypot(dx, dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
      else turn(0, dy > 0 ? 1 : -1);
      swipe = { x, y };
    },
    onUp() { swipe = null; },
    onKey(e) {
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') turn(0, -1);
      else if (k === 'ArrowDown' || k === 's' || k === 'S') turn(0, 1);
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') turn(-1, 0);
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') turn(1, 0);
      else if ((k === ' ' || k === 'Enter') && over) reset();
    },
    update(dt) {
      t += dt;
      if (over) return;
      stepAcc += dt;
      while (stepAcc >= 1 / speed && !over) { stepAcc -= 1 / speed; step(); }
    },
    draw(ctx, W, H) {
      layout(W, H);
      const size = cell * N;
      // 棋盘底
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = 'rgba(10,16,34,.72)';
      ctx.beginPath();
      ctx.roundRect?.(ox - 6, oy - 6, size + 12, size + 12, 12);
      ctx.fill();
      ctx.globalAlpha = 0.07;
      ctx.strokeStyle = '#ecce9f';
      ctx.lineWidth = 1;
      for (let i = 1; i < N; i++) {
        ctx.beginPath();
        ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + size);
        ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + size, oy + i * cell);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.globalCompositeOperation = 'lighter';
      // 食物：一颗跳动的星
      const fx = ox + (food.x + 0.5) * cell, fy = oy + (food.y + 0.5) * cell;
      const pulse = 1 + 0.2 * Math.sin(t * 6);
      util.glow(ctx, fx, fy, cell * 0.26 * pulse, [255, 214, 107], 0.9);
      util.dot(ctx, fx, fy, cell * 0.16 * pulse, [255, 244, 200], 1);
      // 蛇身：每节由几颗粒子组成
      snake.forEach((s, i) => {
        const cx = ox + (s.x + 0.5) * cell, cy = oy + (s.y + 0.5) * cell;
        const k = 1 - i / Math.max(1, snake.length);
        const c = i === 0 ? [255, 255, 255] : [110, 228, 200];
        util.glow(ctx, cx, cy, cell * (i === 0 ? 0.3 : 0.22), c, i === 0 ? 0.85 : 0.25 + 0.4 * k);
        for (let j = 0; j < 4; j++) {
          const a = t * 2 + i * 0.6 + (j * Math.PI) / 2;
          util.dot(ctx, cx + Math.cos(a) * cell * 0.16, cy + Math.sin(a) * cell * 0.16, Math.max(1.2, cell * 0.09), c, 0.5 + 0.5 * k);
        }
      });
      ctx.globalCompositeOperation = 'source-over';

      if (over) {
        ctx.globalAlpha = 0.86;
        ctx.fillStyle = 'rgba(6,9,19,.72)';
        ctx.fillRect(ox - 6, oy - 6, size + 12, size + 12);
        ctx.fillStyle = '#fff6e2';
        ctx.textAlign = 'center';
        ctx.font = `600 ${Math.round(cell * 1.5)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`得分 ${score}`, ox + size / 2, oy + size / 2 - cell * 0.3);
        ctx.font = `400 ${Math.round(cell * 0.8)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillStyle = '#ecce9f';
        ctx.fillText(score >= best && score > 0 ? '新纪录！点一下再来' : `最高 ${best} · 点一下再来`, ox + size / 2, oy + size / 2 + cell * 1.1);
        ctx.globalAlpha = 1;
      }
    }
  };
}

/* ================= 5. 节奏挑战 ================= */
function rhythmGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const LANES = 3;
  const BEAT = 60 / 96;
  const ROUND = 30;
  const FALL = 1.5;
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const BASS = [130.81, 146.83, 164.81, 196.0];
  let notes = [], t = 0, score = 0, combo = 0, maxCombo = 0, hit = 0, miss = 0;
  let over = false, started = false, best = store.get('rhythm-best', 0) || 0;
  let judge = { text: '', age: 9, color: [255, 255, 255] };
  let bassIdx = 0;

  function build() {
    notes = [];
    const total = Math.floor(ROUND / BEAT);
    for (let i = 4; i < total - 1; i++) {
      const dens = i < 14 ? 0.5 : 0.78;
      if (Math.random() < dens) {
        notes.push({ t: i * BEAT, lane: Math.floor(Math.random() * LANES), done: false, sounded: false, f: SCALE[Math.floor(Math.random() * SCALE.length)] });
      }
    }
  }

  function reset() {
    build();
    t = 0; score = 0; combo = 0; maxCombo = 0; hit = 0; miss = 0;
    over = false; started = false; bassIdx = 0;
    judge = { text: '', age: 9, color: [255, 255, 255] };
    host.setHint('音符落到线上时点对应的轨道（三条轨道从左到右）');
    sync();
  }

  function sync() {
    const left = Math.max(0, Math.ceil(ROUND - t));
    host.setScore(`得分 ${score} · 剩 ${left} 秒`);
  }

  function board(W, H) {
    const w = Math.min(W * 0.92, 520);
    const x = (W - w) / 2;
    return { x, w, lane: w / LANES, top: H * 0.2, line: H * 0.74 };
  }

  function tap(lane) {
    if (over) { reset(); return; }
    if (!started) { started = true; return; }
    let bestNote = null, bd = 0.2;
    for (const n of notes) {
      if (n.done || n.lane !== lane) continue;
      const d = Math.abs(n.t - t);
      if (d < bd) { bd = d; bestNote = n; }
    }
    if (!bestNote) { sfx.pop(); return; }
    bestNote.done = true;
    const perfect = bd < 0.085;
    hit++;
    combo++;
    maxCombo = Math.max(maxCombo, combo);
    score += Math.round((perfect ? 100 : 60) * (1 + Math.min(combo, 20) * 0.1));
    judge = { text: perfect ? '完美' : '不错', age: 0, color: perfect ? [255, 214, 107] : [143, 232, 255] };
    host.tone(bestNote.f, 0.22, 'triangle', 0.11);
    sync();
  }

  return {
    start() {
      const again = host.util.btn('重新开始');
      again.onclick = reset;
      host.setUi(again);
      reset();
    },
    onDown(x) {
      const b = board(host.W, host.H);
      if (x < b.x - 30 || x > b.x + b.w + 30) return;
      tap(util.clamp(Math.floor((x - b.x) / b.lane), 0, LANES - 1));
    },
    onKey(e) {
      const k = e.key.toLowerCase();
      const map = { a: 0, s: 1, d: 2, '1': 0, '2': 1, '3': 2, arrowleft: 0, arrowdown: 1, arrowright: 2 };
      if (k in map) tap(map[k]);
      else if ((k === ' ' || k === 'enter') && over) reset();
    },
    update(dt) {
      if (!started || over) return;
      t += dt;
      // 旋律：音符到点自动发声，玩家跟着拍
      for (const n of notes) {
        if (!n.sounded && t >= n.t) { n.sounded = true; if (!n.done) host.tone(n.f, 0.16, 'sine', 0.05); }
        if (!n.done && t - n.t > 0.2) {
          n.done = true;
          miss++;
          combo = 0;
          judge = { text: '漏了', age: 0, color: [255, 120, 130] };
        }
      }
      const beat = Math.floor(t / BEAT);
      if (beat !== bassIdx && beat % 4 === 0 && t < ROUND) {
        bassIdx = beat;
        host.tone(BASS[(beat / 4) % BASS.length], 0.4, 'sine', 0.09);
      }
      judge.age += dt;
      if (t >= ROUND) {
        over = true;
        if (score > best) { best = score; store.set('rhythm-best', best); }
        sfx.win();
        host.setHint('结束 · 点一下画面再来一局');
        host.toast(`节奏挑战 ${score} 分`);
      }
      sync();
    },
    draw(ctx, W, H) {
      const b = board(W, H);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = 'rgba(10,16,34,.7)';
      ctx.beginPath();
      ctx.roundRect?.(b.x, b.top - 20, b.w, b.line - b.top + 60, 16);
      ctx.fill();
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = '#ecce9f';
      for (let i = 1; i < LANES; i++) {
        ctx.beginPath();
        ctx.moveTo(b.x + i * b.lane, b.top - 10);
        ctx.lineTo(b.x + i * b.lane, b.line + 20);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#ecce9f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 6, b.line);
      ctx.lineTo(b.x + b.w - 6, b.line);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.globalAlpha = 1;

      const speed = (b.line - b.top) / FALL;
      ctx.globalCompositeOperation = 'lighter';
      for (const n of notes) {
        if (n.done) continue;
        const dt = n.t - t;
        if (dt > FALL || dt < -0.25) continue;
        const y = b.line - dt * speed;
        const x = b.x + n.lane * b.lane + b.lane / 2;
        const c = [143, 232, 255];
        util.glow(ctx, x, y, Math.min(b.lane * 0.2, 20), c, 0.75);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#dff6ff';
        ctx.beginPath();
        ctx.roundRect?.(x - b.lane * 0.3, y - 8, b.lane * 0.6, 16, 8);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
      }
      // 判定线上的三个拍点
      for (let i = 0; i < LANES; i++) {
        util.dot(ctx, b.x + i * b.lane + b.lane / 2, b.line, 5, [236, 206, 159], 0.7);
      }
      ctx.globalCompositeOperation = 'source-over';

      ctx.textAlign = 'center';
      if (!started && !over) {
        ctx.fillStyle = '#fff6e2';
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.045)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText('点一下任意轨道开始', W / 2, (b.top + b.line) / 2);
      }
      if (judge.age < 0.6) {
        ctx.globalAlpha = 1 - judge.age / 0.6;
        ctx.fillStyle = `rgb(${judge.color.join(',')})`;
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.06)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(judge.text, W / 2, b.top + (b.line - b.top) * 0.34);
        ctx.globalAlpha = 1;
      }
      if (combo > 1) {
        ctx.fillStyle = '#ecce9f';
        ctx.font = `500 ${Math.round(Math.min(W, H) * 0.032)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`连击 ${combo}`, W / 2, b.top + 4);
      }
      if (over) {
        ctx.globalAlpha = 0.86;
        ctx.fillStyle = 'rgba(6,9,19,.78)';
        ctx.fillRect(b.x, b.top - 20, b.w, b.line - b.top + 60);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff6e2';
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.06)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`${score} 分`, W / 2, (b.top + b.line) / 2 - 10);
        ctx.font = `400 ${Math.round(Math.min(W, H) * 0.03)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillStyle = '#ecce9f';
        ctx.fillText(`命中 ${hit} · 漏掉 ${miss} · 最高连击 ${maxCombo} · 纪录 ${best}`, W / 2, (b.top + b.line) / 2 + 34);
      }
    }
  };
}

/* ================= 6. 点击放烟花 ================= */
const FW_COLORS = [
  [255, 92, 112], [255, 196, 92], [255, 132, 60], [110, 255, 160],
  [110, 160, 255], [110, 232, 255], [180, 120, 255], [255, 120, 200], [240, 244, 255]
];

function tapFireworksGame(host) {
  const { util, sfx } = host;
  const store = util.store;
  const ROUND = 30;
  let rockets = [], parts = [];
  let score = 0, combo = 0, lastTap = -9, t = 0, over = false, launched = 0;
  let best = store.get('fw-best', 0) || 0;

  function explode(x, y, big) {
    const a = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const b = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const n = big ? 150 : 100;
    const ring = combo >= 5;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * 6.28;
      const sp = ring ? (i % 2 ? 4.6 : 2.6) : 2.2 + Math.random() * 3.2;
      parts.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        age: 0, life: 1.1 + Math.random() * 0.8, grav: 0.05, drag: 0.982,
        r: 1.6 + Math.random() * 1.2, c: Math.random() < 0.5 ? a : b
      });
    }
    sfx.boom();
  }

  function sync() {
    host.setScore(`得分 ${score} · 剩 ${Math.max(0, Math.ceil(ROUND - t))} 秒`);
  }

  function reset() {
    rockets = []; parts = [];
    score = 0; combo = 0; lastTap = -9; t = 0; over = false; launched = 0;
    host.setHint('点哪里就在哪里炸开；连着快点有连击加成');
    sync();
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
      combo = t - lastTap < 0.9 ? combo + 1 : 0;
      lastTap = t;
      launched++;
      rockets.push({ x0: x, y0: host.H, x, y: Math.max(40, Math.min(y, host.H * 0.7)), age: 0, dur: 0.34, big: combo >= 3 });
      sfx.tap();
    },
    update(dt) {
      t += dt;
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.age += dt;
        if (r.age >= r.dur) {
          explode(r.x, r.y, r.big);
          score += Math.round(10 * (1 + Math.min(combo, 9) * 0.5) * (r.big ? 1.5 : 1));
          rockets.splice(i, 1);
          sync();
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age >= p.life) { parts.splice(i, 1); continue; }
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.grav;
        p.x += p.vx; p.y += p.vy;
      }
      if (!over && t >= ROUND) {
        over = true;
        if (score > best) { best = score; store.set('fw-best', best); }
        for (let i = 0; i < 7; i++) {
          setTimeout(() => explode(host.W * (0.15 + i * 0.11), host.H * (0.2 + (i % 3) * 0.1), true), i * 240);
        }
        setTimeout(() => sfx.win(), 300);
        host.setHint('结束 · 点一下画面再来一局');
        host.toast(`烟花秀 ${score} 分`);
      }
      sync();
    },
    draw(ctx, W, H) {
      // 城市剪影
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#070a14';
      ctx.fillRect(0, H * 0.86, W, H * 0.14);
      for (let i = 0; i < 30; i++) {
        const bw = W / 30, bh = 14 + ((i * 53) % 70);
        ctx.fillStyle = '#0a1020';
        ctx.fillRect(i * bw, H * 0.86 - bh, bw - 2, bh);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rockets) {
        const k = r.age / r.dur;
        const y = r.y0 + (r.y - r.y0) * (1 - Math.pow(1 - k, 2));
        util.dot(ctx, r.x0, y, 2.4, [255, 226, 170], 0.95);
        util.dot(ctx, r.x0, y + 8, 1.6, [255, 180, 100], 0.4);
      }
      for (const p of parts) {
        const f = 1 - p.age / p.life;
        util.glow(ctx, p.x, p.y, p.r, p.c, f * 0.9);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center';
      if (combo > 1 && !over) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ecce9f';
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.04)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`连击 ${combo}`, W / 2, H * 0.14);
        ctx.globalAlpha = 1;
      }
      if (over) {
        ctx.fillStyle = '#fff6e2';
        ctx.font = `600 ${Math.round(Math.min(W, H) * 0.07)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`${score} 分`, W / 2, H * 0.4);
        ctx.fillStyle = '#ecce9f';
        ctx.font = `400 ${Math.round(Math.min(W, H) * 0.03)}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
        ctx.fillText(`放了 ${launched} 朵 · 纪录 ${best}`, W / 2, H * 0.48);
      }
    }
  };
}

export const GAMES_B = [
  {
    id: 'snake', name: '粒子贪吃蛇', badge: '蛇',
    desc: '滑动或点方向键控制，发光粒子组成的蛇吃星星。',
    hint: '滑动屏幕、点方向键或用键盘方向键控制',
    create: snakeGame
  },
  {
    id: 'rhythm', name: '节奏挑战', badge: '律',
    desc: '三条轨道，音符落到线上时点它，30 秒看你能拿多少分。',
    hint: '音符落到线上时点对应的轨道（三条轨道从左到右）',
    create: rhythmGame
  },
  {
    id: 'fw', name: '点击放烟花', badge: '焰',
    desc: '点哪里就在哪里炸开，连着快点有连击加成，30 秒一局。',
    hint: '点哪里就在哪里炸开；连着快点有连击加成',
    create: tapFireworksGame
  }
];
