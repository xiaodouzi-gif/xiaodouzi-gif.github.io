// 隔空手势识别 —— MediaPipe HandLandmarker（模型与 wasm 均在本地 vendor/，不依赖 CDN）
//
// 六种手势：
//   握拳            → 聚合（ASSEMBLE）
//   张开手掌        → 爆散（EXPLODE）
//   拇指食指交叉比心 → 爱心（HEART）
//   拇指食指捏合    → 照片（PHOTO，捏住 0.45 秒或捏一下再松开）
//   掌心横移        → 旋转场景
//   手掌靠近/远离镜头 → 缩放主体
//
// 手部 21 个关键点：
//   0 手腕；1-4 拇指（CMC/MCP/IP/TIP）；5-8 食指；9-12 中指；13-16 无名指；17-20 小指

const MP_DIR = new URL('../vendor/mediapipe/', import.meta.url).href;
const MODEL_URL = MP_DIR + 'hand_landmarker.task';
const WASM_BIN_URL = MP_DIR + 'vision_wasm_internal.wasm';
const CACHE_NAME = 'gesture-assets-v1';

// 移动端（尤其 iOS Safari / 安卓系统浏览器）上 MediaPipe 的 GPU delegate 常会「创建成功但每帧都返回空」，
// 所以手机优先用 CPU delegate，桌面才先试 GPU。
const UA = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|MicroMessenger/i.test(UA);

// 手机上光线和手的大小变化大，置信度放宽一些，避免「明明有手却检测不到」
const CONF = IS_MOBILE
  ? { detect: 0.3, presence: 0.3, track: 0.3 }
  : { detect: 0.45, presence: 0.45, track: 0.45 };

// 连续这么多帧检测不到手，就换一个 delegate 再试
const NO_HAND_FRAMES_BEFORE_FALLBACK = 36;
// 最多切换几次 delegate（每次都要重新加载模型，不能无限来回切）
const MAX_SWITCHES = 2;

const WRIST = 0;
const THUMB_TIP = 4;
const THUMB_IP = 3;
const INDEX_MCP = 5;
const INDEX_TIP = 8;
const INDEX_PIP = 6;
const MIDDLE_MCP = 9;
const PINKY_MCP = 17;
const FINGERS = [
  { mcp: 5, pip: 6, tip: 8 },     // 食指
  { mcp: 9, pip: 10, tip: 12 },   // 中指
  { mcp: 13, pip: 14, tip: 16 },  // 无名指
  { mcp: 17, pip: 18, tip: 20 }   // 小指
];

const LABELS = { FIST: '握拳', OPEN: '张开手掌', HEART: '比心', PINCH: '捏合' };

// 手部骨架连线（用于预览窗里画出识别到的手）
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

// 判稳时长（毫秒）
const HOLD_MS = 300;        // 握拳 / 张开手掌 / 比心
const PINCH_HOLD_MS = 450;  // 捏住这么久直接出照片
const PINCH_MIN_MS = 120;   // 捏一下再松开：最短持续
const PINCH_MAX_MS = 1500;  // 捏太久不算「捏一下」
const FPS = 18;             // 识别帧率，别抢粒子渲染的算力

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// 手指状态：open 伸直 / curled 蜷起 / half 半弯
// 握拳时指尖离手腕明显比第二指节近（比值约 0.6～0.8），
// 手自然放松时比值在 0.9 上下，所以蜷起阈值取 0.86，避免放松的手误判成握拳。
const CURL_RATIO = 0.86;
function fingerState(lm, f) {
  const tip = dist(lm[f.tip], lm[WRIST]);
  const pip = dist(lm[f.pip], lm[WRIST]);
  const mcp = dist(lm[f.mcp], lm[WRIST]);
  if (tip > pip * 1.06 && tip > mcp * 1.12) return 'open';
  if (tip < pip * CURL_RATIO) return 'curled';
  return 'half';
}

export function classify(lm) {
  const size = dist(lm[WRIST], lm[MIDDLE_MCP]) || 1e-6;
  const states = FINGERS.map((f) => fingerState(lm, f));
  const [index, middle, ring, pinky] = states;
  const thumbIndex = dist(lm[THUMB_TIP], lm[INDEX_TIP]) / size;
  const othersCurled = middle === 'curled' && ring === 'curled' && pinky === 'curled';

  // 拇指与食指指尖贴近：比心 或 捏合
  if (thumbIndex < 0.32) {
    // 比心：其余三指收拢，且食指指尖没有蜷进掌心（握拳时食指指尖会低于指根）
    const indexNotTucked = lm[INDEX_TIP].y <= lm[INDEX_PIP].y;
    if (othersCurled && indexNotTucked) return 'HEART';
    return 'PINCH';
  }
  if (index === 'open' && middle === 'open' && ring === 'open' && pinky === 'open') return 'OPEN';
  if (index === 'curled' && middle === 'curled' && ring === 'curled' && pinky === 'curled') return 'FIST';
  return 'NONE';
}

export async function createHandGesture({ video, overlay, onGesture, onMove, onZoom, onStatus, onLabel, onDiag }) {
  let landmarker = null;
  let timer = null;
  let lastTs = 0;
  let running = false;
  let delegate = null;
  let noHandFrames = 0;
  let errCount = 0;
  let lastError = '';
  let frameCount = 0;
  let switching = false;
  let switchCount = 0;
  let fps = 0;
  let fpsFrames = 0;
  let fpsT0 = 0;
  let handSeen = false;
  let mp = null;
  let assets = null;

  // 判稳与捏合状态
  let candidate = 'NONE';
  let candidateSince = 0;
  let lastFired = 'NONE';
  let pinchStart = 0;
  let pinchFired = false;

  // 平滑后的掌心位置与手掌大小，用于旋转与缩放
  let smoothX = null;
  let smoothY = null;
  let smoothSize = null;

  const report = (extra) => {
    onDiag?.({
      delegate: delegate || '-',
      frames: frameCount,
      noHand: noHandFrames,
      errors: errCount,
      lastError,
      video: video.videoWidth ? `${video.videoWidth}×${video.videoHeight}` : '未就绪',
      paused: video.paused,
      fps,
      handSeen,
      ...extra
    });
  };

  async function loadRuntime() {
    if (mp) return;
    mp = await import(MP_DIR + 'vision_bundle.mjs');
  }

  // ---- 模型下载：流式读取显示进度，写入 Cache Storage，二次开启直接命中缓存 ----
  const MB = 1048576;
  const dl = { model: { loaded: 0, total: 0 }, wasm: { loaded: 0, total: 0 } };
  const showDl = () => {
    const l = dl.model.loaded + dl.wasm.loaded;
    const t = dl.model.total + dl.wasm.total;
    if (t > 0) {
      const pct = Math.min(99, Math.round((l / t) * 100));
      onStatus?.(`正在下载手势模型 ${pct}%（${(l / MB).toFixed(1)}/${(t / MB).toFixed(1)}MB）…`);
    }
  };

  async function fetchBlob(url, key) {
    const want = key === 'wasm' ? 'application/wasm' : 'application/octet-stream';
    // Blob 的 type 决定 blob: URL 的 MIME，wasm 必须正确，否则流式编译会失败再回退
    const typed = (b) => (b && b.type === want ? b : b.slice(0, b.size, want));
    let cache = null;
    try { if ('caches' in window) cache = await caches.open(CACHE_NAME); } catch {}
    if (cache) {
      const hit = await cache.match(url);
      if (hit) {
        const b = typed(await hit.blob());
        dl[key] = { loaded: b.size, total: b.size };
        showDl();
        return b;
      }
    }

    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`下载失败 HTTP ${res.status}`);
    const total = Number(res.headers.get('content-length')) || 0;
    let blob;

    if (!res.body || !total) {
      blob = typed(await res.blob());
      dl[key] = { loaded: blob.size, total: blob.size };
      showDl();
    } else {
      const reader = res.body.getReader();
      const chunks = [];
      let loaded = 0;
      let lastTick = 0;
      for (;;) {
        // 单次读取超过 45 秒没有新数据就判为断流，避免无限卡在「加载中」
        let timer;
        const stall = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('下载中断，请检查网络后重试')), 45000); });
        let chunk;
        try {
          chunk = await Promise.race([reader.read(), stall]);
        } finally {
          clearTimeout(timer);
        }
        if (chunk.done) break;
        chunks.push(chunk.value);
        loaded += chunk.value.length;
        dl[key] = { loaded, total };
        const now = performance.now();
        if (now - lastTick > 150) { lastTick = now; showDl(); }
      }
      blob = new Blob(chunks, { type: want });
      dl[key] = { loaded: total, total };
      showDl();
    }

    if (cache) { try { await cache.put(url, new Response(blob)); } catch {} }
    return blob;
  }

  async function loadAssets() {
    if (assets) return assets;
    onStatus?.('正在下载手势模型…');
    const [model, wasm] = await Promise.all([
      fetchBlob(MODEL_URL, 'model'),
      fetchBlob(WASM_BIN_URL, 'wasm')
    ]);
    assets = { modelUrl: URL.createObjectURL(model), wasmUrl: URL.createObjectURL(wasm) };
    return assets;
  }

  async function build(useDelegate) {
    const a = await loadAssets();
    await loadRuntime();
    onStatus?.(`正在启动识别引擎（${useDelegate === 'CPU' ? '兼容模式' : 'GPU 模式'}）…`);
    const fileset = { wasmLoaderPath: MP_DIR + 'vision_wasm_internal.js', wasmBinaryPath: a.wasmUrl };
    const lm = await mp.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: a.modelUrl, delegate: useDelegate },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: CONF.detect,
      minHandPresenceConfidence: CONF.presence,
      minTrackingConfidence: CONF.track
    });
    try { landmarker?.close?.(); } catch {}
    landmarker = lm;
    delegate = useDelegate;
    noHandFrames = 0;
    lastTs = 0;
  }

  // 依次尝试：手机 CPU → GPU → CPU；桌面 GPU → CPU
  async function ensureModel() {
    if (landmarker) return landmarker;
    const order = IS_MOBILE ? ['CPU', 'GPU'] : ['GPU', 'CPU'];
    let lastErr = null;
    for (const d of order) {
      try {
        await build(d);
        return landmarker;
      } catch (e) {
        lastErr = e;
        lastError = `${d}: ${e?.message || e}`;
        // 下载阶段失败换 delegate 没用，直接抛出去让界面提示重试
        if (/下载|HTTP|网络/.test(String(e?.message || e))) break;
      }
    }
    throw lastErr || new Error('model load failed');
  }

  // 当前 delegate 连续检测不到手时，切到另一个 delegate 重试。
  // 最多切两次，之后锁定在 CPU（最兼容），避免在手还没入画时反复重建 17MB 模型。
  async function fallbackDelegate() {
    if (switching || switchCount >= MAX_SWITCHES) return;
    switching = true;
    switchCount++;
    const next = delegate === 'CPU' ? 'GPU' : 'CPU';
    try {
      onStatus?.('识别不到手，正在切换识别引擎…');
      await build(next);
      onStatus?.('把一只手放入画面');
    } catch (e) {
      lastError = `fallback ${next}: ${e?.message || e}`;
    } finally {
      switching = false;
    }
  }

  function draw(lm, label) {
    if (!overlay) return;
    const w = overlay.width;
    const h = overlay.height;
    const ctx = overlay.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;

    // 预览是镜像的，这里把坐标翻回来，文字保持正向
    const px = (p) => (1 - p.x) * w;
    const py = (p) => p.y * h;

    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const p of lm) {
      const x = px(p), y = py(p);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const pad = 10;
    const bx = Math.max(0, minX - pad);
    const by = Math.max(0, minY - pad);
    const bw = Math.min(w - bx, maxX - minX + pad * 2);
    const bh = Math.min(h - by, maxY - minY + pad * 2);

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = label && label !== 'NONE' ? '#ffd66b' : '#9fb4d8';
    ctx.setLineDash(label && label !== 'NONE' ? [] : [4, 4]);
    ctx.beginPath();
    ctx.roundRect?.(bx, by, bw, bh, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // 手部骨架：只要检测到手就画出来，一眼能看出「模型有没有看到手」
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = label && label !== 'NONE' ? '#ffd66b' : 'rgba(159,180,216,.9)';
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      if (!lm[a] || !lm[b]) continue;
      ctx.moveTo(px(lm[a]), py(lm[a]));
      ctx.lineTo(px(lm[b]), py(lm[b]));
    }
    ctx.stroke();
    ctx.fillStyle = label && label !== 'NONE' ? '#ffd66b' : '#dfe8f8';
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(px(p), py(p), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (label && LABELS[label]) {
      ctx.font = '600 13px system-ui, sans-serif';
      const tw = ctx.measureText(LABELS[label]).width + 12;
      const ty = Math.max(0, by - 22);
      ctx.fillStyle = '#ffd66b';
      ctx.beginPath();
      ctx.roundRect?.(bx, ty, tw, 19, 5);
      ctx.fill();
      ctx.fillStyle = '#1a1405';
      ctx.fillText(LABELS[label], bx + 6, ty + 14);
    }
  }

  // 检测输入：手机有时会无视 640×480 的理想值直接给 1080p，
  // 大图在 CPU 兼容模式下推理极慢，看起来就像「没反应」。
  // 这里等比缩小到 640 宽再检测 —— 等比缩放不会改变归一化坐标，分类结果不受影响。
  let work = null;
  let wctx = null;
  function frameSource() {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;
    if (vw <= 640) return video;
    const scale = 640 / vw;
    const w = Math.max(2, Math.round((vw * scale) / 2) * 2);
    const h = Math.max(2, Math.round((vh * scale) / 2) * 2);
    if (!work) {
      work = document.createElement('canvas');
      wctx = work.getContext('2d');
    }
    if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
    try {
      wctx.drawImage(video, 0, 0, w, h);
    } catch {
      return video;
    }
    return work;
  }

  function tick() {
    if (!running || !landmarker) return;
    const now = performance.now();

    fpsFrames++;
    if (now - fpsT0 >= 1000) {
      fps = Math.round((fpsFrames * 1000) / (now - fpsT0));
      fpsFrames = 0;
      fpsT0 = now;
    }

    if (video.readyState < 2 || !video.videoWidth) {
      onStatus?.('摄像头启动中…');
      // 有些手机浏览器 play() 会被静默拒绝，这里再补一次
      if (video.paused) video.play().catch(() => {});
      return;
    }

    let lm = null;
    try {
      const src = frameSource() || video;
      const ts = Math.max(lastTs + 1, Math.round(now));
      lastTs = ts;
      const res = landmarker.detectForVideo(src, ts);
      lm = res?.landmarks?.[0] || null;
      frameCount++;
    } catch (e) {
      errCount++;
      lastError = String(e?.message || e);
      onStatus?.(switchCount >= MAX_SWITCHES ? '识别引擎出错，可改用屏幕按钮操作' : '识别引擎异常，正在切换兼容模式…');
      report();
      fallbackDelegate();
      return;
    }

    if (!lm) {
      noHandFrames++;
      draw(null, null);
      onLabel?.('');
      onStatus?.(switchCount >= MAX_SWITCHES
        ? '没识别到手 · 手掌正对镜头，离镜头约 30 厘米'
        : '把一只手放入画面');
      smoothX = smoothY = smoothSize = null;
      candidate = 'NONE';
      pinchStart = 0;
      pinchFired = false;
      lastFired = 'NONE';
      if (noHandFrames % 6 === 0) report();
      // 视频正常播放却一直检测不到手：多半是 GPU delegate 在这台设备上失效
      if (noHandFrames >= NO_HAND_FRAMES_BEFORE_FALLBACK && !video.paused) {
        noHandFrames = 0;
        fallbackDelegate();
      }
      return;
    }

    if (noHandFrames) { noHandFrames = 0; report(); }
    if (!handSeen) { handSeen = true; report(); }

    const g = classify(lm);
    draw(lm, g);
    onLabel?.(LABELS[g] || '');
    onStatus?.(g === 'NONE' ? '已看到手 · 试试握拳或张开手掌' : '');
    if (frameCount % 18 === 0) report();

    // ---- 离散手势：握拳 / 张开手掌 / 比心 ----
    if (g !== candidate) {
      candidate = g;
      candidateSince = now;
    }
    if (g === 'FIST' || g === 'OPEN' || g === 'HEART') {
      if (now - candidateSince >= HOLD_MS && lastFired !== g) {
        lastFired = g;
        onGesture?.(g);
      }
      pinchStart = 0;
      pinchFired = false;
    } else if (g === 'PINCH') {
      // ---- 捏合：捏住够久，或捏一下再松开 ----
      if (!pinchStart) pinchStart = now;
      if (!pinchFired && now - pinchStart >= PINCH_HOLD_MS) {
        pinchFired = true;
        onGesture?.('PHOTO');
      }
    } else {
      if (pinchStart && !pinchFired) {
        const held = now - pinchStart;
        if (held >= PINCH_MIN_MS && held <= PINCH_MAX_MS) onGesture?.('PHOTO');
      }
      pinchStart = 0;
      pinchFired = false;
      lastFired = 'NONE';
    }

    // ---- 连续手势：掌心横移旋转、手掌远近缩放 ----
    // 捏合与比心是精细动作，期间不带动旋转缩放，避免误触
    if (g !== 'PINCH' && g !== 'HEART') {
      const cx = lm[INDEX_MCP].x * 0.5 + lm[PINKY_MCP].x * 0.5;
      const cy = lm[INDEX_MCP].y * 0.5 + lm[PINKY_MCP].y * 0.5;
      const size = dist(lm[WRIST], lm[MIDDLE_MCP]);

      if (smoothX == null) {
        smoothX = cx; smoothY = cy; smoothSize = size;
      } else {
        const prevX = smoothX, prevY = smoothY, prevSize = smoothSize;
        const k = 0.45;
        smoothX += (cx - smoothX) * k;
        smoothY += (cy - smoothY) * k;
        smoothSize += (size - smoothSize) * k;

        // 预览镜像显示：手往右移，画面里的 x 会变小，这里翻回来
        const dx = -(smoothX - prevX);
        const dy = smoothY - prevY;
        if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) onMove?.(dx * 900, dy * 900);

        const ratio = smoothSize / (prevSize || smoothSize);
        if (ratio > 0.985 && ratio < 1.015) {
          const f = Math.max(0.92, Math.min(1.08, 1 + (ratio - 1) * 0.9));
          onZoom?.(f);
        }
      }
    } else {
      smoothX = smoothY = smoothSize = null;
    }
  }

  return {
    async start() {
      await ensureModel();
      running = true;
      onStatus?.('把一只手放入画面');
      let interval = Math.round(1000 / FPS);
      const loop = () => {
        if (!running) return;
        const t0 = performance.now();
        tick();
        // CPU 兼容模式在手机上较慢，自动降低识别帧率，避免拖垮粒子渲染
        const cost = performance.now() - t0;
        if (cost > 110) interval = Math.round(1000 / 8);
        else if (cost > 60) interval = Math.round(1000 / 12);
        timer = setTimeout(loop, interval);
      };
      loop();
    },
    stop() {
      running = false;
      clearTimeout(timer);
      timer = null;
      draw(null, null);
      smoothX = smoothY = smoothSize = null;
      candidate = 'NONE';
      pinchStart = 0;
      pinchFired = false;
      lastFired = 'NONE';
      noHandFrames = 0;
      errCount = 0;
      lastError = '';
      switchCount = 0;
      handSeen = false;
      fps = 0;
    },
    get running() { return running; },
    get delegate() { return delegate; }
  };
}
