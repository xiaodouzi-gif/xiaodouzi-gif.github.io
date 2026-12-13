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

export async function createHandGesture({ video, overlay, onGesture, onMove, onZoom, onStatus, onLabel }) {
  let landmarker = null;
  let timer = null;
  let lastTs = 0;
  let running = false;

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

  async function ensureModel() {
    if (landmarker) return landmarker;
    const mp = await import(MP_DIR + 'vision_bundle.mjs');
    const vision = await mp.FilesetResolver.forVisionTasks(MP_DIR);
    const make = (delegate) => mp.HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
    try {
      landmarker = await make('GPU');
    } catch {
      landmarker = await make('CPU');
    }
    return landmarker;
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

  function tick() {
    if (!running || !landmarker) return;
    const now = performance.now();

    if (video.readyState < 2 || !video.videoWidth) {
      onStatus?.('摄像头启动中…');
      return;
    }

    let lm = null;
    try {
      const ts = Math.max(lastTs + 1, Math.round(now));
      lastTs = ts;
      const res = landmarker.detectForVideo(video, ts);
      lm = res?.landmarks?.[0] || null;
    } catch {
      return;
    }

    if (!lm) {
      draw(null, null);
      onLabel?.('');
      onStatus?.('把一只手放入画面');
      smoothX = smoothY = smoothSize = null;
      candidate = 'NONE';
      pinchStart = 0;
      pinchFired = false;
      lastFired = 'NONE';
      return;
    }

    const g = classify(lm);
    draw(lm, g);
    onLabel?.(LABELS[g] || '');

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
      onStatus?.('正在加载手势模型（约 17MB，首次稍慢）…');
      await ensureModel();
      running = true;
      onStatus?.('把一只手放入画面');
      const loop = () => {
        if (!running) return;
        tick();
        timer = setTimeout(loop, Math.round(1000 / FPS));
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
    },
    get running() { return running; }
  };
}
