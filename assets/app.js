// 节日奇境 · 车机版 —— 主程序（界面结构、文案、交互与原站一致）
import {
  THEMES, PALETTES, BODY_MODES, CLOUD_MODES, CAKE_STYLES, CANDLE_RANGE,
  CAR_MODELS, CAR_PAINTS, CAR_SKINS, ParticleWorld, rng
} from './scenes.js';
import { createFireworks } from './fireworks.js';
import { createStreet } from './street.js';
import { createGames } from './games.js';

/* ---------- 图标 ---------- */
const ICONS = {
  star: '<path d="M12 2c.8 5.7 3.9 8.9 10 10-6.1 1.1-9.2 4.3-10 10-.8-5.7-3.9-8.9-10-10 6.1-1.1 9.2-4.3 10-10Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  camera: '<rect x="2.5" y="6" width="13.5" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  photo: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-4 4 4 5-6 5 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.4-3 4m.1 3h.01"/>',
  heart: '<path d="M20.8 8.5c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.8 1.5Z"/>',
  assemble: '<path d="M4 9h5V4m11 5h-5V4m5 11h-5v5M4 15h5v5M4 4l5 5m6 0 5-5m-5 11 5 5M4 20l5-5"/>',
  burst: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m0-11 5 5m11-5-5 5m5 11-5-5M4 20l5-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  trash: '<path d="M4 6h16M9 6V4h6v2m3 0-1 14H7L6 6m4 4v6m4-6v6"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  musicOff: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="m3 3 18 18"/>',
  pen: '<path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M6.7 6.7C4.6 8.2 3 10.4 2 12c1.7 2.9 5.5 6 10 6 1.6 0 3.1-.4 4.4-1.1M9.9 4.3A11 11 0 0 1 12 4c4.5 0 8.3 3.1 10 6-.6 1-1.5 2.2-2.6 3.2"/>',
  share: '<circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="m8.4 10.8 7.2-3.6m-7.2 6 7.2 3.6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  game: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.6" cy="8.6" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="15.4" cy="15.4" r="1.1"/>',
  check: '<path d="m4 12 5 5L20 6"/>'
};
const icon = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

/* ---------- 曲目 ---------- */
const TRACKS = {
  'ikson-christmas': { url: 'audio/ikson-christmas.mp3', title: 'Christmas · Ikson', short: 'Ikson圣诞', themes: ['christmas', 'tesla'] },
  'silent-night': { url: 'audio/christmas-night.mp3', title: '平安夜 · 音乐盒', short: '平安夜', themes: ['christmas', 'tesla'] },
  'jingle-bells': { url: 'audio/jingle-bells.mp3', title: '铃儿响叮当 · 音乐盒', short: '铃儿响叮当', themes: ['christmas', 'tesla'] },
  'jingle-bells-sleigh': { url: 'audio/jingle-bells-sleigh.mp3', title: '铃儿响叮当 · 雪橇快板', short: '铃儿·雪橇', themes: ['christmas', 'tesla'] },
  'jingle-rock': { url: 'audio/jingle-rock.mp3', title: '铃儿响叮当 · 摇滚铜管', short: '铃儿·摇滚', themes: ['christmas', 'tesla'] },
  'merry-christmas': { url: 'audio/merry-christmas.mp3', title: '祝你圣诞快乐 · 音乐盒', short: '祝你圣诞快乐', themes: ['christmas', 'tesla'] },
  'merry-strings': { url: 'audio/merry-strings.mp3', title: '祝你圣诞快乐 · 弦乐四重奏', short: '祝你圣诞·弦乐', themes: ['christmas', 'tesla'] },
  'deck-the-halls': { url: 'audio/deck-the-halls.mp3', title: '装饰大厅 · 音乐盒', short: '装饰大厅', themes: ['christmas', 'tesla'] },
  'deck-the-halls-bells': { url: 'audio/deck-the-halls-bells.mp3', title: '装饰大厅 · 钟琴版', short: '大厅·钟琴', themes: ['christmas', 'tesla'] },
  'deck-choir': { url: 'audio/deck-choir.mp3', title: '装饰大厅 · 合唱', short: '大厅·合唱', themes: ['christmas', 'tesla'] },
  'joy-to-the-world': { url: 'audio/joy-to-the-world.mp3', title: '欢乐世界 · 音乐盒', short: '欢乐世界', themes: ['christmas', 'tesla'] },
  'joy-to-the-world-organ': { url: 'audio/joy-to-the-world-organ.mp3', title: '欢乐世界 · 管风琴慢板', short: '世界·管风琴', themes: ['christmas', 'tesla'] },
  'joy-brass': { url: 'audio/joy-brass.mp3', title: '欢乐世界 · 铜管凯旋', short: '世界·铜管', themes: ['christmas', 'tesla'] },
  'birthday-wish': { url: 'audio/birthday-wish.mp3', title: '生日快乐 · 温馨八音盒', short: '生日快乐', themes: ['birthday'] },
  'birthday-cheer': { url: 'audio/birthday-cheer.mp3', title: '生日快乐 · 欢快版', short: '生日·欢快', themes: ['birthday'] },
  'birthday-slow': { url: 'audio/birthday-slow.mp3', title: '生日快乐 · 慢板八音盒', short: '生日·慢板', themes: ['birthday'] },
  'birthday-band': { url: 'audio/birthday-band.mp3', title: '生日快乐 · 派对乐队', short: '生日·乐队', themes: ['birthday'] },
  'birthday-choir': { url: 'audio/birthday-choir.mp3', title: '生日快乐 · 合唱', short: '生日·合唱', themes: ['birthday'] },
  'birthday-piano': { url: 'audio/birthday-piano.mp3', title: '生日快乐 · 钢琴独奏', short: '生日·钢琴', themes: ['birthday'] },
  'birthday-strings': { url: 'audio/birthday-strings.mp3', title: '生日快乐 · 弦乐慢板', short: '生日·弦乐', themes: ['birthday'] },
  'jolly-fellow': { url: 'audio/jolly-fellow.mp3', title: '快活的好伙伴 · 音乐盒', short: '快活伙伴', themes: ['birthday'] },
  'jolly-band': { url: 'audio/jolly-band.mp3', title: '快活的好伙伴 · 派对', short: '快活·派对', themes: ['birthday'] },
  'auld-lang-syne': { url: 'audio/auld-lang-syne.mp3', title: '友谊地久天长 · 跨年音乐盒', short: '跨年音乐盒', themes: ['newyear'] },
  'auld-lang-syne-chime': { url: 'audio/auld-lang-syne-chime.mp3', title: '友谊地久天长 · 跨年钟琴', short: '跨年钟琴', themes: ['newyear'] },
  'fireworks-gongxi-luogu': { url: 'audio/fireworks-gongxi-luogu.mp3', title: '恭喜恭喜 · 喜庆锣鼓', short: '恭喜恭喜', themes: ['fireworks'] },
  'fireworks-xinnianhao-luogu': { url: 'audio/fireworks-xinnianhao-luogu.mp3', title: '新年好 · 喜庆锣鼓', short: '新年好', themes: ['fireworks'] },
  'fireworks-gongxi-bell': { url: 'audio/fireworks-gongxi-bell.mp3', title: '恭喜恭喜 · 钟琴', short: '恭喜·钟琴', themes: ['fireworks'] },
  'fireworks-xinnianhao-bell': { url: 'audio/fireworks-xinnianhao-bell.mp3', title: '新年好 · 八音盒', short: '新年好·八音盒', themes: ['fireworks'] }
};
const DEFAULT_TRACK = { christmas: 'ikson-christmas', tesla: 'silent-night', birthday: 'birthday-wish', newyear: 'auld-lang-syne', fireworks: 'fireworks-gongxi-luogu' };

/* ---------- 背景 ---------- */
const BACKDROPS = [
  { key: 'night', label: '深空', colors: ['#1b2a4d', '#111c34', '#0a1020'] },
  { key: 'aurora', label: '极光', colors: ['#12525f', '#0f3145', '#0a1622'] },
  { key: 'warm', label: '暖夜', colors: ['#5c3a22', '#3a2118', '#1c1016'] },
  { key: 'snow', label: '雪夜', colors: ['#2a5273', '#16293f', '#0b1420'] },
  { key: 'wine', label: '酒红', colors: ['#5a1730', '#33101f', '#180a14'] }
];

/* ---------- 状态文案 ---------- */
const STATE_LABELS = { IDLE: '星尘漂浮', ASSEMBLE: '形态聚合', EXPLODE: '星尘爆散', HEART: '心意绽放' };
const isTouch = (() => { try { return window.matchMedia('(hover: none), (pointer: coarse)').matches; } catch { return false; } })();
const ZOOM_HINT = isTouch ? '双指缩放' : '滚轮缩放';
const GESTURE_HINT = `拖动旋转 · ${ZOOM_HINT}`;
const DRAG_COPY = isTouch
  ? '拖动画面可以旋转，两根手指张开放大、捏拢缩小，双击画面回到默认大小。'
  : '拖动画面可以旋转，滚轮放大缩小，双击画面回到默认大小（触屏也可以双指捏合）。';

/* ---------- 存储键 ---------- */
const KEY = {
  wish: 'gesture-wonderland:wish', palette: 'gesture-wonderland:palette', car: 'gesture-wonderland:car-look',
  track: 'gesture-wonderland:music-track', bg: 'gesture-wonderland:christmas-bg', cloud: 'gesture-wonderland:cloud-mode',
  body: 'gesture-wonderland:body-mode', cake: 'gesture-wonderland:cake-style', candles: 'gesture-wonderland:candles',
  photos: 'gesture-wonderland:photos'
};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 忽略 */ } }
};

/* ---------- 界面 ---------- */
class App {
  constructor(root) {
    this.root = root;
    this.prefs = {
      palette: store.get(KEY.palette, {}), car: store.get(KEY.car, { model: 'y-juniper', paint: 'pearl', skin: 'none' }),
      track: store.get(KEY.track, null), bg: store.get(KEY.bg, { key: 'night' }), cloud: store.get(KEY.cloud, 'nest'),
      body: store.get(KEY.body, 'solid'), cake: store.get(KEY.cake, 'classic'), candles: store.get(KEY.candles, 6)
    };
    this.wish = store.get(KEY.wish, { name: '', message: '' });
    this.photos = store.get(KEY.photos, []);
    this.photoIdx = 0;
    this.state = 'IDLE';
    this.theme = null;
    this.hidden = false;
    this.trial = { left: 600, over: false };
    this.build();
    this.world = new ParticleWorld(this.canvas);
    this.fireworks = createFireworks({ onExit: () => this.home() });
    this.street = createStreet({
      onExit: () => this.home(),
      onPhoto: (url, caption) => { this.photos.unshift({ id: Date.now(), url, name: caption || '实景街景' }); this.savePhotos(); this.toast('已拍下实景街景，存入相册'); }
    });
    this.music = new Music((s) => this.syncMusic(s));
    this.bind();
    // 小游戏中心要放在 bind() 之后：它自带两个 dialog，不能被 bind() 里的通用关闭逻辑接管
    this.games = createGames({ app: this });
    this.startPreviews();
    this.startTrial();
    this.applyUrlState();
    requestAnimationFrame(() => this.frame(performance.now()));
    setTimeout(() => this.dismissBoot(), 420);
  }

  /* 分享链接参数：?s=场景 &n=名字 &m=祝福语 */
  applyUrlState() {
    const sp = new URLSearchParams(location.search);
    const n = sp.get('n'), m = sp.get('m');
    if (n || m) {
      this.wish = { name: n || '', message: m || '' };
      this.syncWish();
    }
    const scene = sp.get('s') || sp.get('scene');
    if (scene && THEMES.some((t) => t.id === scene)) this.enter(scene);
    const christmas = this.root.querySelector('.theme-card[data-theme="christmas"]');
    if (christmas) christmas.dataset.locked = '0';
  }

  build() {
    const cakeButtons = Object.entries(CAKE_STYLES).map(([k, v]) =>
      `<button type="button" data-cake="${k}" aria-pressed="false" title="${v.hint}">${v.label}</button>`).join('');
    const paintButtons = Object.entries(CAR_PAINTS).map(([k, v]) =>
      `<button type="button" data-car-paint="${k}" aria-pressed="false" title="${v.label}" style="--swatch:${v.swatch}"><i></i><span>${v.label}</span></button>`).join('');
    const skinButtons = Object.entries(CAR_SKINS).map(([k, v]) =>
      `<button type="button" data-car-skin="${k}" aria-pressed="false" title="${v.label}贴花" style="--swatch:${v.swatch}"><i></i><span>${v.label}</span></button>`).join('');
    const modelButtons = CAR_MODELS.map((m) =>
      `<button type="button" data-car-model="${m.id}" aria-pressed="false" title="${m.title}">${m.label}</button>`).join('');

    this.root.innerHTML = `
    <div class="world" data-view="home">
      <div class="backdrop"></div><canvas id="world-canvas" aria-hidden="true"></canvas>
      <div class="grain"></div>
      <header class="masthead">
        <button class="brand" type="button" aria-label="Gesture Wonderland 首页">${icon('star', 24)}<span>Gesture<span class="brand-divider"> / </span>Wonderland</span></button>
        <div class="mast-actions">
          <button class="icon-only music-button" type="button" aria-label="播放音乐" aria-pressed="false" title="背景音乐">${icon('music', 18)}</button>
          <button class="text-button wish-button" type="button" title="祝福语与分享">${icon('pen', 16)}<span>祝福</span></button>
          <button class="text-button games-button" type="button" title="小游戏">${icon('game', 17)}<span>小游戏</span></button>
          <button class="text-button help-button" type="button">${icon('help', 17)}<span>玩法指南</span></button>
          <button class="text-button hide-button" type="button" aria-label="隐藏所有界面，只留画面" title="隐藏所有文字和按钮，点屏幕任意位置恢复">${icon('eyeOff', 17)}<span>隐藏界面</span></button>
        </div>
        <div class="mast-tools"></div>
      </header>
      <main id="landing" aria-labelledby="landing-title">
        <div class="intro">
          <div class="wish-mark"><span></span>${icon('star', 23)}<span></span></div>
          <h1 id="landing-title">Make a <em>Wish.</em></h1>
          <p>用双手开启你的节日惊喜</p>
          <p class="gift-badge" hidden></p>
        </div>
        <div class="theme-grid">
          ${THEMES.map((t) => `
          <button class="theme-card ${t.id}" type="button" data-theme="${t.id}" data-locked="1" style="--accent:${t.palette}">
            <div class="art-panel" aria-hidden="true"><canvas class="preview" data-preview="${t.id}"></canvas></div>
            <span class="card-lock">会员</span>
            ${t.id === 'christmas' ? '<span class="card-trial" hidden></span>' : ''}
            <div class="card-copy">
              <div><span class="theme-cn">${t.name}</span><h2>${t.title}</h2><p>${t.description}</p></div>
              <span class="card-arrow">${icon('arrow', 20)}</span>
            </div>
          </button>`).join('')}
        </div>
        <div class="landing-foot"><span></span>选择一个奇境<span></span></div>
      </main>
      <main id="experience" hidden aria-labelledby="scene-title">
        <button class="scene-return text-button" id="back-home" type="button">${icon('back', 17)} 返回首页</button>
        <div class="scene-copy">
          <p class="scene-name"></p><h1 id="scene-title"></h1><span class="scene-caption"></span>
          <div class="palette-dock" aria-label="主题配色" hidden>
            <span class="palette-label">配色</span>
            ${Object.entries(PALETTES).map(([k, v]) => `<button type="button" data-palette="${k}" data-for="${v.for}" aria-pressed="false" title="${v.label}配色" style="--swatch-a:${v.swatch[0]};--swatch-b:${v.swatch[1]}"><i></i><span>${v.label}</span></button>`).join('')}
          </div>
          <div class="shape-dock" aria-label="形态" hidden>
            <div class="dock-group" data-group="body" hidden>
              <span class="palette-label">树体</span>
              ${BODY_MODES.map((m) => `<button type="button" data-body="${m.key}" aria-pressed="false" title="${m.hint}">${m.label}</button>`).join('')}
            </div>
            <div class="dock-group" data-group="cloud" hidden>
              <span class="palette-label">礼盒</span>
              ${CLOUD_MODES.map((m) => `<button type="button" data-cloud="${m.key}" aria-pressed="false" title="${m.hint}">${m.label}</button>`).join('')}
            </div>
            <div class="dock-group" data-group="cake" hidden>
              <span class="palette-label">款式</span>
              ${cakeButtons}
            </div>
            <div class="dock-group" data-group="candles" hidden>
              <span class="palette-label">蜡烛</span>
              <button type="button" class="candle-step" data-candle="-1" aria-label="减少一支蜡烛">−</button>
              <span class="candle-count" role="status" aria-live="polite">6</span>
              <button type="button" class="candle-step" data-candle="1" aria-label="增加一支蜡烛">＋</button>
              <span class="candle-hint">${CANDLE_RANGE.min}–${CANDLE_RANGE.max} 支</span>
            </div>
          </div>
          <div class="bg-dock" aria-label="背景" hidden>
            <span class="palette-label">背景</span>
            ${BACKDROPS.map((b) => `<button type="button" data-bg="${b.key}" aria-pressed="false">${b.label}</button>`).join('')}
            <button type="button" data-bg="custom">上传图片</button>
            <button type="button" class="bg-reset" data-bg="reset">默认</button>
          </div>
          <div class="bg-album" aria-label="相册背景" hidden>
            <span class="palette-label">相册</span>
          </div>
          <div class="car-dock" aria-label="车辆外观" hidden>
            <div class="car-dock-row" data-car-models><span class="palette-label">车型</span>${modelButtons}</div>
            <div class="car-dock-row" data-car-paints><span class="palette-label">车漆</span>${paintButtons}</div>
            <div class="car-dock-row"><span class="palette-label">贴花</span>${skinButtons}</div>
          </div>
          <p class="scene-wish" hidden></p>
        </div>
        <aside class="photo-tools" aria-label="照片">
          <button class="text-button" id="open-album" type="button">${icon('photo', 17)} 相册</button>
          <button class="text-button" id="upload-photo" type="button">${icon('upload', 17)} 上传照片</button>
        </aside>
        <aside class="camera-dock" aria-label="摄像头">
          <div class="camera-preview" id="camera-preview" hidden>
            <video muted playsinline autoplay></video>
            <canvas id="gesture-overlay" aria-hidden="true"></canvas>
            <span>LIVE</span>
            <em class="gesture-label" hidden></em>
          </div>
          <div class="control-dock" role="group" aria-label="场景控制">
            <button data-state="ASSEMBLE" type="button">${icon('assemble')}<span>聚合</span></button>
            <button data-state="EXPLODE" type="button">${icon('burst')}<span>爆散</span></button>
            <button id="next-photo" type="button" title="仅在爆散或爱心时展示">${icon('photo')}<span>照片</span></button>
            <button id="show-heart" type="button">${icon('heart')}<span>比心</span></button>
          </div>
          <div class="camera-actions">
            <button class="text-button preview-button" type="button" aria-controls="camera-preview" aria-expanded="true" hidden>收起画面</button>
            <button class="text-button camera-button" type="button">${icon('camera', 17)}<span>开启摄像头</span><i></i></button>
          </div>
          <p class="camera-status" role="status" hidden></p>
          <p class="camera-diag" hidden></p>
          <button class="text-button gesture-retry" type="button" hidden>重新加载手势模型</button>
          <button class="cam-rescue" id="cam-rescue" type="button" hidden>换个入口重新授权</button>
        </aside>
        <div class="gesture-display" role="status" aria-live="polite">${GESTURE_HINT}</div>
      </main>
      <dialog class="glass-modal" id="guide">
        <div class="modal-head"><h2>玩法指南</h2><button type="button" class="icon-button" data-close aria-label="关闭">${icon('close')}</button></div>
        <img class="gesture-guide-img" src="./gesture-guide.svg" alt="六种手势速查图：张开手掌、握拳、单手比心、捏合、横移、远近">
        <p class="guide-copy">在主题内开启摄像头，将一只手放入画面。</p>
        <dl class="guide-list">
          <dt>握拳</dt><dd>聚合形态</dd>
          <dt>张开手掌</dt><dd>爆散粒子</dd>
          <dt>掌心横移</dt><dd>旋转场景</dd>
          <dt>手掌靠近或远离镜头</dt><dd>缩放主体</dd>
          <dt>拇指与食指捏合再松开</dt><dd>爆散或爱心时展示照片</dd>
          <dt>拇指与食指交叉比心</dt><dd>粒子凝聚成爱心</dd>
        </dl>
        <p>捏合：用拇指和食指的指尖轻轻捏住（约 0.4 秒），或捏一下再松开。握拳、张开手掌和比心都不会误触照片。</p>
        <p>单手比心时，交叠拇指和食指，让两个指尖都露出来，其他三指自然收拢。手放在摄像头前 30～50 厘米处，保持约 0.3 秒；手侧过来一点也认，识别框出现「比心」字样即为识别成功。</p>
        <p>用右下角按钮也可操作。${DRAG_COPY}</p>
        <p class="creator-credit" id="guide-footer" hidden></p>
      </dialog>
      <dialog class="glass-modal" id="album" aria-labelledby="album-title">
        <div class="modal-head"><h2 id="album-title">你的相册</h2><button type="button" class="icon-button" data-close aria-label="关闭">${icon('close')}</button></div>
        <p>选择下一张要展示的照片。照片都是从手机扫码传上来的，删除也在手机上操作。</p>
        <p class="hint">车上不存照片，也不需要插 U 盘。</p>
        <div class="album-list"></div>
        <button id="album-upload" class="text-button" type="button">${icon('upload', 17)} 扫码上传照片</button>
      </dialog>
      <dialog class="glass-modal music-modal" id="music" aria-labelledby="music-title">
        <div class="modal-head"><h2 id="music-title">背景音乐</h2><button type="button" class="icon-button" data-close aria-label="关闭">${icon('close')}</button></div>
        <p class="music-line"><span class="music-title">—</span><span class="music-state"></span></p>
        <div class="music-tracks" role="group" aria-label="选择曲目"></div>
        <div class="studio-row">
          <button class="text-button" id="music-toggle" type="button">${icon('music', 15)} 播放 / 暂停</button>
          <button class="text-button" id="music-default" type="button">恢复默认</button>
          <button class="text-button" id="music-car" type="button">${icon('musicOff', 15)} 切换成车机音乐</button>
        </div>
        <p class="hint">曲目都是内置的公有领域旋律（铃儿响叮当 / 祝你圣诞快乐 / 生日快乐 / 钟声颂等）的乐队与八音盒合成版，直接点着换就行。</p>
        <p class="hint">想听自己的歌单：点「切换成车机音乐」，本页音乐立刻暂停，再从车机屏幕底部的媒体卡片打开车机音乐即可。</p>
      </dialog>
      <dialog class="glass-modal studio-modal" id="studio" aria-labelledby="studio-title">
        <div class="modal-head"><h2 id="studio-title">祝福与分享</h2><button type="button" class="icon-button" data-close aria-label="关闭">${icon('close')}</button></div>
        <section class="studio-block">
          <h3>祝福语</h3>
          <input id="wish-name" class="field" maxlength="20" placeholder="名字（可留空）" autocomplete="off">
          <textarea id="wish-message" class="field" maxlength="60" rows="3" placeholder="写下一句祝福，会显示在画面上"></textarea>
          <p class="hint">保存后祝福语会显示在画面中；留空则什么都不显示。手机上也能写（上传页的「祝福语」），两边实时同步。</p>
          <button class="text-button" id="save-wish" type="button">${icon('check', 15)} 保存祝福</button>
        </section>
        <section class="studio-block">
          <h3>分享给朋友</h3>
          <p class="hint">生成一条 teruyi.com/gift/… 的短链接，把祝福语、相册里的照片和当前音乐打包进去，30 天内有效。发给朋友，他打开就能看到这一屏。</p>
          <button class="action-button" id="create-share" type="button">${icon('share', 16)} 生成分享链接</button>
          <p class="share-progress" role="status"></p>
          <div class="share-result" hidden>
            <input readonly aria-label="分享链接">
            <button class="text-button" id="copy-share" type="button">${icon('copy', 15)} 复制</button>
            <button class="text-button" id="native-share" type="button">${icon('share', 15)} 分享</button>
          </div>
          <p class="share-note"></p>
        </section>
      </dialog>
      <div class="cam-dim" id="cam-dim" hidden aria-hidden="true"></div>
      <div class="cam-pointer" id="cam-pointer" hidden aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 20.5 4 4"/><path d="M4 11.5V4h7.5"/></svg>
        <div>
          <p class="cp-head">授权窗口在左上角</p>
          <p class="cp-ok">点第一个「访问该网站时允许」</p>
          <p class="cp-ban">别点最下面的「一律不允许」</p>
        </div>
      </div>
      <div class="toast" role="status" hidden></div>
      <input type="file" id="photo-input" accept="image/*" multiple hidden>
      <input type="file" id="bg-input" accept="image/*" hidden>
    </div>`;

    const q = (s) => this.root.querySelector(s);
    this.world_ = q('.world');
    this.landing = q('#landing');
    this.experience = q('#experience');
    this.canvas = q('#world-canvas');
    this.guide = q('#guide');
    this.album = q('#album');
    this.studio = q('#studio');
    this.musicModal = q('#music');
    this.video = q('video');
    this.preview = q('#camera-preview');
    this.previewButton = q('.preview-button');
    this.toastEl = q('.toast');
    this.shapeDock = q('.shape-dock');
    this.bodyDock = q('[data-group="body"]');
    this.cloudDock = q('[data-group="cloud"]');
    this.cakeDock = q('[data-group="cake"]');
    this.candleDock = q('[data-group="candles"]');
    this.bgDock = q('.bg-dock');
    this.bgAlbum = q('.bg-album');
    this.carDock = q('.car-dock');
    this.musicButton = q('.music-button');
    this.photoInput = q('#photo-input');
    this.bgInput = q('#bg-input');
    if (/Tesla/i.test(navigator.userAgent)) this.world_.classList.add('car-mode');
  }

  bind() {
    const q = (s) => this.root.querySelector(s);
    this.previewButton.onclick = () => this.setPreviewCollapsed(!this.preview.classList.contains('collapsed'));
    q('.brand').onclick = () => this.home();
    q('#back-home').onclick = () => this.home();
    q('.help-button').onclick = () => this.guide.showModal();
    for (const d of this.root.querySelectorAll('dialog')) {
      d.querySelector('[data-close]').onclick = () => d.close();
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    }
    q('.camera-button').onclick = () => this.toggleCamera();
    q('.gesture-retry').onclick = () => this.retryGesture();
    q('#next-photo').onclick = () => this.nextPhoto();
    q('#show-heart').onclick = () => this.heart();
    q('#open-album').onclick = () => { this.renderAlbum(); this.album.showModal(); };
    for (const b of this.root.querySelectorAll('#album-upload,#upload-photo')) b.onclick = () => this.photoInput.click();
    q('.wish-button').onclick = () => this.openStudio();
    q('.games-button').onclick = () => this.games.openCenter();
    this.musicButton.onclick = () => this.openMusic();
    q('.hide-button').onclick = () => this.setHidden(true);

    for (const card of this.root.querySelectorAll('[data-theme]')) {
      card.onclick = () => this.enter(card.dataset.theme);
      card.onpointermove = (e) => {
        if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const f = card.getBoundingClientRect();
        card.style.setProperty('--tilt-x', `${((e.clientY - f.top) / f.height - 0.5) * -5}deg`);
        card.style.setProperty('--tilt-y', `${((e.clientX - f.left) / f.width - 0.5) * 7}deg`);
      };
      card.onpointerleave = () => { card.style.removeProperty('--tilt-x'); card.style.removeProperty('--tilt-y'); };
    }
    this.root.querySelectorAll('[data-state]').forEach((b) => { b.onclick = () => this.setState(b.dataset.state); });
    this.root.querySelectorAll('[data-palette]').forEach((b) => { b.onclick = () => this.setPalette(b.dataset.palette); });
    this.root.querySelectorAll('[data-cloud]').forEach((b) => { b.onclick = () => this.setCloud(b.dataset.cloud); });
    this.root.querySelectorAll('[data-body]').forEach((b) => { b.onclick = () => this.setBody(b.dataset.body); });
    this.root.querySelectorAll('[data-cake]').forEach((b) => { b.onclick = () => this.setCake(b.dataset.cake); });
    this.root.querySelectorAll('[data-candle]').forEach((b) => { b.onclick = () => this.setCandles(this.prefs.candles + Number(b.dataset.candle)); });
    this.root.querySelectorAll('[data-bg]').forEach((b) => { b.onclick = () => this.setBg(b.dataset.bg); });
    this.root.querySelectorAll('[data-car-model]').forEach((b) => { b.onclick = () => this.setCar('model', b.dataset.carModel); });
    this.root.querySelectorAll('[data-car-paint]').forEach((b) => { b.onclick = () => this.setCar('paint', b.dataset.carPaint); });
    this.root.querySelectorAll('[data-car-skin]').forEach((b) => { b.onclick = () => this.setCar('skin', b.dataset.carSkin); });

    // 音乐面板
    q('#music-toggle').onclick = () => this.music.toggle();
    q('#music-default').onclick = () => { this.prefs.track = null; store.set(KEY.track, null); this.music.setTheme(this.musicThemeId(), null); this.toast('已恢复主题默认音乐'); };
    q('#music-car').onclick = () => { this.music.handoffToCar(); this.toast('已交给车机音乐'); };
    // 祝福与分享
    q('#save-wish').onclick = () => this.saveWish();
    q('#create-share').onclick = () => this.createShare();
    q('#copy-share').onclick = () => this.copyShare();
    q('#native-share').onclick = () => this.nativeShare();

    // 文件上传
    this.photoInput.onchange = (e) => this.onPhotos(e.target.files);
    this.bgInput.onchange = (e) => this.onBgFile(e.target.files);

    // 画面拖动 / 缩放
    const c = this.canvas;
    let drag = null;
    const pointers = new Map();
    let pinch = 0;
    c.addEventListener('pointerdown', (e) => {
      if (this.hidden) { this.setHidden(false); return; }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.world.scaleBy(d / pinch);
        pinch = d;
        return;
      }
      if (drag && this.theme && !this.theme.fireworks && !this.theme.street) {
        this.world.rotate(e.clientX - prev.x, e.clientY - prev.y);
      }
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (drag && performance.now() - drag.t < 260 && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) {
        // 双击复位
        const now = performance.now();
        if (now - (this.lastTap || 0) < 320) { this.world.reset(); this.lastTap = 0; }
        else this.lastTap = now;
      }
      drag = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => {
      if (!this.theme || this.theme.fireworks || this.theme.street) return;
      e.preventDefault();
      this.world.scaleBy(Math.exp(-e.deltaY * 0.001));
    }, { passive: false });
    window.addEventListener('resize', () => this.world.resize());
    // 点画面任意处恢复界面
    this.world_.addEventListener('click', (e) => {
      if (this.hidden && !e.target.closest('button')) this.setHidden(false);
    });
  }

  /* ---------- 首页 / 场景切换 ---------- */
  enter(id) {
    const theme = THEMES.find((t) => t.id === id);
    if (!theme) return;
    this.games?.close();
    this.theme = theme;
    this.fireworks.hide();
    this.street.hide();
    this.show(theme);
    this.setState('IDLE');
    this.music.setTheme(this.musicThemeId(), this.prefs.track);
    if (theme.fireworks) { this.fireworks.show(); return; }
    if (theme.street) { this.street.show(); return; }
    this.world.setTheme(theme, this.sceneOptions(theme));
    this.world.reset();
    this.applyBackdrop();
  }

  home() {
    this.games?.close();
    this.theme = null;
    this.fireworks.hide();
    this.street.hide();
    this.music.pause();
    this.show(null);
    this.world.setTheme(null);
    this.applyBackdrop();
  }

  musicThemeId() {
    if (!this.theme) return null;
    return this.theme.id === 'fireworks' ? 'fireworks' : this.theme.id;
  }

  sceneOptions(theme) {
    const o = {};
    if (theme.bodyModes) o.body = this.prefs.body;
    if (theme.cloudModes) o.cloud = this.prefs.cloud;
    if (theme.cakeStyles) { o.cake = this.prefs.cake; o.candles = this.prefs.candles; }
    if (theme.carDock) { o.model = this.prefs.car.model; o.paint = this.prefs.car.paint; o.skin = this.prefs.car.skin; }
    if (theme.id === 'newyear') o.year = new Date().getFullYear() + 1;
    return o;
  }

  show(theme) {
    this.landing.hidden = !!theme;
    this.experience.hidden = !theme;
    this.world_.dataset.view = theme?.id ?? 'home';
    const paletteDock = this.world_.querySelector('.palette-dock');
    paletteDock.hidden = !theme || theme.fireworks || theme.street;
    this.bgDock.hidden = !(theme && theme.bgDock);
    this.bodyDock.hidden = !(theme && theme.bodyModes);
    this.cloudDock.hidden = !(theme && theme.cloudModes);
    this.cakeDock.hidden = !(theme && theme.cakeStyles);
    this.candleDock.hidden = !(theme && theme.candleRange);
    this.shapeDock.hidden = !(theme && (theme.bodyModes || theme.cloudModes || theme.cakeStyles || theme.candleRange));
    this.carDock.hidden = !(theme && theme.carDock);
    this.syncAlbumDock();
    this.root.querySelectorAll('[data-palette]').forEach((n) => {
      n.hidden = !!theme && !(n.dataset.for.split(' ').includes(theme.id));
    });
    if (!theme) {
      this.world_.style.removeProperty('--accent');
      return;
    }
    this.experience.dataset.photo = '';
    this.experience.dataset.settled = 'IDLE';
    this.world_.style.setProperty('--accent', theme.palette);
    this.experience.querySelector('.scene-name').textContent = theme.name;
    this.experience.querySelector('#scene-title').textContent = theme.title;
    this.syncDocks();
    this.syncWish();
    const cur = this.prefs.palette[theme.id] || theme.defaultPalette;
    this.setState('IDLE');
    this.world_.querySelectorAll('[data-palette]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.palette === cur)));
    this.root.querySelector('#back-home').focus({ preventScroll: true });
  }

  syncDocks() {
    const t = this.theme;
    if (!t) return;
    this.root.querySelectorAll('[data-body]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.body === this.prefs.body)));
    this.root.querySelectorAll('[data-cloud]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.cloud === this.prefs.cloud)));
    this.root.querySelectorAll('[data-cake]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.cake === this.prefs.cake)));
    this.root.querySelectorAll('[data-bg]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.bg === this.prefs.bg.key)));
    this.root.querySelectorAll('[data-car-model]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.carModel === this.prefs.car.model)));
    const model = CAR_MODELS.find((m) => m.id === this.prefs.car.model) || CAR_MODELS[0];
    this.root.querySelectorAll('[data-car-paint]').forEach((n) => {
      n.hidden = !model.paints.includes(n.dataset.carPaint);
      n.setAttribute('aria-pressed', String(n.dataset.carPaint === this.prefs.car.paint));
    });
    this.root.querySelectorAll('[data-car-skin]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.carSkin === this.prefs.car.skin)));
    this.root.querySelector('.candle-count').textContent = String(this.prefs.candles);
    this.root.querySelectorAll('[data-candle]').forEach((n) => {
      const d = Number(n.dataset.candle);
      n.disabled = (d < 0 && this.prefs.candles <= CANDLE_RANGE.min) || (d > 0 && this.prefs.candles >= CANDLE_RANGE.max);
    });
  }

  /* ---------- 状态 ---------- */
  setState(state) {
    this.state = state;
    const labels = this.theme?.stateLabels || STATE_LABELS;
    this.experience.querySelector('.scene-caption').textContent = labels[state] ?? '';
    this.experience.dataset.state = state;
    this.root.querySelectorAll('[data-state]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.state === state)));
    const t = this.theme;
    if (!t) return;
    if (t.fireworks) {
      if (state === 'EXPLODE') this.fireworks.burst();
      else if (state === 'HEART') this.fireworks.heart();
      else if (state === 'ASSEMBLE') this.fireworks.big();
      return;
    }
    if (t.street) {
      if (state === 'EXPLODE') this.street.nextCity();
      else if (state === 'HEART') this.street.heart();
      else if (state === 'ASSEMBLE') this.street.togglePause();
      return;
    }
    this.world.setState(state);
    this.setPhotoAvailable(state === 'EXPLODE' || state === 'HEART');
    if (state === 'EXPLODE' || state === 'HEART') this.showPhoto();
  }

  heart() { this.setState('HEART'); }

  setPhotoAvailable(v) {
    this.experience.querySelector('#next-photo').disabled = !v || !this.photos.length;
  }

  /* ---------- 配色 / 形态 / 背景 / 车 ---------- */
  setPalette(key) {
    if (!this.theme || !PALETTES[key]) return;
    this.prefs.palette[this.theme.id] = key;
    store.set(KEY.palette, this.prefs.palette);
    this.world.setPalette(key);
    this.root.querySelectorAll('[data-palette]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.palette === key)));
  }

  setBody(key) { this.prefs.body = key; store.set(KEY.body, key); this.world.setOption({ body: key }); this.syncDocks(); }
  setCloud(key) { this.prefs.cloud = key; store.set(KEY.cloud, key); this.world.setOption({ cloud: key }); this.syncDocks(); }
  setCake(key) { this.prefs.cake = key; store.set(KEY.cake, key); this.world.setOption({ cake: key }); this.syncDocks(); }
  setCandles(n) {
    const v = Math.min(CANDLE_RANGE.max, Math.max(CANDLE_RANGE.min, Math.round(n)));
    this.prefs.candles = v; store.set(KEY.candles, v);
    this.world.setOption({ candles: v });
    this.syncDocks();
  }

  setCar(field, value) {
    this.prefs.car[field] = value;
    if (field === 'model') {
      const model = CAR_MODELS.find((m) => m.id === value);
      if (model && !model.paints.includes(this.prefs.car.paint)) this.prefs.car.paint = model.paints[0];
    }
    store.set(KEY.car, this.prefs.car);
    this.world.setOption({ model: this.prefs.car.model, paint: this.prefs.car.paint, skin: this.prefs.car.skin });
    this.syncDocks();
  }

  setBg(key) {
    if (key === 'custom') { this.bgInput.click(); return; }
    if (key === 'reset') { this.prefs.bg = { key: 'night' }; }
    else this.prefs.bg = { key };
    store.set(KEY.bg, this.prefs.bg);
    this.applyBackdrop();
    this.syncDocks();
  }

  applyBackdrop() {
    const bd = this.world_.querySelector('.backdrop');
    bd.style.background = '';
    bd.style.backgroundImage = '';
    if (!this.theme || !this.theme.bgDock) return;
    const b = this.prefs.bg;
    if (b.custom) { bd.style.backgroundImage = `url(${b.custom})`; bd.style.backgroundSize = 'cover'; bd.style.backgroundPosition = 'center'; return; }
    const found = BACKDROPS.find((x) => x.key === b.key);
    if (found) bd.style.background = `radial-gradient(ellipse at 50% 48%,${found.colors[0]},${found.colors[1]} 42%,${found.colors[2]} 80%)`;
  }

  onBgFile(files) {
    const f = files && files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.prefs.bg = { key: 'custom', custom: reader.result };
      store.set(KEY.bg, this.prefs.bg);
      this.applyBackdrop();
      this.toast('已用手机传的背景图');
    };
    reader.readAsDataURL(f);
  }

  /* ---------- 相册 / 照片 ---------- */
  onPhotos(files) {
    const list = [...(files || [])].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    let done = 0;
    list.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        this.photos.unshift({ id: Date.now() + Math.random(), url: reader.result, name: f.name });
        if (++done === list.length) {
          this.savePhotos();
          this.syncAlbumDock();
          this.setPhotoAvailable(this.state === 'EXPLODE' || this.state === 'HEART');
          this.toast('传完照片，车里马上就能看到');
          if (this.album.open) this.renderAlbum();
        }
      };
      reader.readAsDataURL(f);
    });
    this.photoInput.value = '';
  }

  savePhotos() {
    try { store.set(KEY.photos, this.photos.slice(0, 12)); } catch { /* 超出配额时忽略 */ }
  }

  renderAlbum() {
    const box = this.album.querySelector('.album-list');
    box.replaceChildren();
    if (!this.photos.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '车里还没有照片。点下面的「扫码上传」，用手机把照片传上来。';
      box.append(p);
      return;
    }
    this.photos.forEach((ph, i) => {
      const item = document.createElement('div');
      item.className = 'album-item';
      const sel = document.createElement('button');
      sel.type = 'button';
      sel.className = 'album-select';
      sel.setAttribute('aria-pressed', String(i === this.photoIdx));
      const img = new Image();
      img.src = ph.url; img.alt = '';
      const span = document.createElement('span');
      span.textContent = ph.name;
      sel.append(img, span);
      sel.onclick = () => { this.photoIdx = i; this.album.close(); this.showPhoto(true); };
      const del = document.createElement('button');
      del.className = 'icon-button album-remove';
      del.type = 'button';
      del.setAttribute('aria-label', '删除 ' + ph.name);
      del.innerHTML = icon('trash', 15);
      del.onclick = () => { this.photos = this.photos.filter((x) => x.id !== ph.id); this.savePhotos(); this.renderAlbum(); this.syncAlbumDock(); };
      item.append(sel, del);
      box.append(item);
    });
  }

  syncAlbumDock() {
    this.bgAlbum.replaceChildren();
    const label = document.createElement('span');
    label.className = 'palette-label';
    label.textContent = '相册';
    this.bgAlbum.append(label);
    this.photos.slice(0, 8).forEach((ph, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = ph.name;
      b.setAttribute('aria-pressed', String(i === this.photoIdx));
      const img = new Image();
      img.src = ph.url; img.alt = '';
      b.append(img);
      b.onclick = () => { this.photoIdx = i; this.showPhoto(true); };
      this.bgAlbum.append(b);
    });
    this.bgAlbum.hidden = !(this.theme && this.theme.bgDock && this.photos.length);
  }

  nextPhoto() {
    if (!this.photos.length) { this.toast('相册里还没有照片'); return; }
    this.photoIdx = (this.photoIdx + 1) % this.photos.length;
    this.showPhoto(true);
  }

  showPhoto(force) {
    if (!this.photos.length) return;
    if (!force && this.state !== 'EXPLODE' && this.state !== 'HEART') return;
    const ph = this.photos[this.photoIdx % this.photos.length];
    if (!ph) return;
    if (this.theme?.fireworks) { this.fireworks.photo(ph.url, this.wish.message); return; }
    this.toast('照片：' + ph.name);
  }

  /* ---------- 摄像头 + 隔空手势 ---------- */
  async toggleCamera() {
    if (this.stream) { this.stopCamera(); return; }
    const dock = this.root.querySelector('.camera-dock');
    dock.dataset.camera = 'loading';
    this.setCamera('loading', '正在打开摄像头…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      // 用 ideal 而不是硬约束：部分手机前置摄像头不支持 640×480，硬约束会直接抛错
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 }
        },
        audio: false
      });
      const v = this.video;
      v.muted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('muted', '');
      v.srcObject = this.stream;
      // 等元数据出来再播放，iOS 上 srcObject 刚赋值时立刻 play() 容易被拒绝
      if (v.readyState < 1) {
        await new Promise((res) => {
          const done = () => { v.removeEventListener('loadedmetadata', done); res(); };
          v.addEventListener('loadedmetadata', done);
          setTimeout(done, 2500);
        });
      }
      await v.play().catch(() => {});
      this.setCamera('on', '');
      this.startGesture();
    } catch (e) {
      this.stream = null;
      this.setCamera('error', '摄像头打开失败：请在浏览器地址栏允许摄像头权限；车机浏览器通常不开放摄像头，请用屏幕按钮或触屏操作。');
    }
  }

  async startGesture() {
    if (this.gesture) return;
    const retry = this.root.querySelector('.gesture-retry');
    if (retry) retry.hidden = true;
    try {
      const { createHandGesture } = await import('./gesture.js');
      const overlay = this.root.querySelector('#gesture-overlay');
      if (overlay) {
        overlay.width = this.preview.clientWidth || 154;
        overlay.height = this.preview.clientHeight || 116;
      }
      this.gesture = await createHandGesture({
        video: this.video,
        overlay,
        onGesture: (g) => this.onGesture(g),
        onMove: (dx, dy) => this.onGestureMove(dx, dy),
        onZoom: (f) => this.onGestureZoom(f),
        onStatus: (t) => this.setCameraStatus(t),
        onLabel: (t) => this.setGestureLabel(t),
        onDiag: (d) => this.setCameraDiag(d)
      });
      await this.gesture.start();
    } catch (e) {
      console.warn('手势模型加载失败', e);
      this.gesture = null;
      const msg = String(e?.message || e);
      const net = /下载|HTTP|网络|中断/.test(msg);
      this.setCameraStatus(net
        ? '手势模型下载失败：' + msg.slice(0, 40)
        : '手势模型加载失败，可继续用屏幕按钮操作。');
      this.setCameraDiag({ lastError: msg.slice(0, 60), delegate: '加载失败' });
      if (retry) retry.hidden = false;
    }
  }

  retryGesture() {
    this.gesture?.stop?.();
    this.gesture = null;
    this.startGesture();
  }

  setCameraDiag(d) {
    const el = this.root.querySelector('.camera-diag');
    if (!el) return;
    const parts = [];
    if (d.delegate && d.delegate !== '-') parts.push(d.delegate === 'CPU' ? '兼容模式' : d.delegate === 'GPU' ? 'GPU 模式' : d.delegate);
    if (d.video && d.video !== '未就绪') parts.push(d.video);
    if (d.fps) parts.push(d.fps + ' 帧/秒');
    if (d.paused) parts.push('画面已暂停');
    if (d.handSeen === false && d.frames > 20) parts.push('未检测到手');
    else if (d.handSeen) parts.push('已检测到手');
    if (d.errors) parts.push('异常 ' + d.errors);
    if (d.lastError) parts.push(d.lastError.slice(0, 60));
    const text = parts.join(' · ');
    if (el.textContent !== text) el.textContent = text;
    el.hidden = !text;
  }

  // 离散手势 → 场景动作
  onGesture(g) {
    // 小游戏（手势挑战、粒子画板）可能正在监听手势
    if (this.gameGestureHook) { this.gameGestureHook(g); return; }
    if (!this.theme) return;
    if (g === 'PHOTO') {
      if (this.state !== 'EXPLODE' && this.state !== 'HEART') return;
      if (!this.photos.length) { this.toast('相册里还没有照片'); return; }
      this.nextPhoto();
      return;
    }
    if (g === 'FIST') this.setState('ASSEMBLE');
    else if (g === 'OPEN') this.setState('EXPLODE');
    else if (g === 'HEART') this.setState('HEART');
  }

  // 掌心横移 → 旋转（烟花秀与街景是 2D 画面，不参与旋转）
  onGestureMove(dx, dy) {
    if (!this.theme || this.theme.fireworks || this.theme.street) return;
    this.world.rotate(dx, dy);
  }

  // 手掌远近 → 缩放
  onGestureZoom(f) {
    if (!this.theme || this.theme.fireworks || this.theme.street) return;
    this.world.scaleBy(f);
  }

  setGestureLabel(text) {
    const el = this.root.querySelector('.gesture-label');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
  }

  setCameraStatus(text) {
    const status = this.root.querySelector('.camera-status');
    if (!status) return;
    if (status.textContent !== text) status.textContent = text;
    status.hidden = !text;
  }

  stopCamera() {
    this.gesture?.stop();
    this.gesture = null;
    this.setGestureLabel('');
    this.setCameraDiag({});
    const retry = this.root.querySelector('.gesture-retry');
    if (retry) retry.hidden = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.setCamera('off', '');
  }

  setCamera(state, text) {
    const dock = this.root.querySelector('.camera-dock');
    dock.dataset.camera = state;
    this.preview.hidden = state !== 'on';
    this.previewButton.hidden = state !== 'on';
    if (state !== 'on') this.setPreviewCollapsed(false);
    dock.querySelector('.camera-button span').textContent = state === 'on' ? '关闭摄像头' : state === 'loading' ? '取消启动' : '开启摄像头';
    const status = dock.querySelector('.camera-status');
    status.hidden = !(state === 'loading' || state === 'error' || (state === 'on' && text));
    status.textContent = text;
    this.setGesture(state === 'on' ? '把一只手放入画面' : GESTURE_HINT);
  }

  setPreviewCollapsed(v) {
    this.preview.classList.toggle('collapsed', v);
    this.previewButton.textContent = v ? '展开画面' : '收起画面';
    this.previewButton.setAttribute('aria-expanded', String(!v));
  }

  setGesture(text) {
    const g = this.experience.querySelector('.gesture-display');
    if (g.textContent !== text) g.textContent = text;
  }

  setHidden(v) {
    this.hidden = v;
    this.world_.dataset.ui = v ? 'hidden' : '';
    if (v) this.toast('界面已隐藏，点击画面任意处恢复');
  }

  /* ---------- 祝福与分享 ---------- */
  openStudio() {
    this.studio.querySelector('#wish-name').value = this.wish.name || '';
    this.studio.querySelector('#wish-message').value = this.wish.message || '';
    if (!this.studio.open) this.studio.showModal();
  }

  openMusic() {
    if (!this.musicModal.open) this.musicModal.showModal();
  }

  saveWish() {
    const name = this.studio.querySelector('#wish-name').value.trim().replace(/\s+/g, ' ');
    const message = this.studio.querySelector('#wish-message').value.trim().replace(/\s+/g, ' ');
    this.wish = { name, message };
    store.set(KEY.wish, this.wish);
    this.syncWish();
    this.toast(message ? '祝福语已保存' : '已清空祝福语');
  }

  syncWish() {
    const el = this.experience.querySelector('.scene-wish');
    const text = [this.wish.name, this.wish.message].filter(Boolean).join(' · ');
    el.hidden = !text || !this.theme;
    el.textContent = text;
  }

  createShare() {
    const prog = this.studio.querySelector('.share-progress');
    const result = this.studio.querySelector('.share-result');
    const note = this.studio.querySelector('.share-note');
    prog.textContent = '正在生成分享链接…';
    setTimeout(() => {
      const params = new URLSearchParams();
      if (this.wish.name) params.set('n', this.wish.name);
      if (this.wish.message) params.set('m', this.wish.message);
      if (this.theme) params.set('s', this.theme.id);
      const url = `${location.origin}${location.pathname}?${params.toString()}`;
      result.hidden = false;
      result.querySelector('input').value = url;
      prog.textContent = '';
      note.textContent = '把这条链接发给朋友，他打开就能看到这一屏。';
    }, 350);
  }

  async copyShare() {
    const input = this.studio.querySelector('.share-result input');
    input.select();
    try { await navigator.clipboard.writeText(input.value); this.toast('已复制'); }
    catch { this.toast('复制失败，请截图'); }
  }

  async nativeShare() {
    const url = this.studio.querySelector('.share-result input').value;
    if (navigator.share) { try { await navigator.share({ title: '节日奇境', url }); } catch { /* 取消 */ } }
    else this.toast('当前浏览器不支持系统分享，请复制链接。');
  }

  /* ---------- 音乐 ---------- */
  syncMusic(s) {
    if (!this.musicButton) return;
    this.musicButton.innerHTML = icon(s.playing ? 'music' : 'musicOff', 18);
    this.musicButton.setAttribute('aria-pressed', String(s.playing));
    this.musicButton.setAttribute('aria-label', s.playing ? '暂停音乐' : '播放音乐');
    this.musicButton.title = s.playing ? '暂停音乐' : '播放音乐';
    const modal = this.musicModal;
    modal.querySelector('.music-title').textContent = s.title || '—';
    modal.querySelector('.music-state').textContent = s.handoff ? '已交给车机音乐' : s.playing ? '播放中' : s.failed ? '加载失败' : '已暂停';
    const box = modal.querySelector('.music-tracks');
    box.replaceChildren();
    s.tracks.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'track-chip';
      b.textContent = t.short;
      b.title = t.title;
      b.setAttribute('aria-pressed', String(t.key === s.trackKey));
      b.onclick = () => this.music.selectTrack(t.key);
      box.append(b);
    });
  }

  /* ---------- 免费体验角标 ---------- */
  startTrial() {
    const node = this.root.querySelector('.theme-card[data-theme="christmas"] .card-trial');
    if (!node) return;
    const mmss = (sec) => {
      const s = Math.max(0, Math.round(sec));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    const paint = () => {
      node.hidden = false;
      node.textContent = this.trial.over ? '体验结束' : `免费体验 ${mmss(this.trial.left)}`;
    };
    paint();
    setInterval(() => {
      if (this.theme?.id === 'christmas') return; // 仅在场景内计时
      if (this.trial.left > 0) this.trial.left -= 1;
      else this.trial.over = true;
      paint();
    }, 1000);
  }

  /* ---------- 首页卡片预览 ---------- */
  startPreviews() {
    this.previews = [...this.root.querySelectorAll('canvas.preview')].map((cv) => {
      const ctx = cv.getContext('2d');
      const p = { cv, ctx, id: cv.dataset.preview, t: Math.random() * 10, pts: [] };
      const r = rng(p.id.length * 131 + 7);
      for (let i = 0; i < 150; i++) p.pts.push([r(), r(), r(), r()]);
      return p;
    });
    this.resizePreviews();
    window.addEventListener('resize', () => this.resizePreviews());
  }

  resizePreviews() {
    this.previews.forEach((p) => {
      const w = p.cv.clientWidth || 400, h = p.cv.clientHeight || 240;
      p.cv.width = Math.round(w); p.cv.height = Math.round(h);
      p.w = p.cv.width; p.h = p.cv.height;
    });
  }

  drawPreview(p, dt) {
    const { ctx, w, h } = p;
    p.t += dt;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.56;
    const col = (i, a = 1) => {
      const set = p.id === 'birthday' ? ['#ffb3a7', '#e0566e', '#fff0ea', '#ffd9a0']
        : p.id === 'newyear' ? ['#ffd08a', '#ff5e3a', '#fff2cf', '#ffb066']
        : p.id === 'v15' ? ['#4a8dff', '#cfe2ff', '#ffffff', '#8fb8ff']
        : ['#8fe8ff', '#a06bff', '#ffffff', '#5bf0c0'];
      return set[i % set.length].replace(')', '');
    };
    const dot = (x, y, s, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.3); ctx.fill(); };
    if (p.id === 'christmas' || p.id === 'tesla') {
      const base = p.id === 'tesla' ? cy + h * 0.02 : cy;
      for (const [a, b, c, d] of p.pts) {
        const t = a;
        const y = base + h * 0.3 - t * h * 0.62;
        const rad = (1 - t) * w * 0.2 * (0.4 + b * 0.6);
        const ang = c * 6.28 + p.t * 0.5 + t * 6;
        dot(cx + Math.cos(ang) * rad, y, 1.6 + d, col(Math.floor(d * 4)), 0.85);
      }
      dot(cx, base - h * 0.34, 4, '#fff6d8', 1);
      if (p.id === 'tesla') {
        // 车影
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#dfe8f7';
        const cw = w * 0.42, ch = h * 0.11, cy0 = cy + h * 0.32;
        ctx.beginPath();
        ctx.roundRect(cx - cw / 2, cy0 - ch, cw, ch * 0.8, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(cx - cw * 0.28, cy0 - ch * 1.55, cw * 0.52, ch * 0.7, 8);
        ctx.fill();
        ctx.fillStyle = '#11141c';
        [cx - cw * 0.3, cx + cw * 0.3].forEach((wx) => {
          ctx.beginPath(); ctx.arc(wx, cy0 - ch * 0.12, ch * 0.36, 0, 6.3); ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
    } else if (p.id === 'birthday') {
      const baseY = cy + h * 0.3;
      const tiers = [[0.2, 0.16], [0.145, 0.14], [0.09, 0.12]];
      let y = baseY;
      tiers.forEach(([rw, th], ti) => {
        for (const [a, b, c, d] of p.pts) {
          const x = cx + (a - 0.5) * 2 * w * rw;
          const yy = y - b * h * th;
          dot(x, yy, 1.5 + d, col(Math.floor(c * 4)), 0.9);
        }
        // 奶油边
        for (let i = 0; i < 26; i++) {
          const x = cx + (i / 25 - 0.5) * 2 * w * rw;
          dot(x, y - h * th, 2, '#fffaf2', 0.95);
        }
        y -= h * th;
      });
      for (let i = 0; i < 6; i++) {
        const x = cx + (i - 2.5) * w * 0.028;
        const fl = 0.5 + 0.5 * Math.sin(p.t * 6 + i);
        dot(x, y - h * 0.03, 2.2, '#fff3e0', 0.9);
        dot(x, y - h * 0.07, 2 + fl, '#ffd66b', 0.95);
      }
    } else if (p.id === 'newyear' || p.id === 'fireworks') {
      p.pts.forEach(([a, b, c, d], i) => {
        if (i % 3) return;
        const burst = (p.t * 0.45 + a) % 1;
        const ang = b * 6.28;
        const rad = burst * w * 0.16;
        dot(cx + (c - 0.5) * w * 0.7 + Math.cos(ang) * rad, h * 0.3 + (d - 0.5) * h * 0.3 + Math.sin(ang) * rad, 1.6, col(Math.floor(a * 4)), 1 - burst);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(0, h * 0.8, w, h * 0.2);
      for (let i = 0; i < 18; i++) {
        const bw = w / 18;
        const bh = 8 + ((i * 37) % 30);
        ctx.fillStyle = '#111a2e';
        ctx.fillRect(i * bw, h * 0.8 - bh, bw - 2, bh);
      }
    } else {
      // FSD：道路透视
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#3b424c';
      ctx.beginPath(); ctx.moveTo(cx - w * 0.05, h * 0.45); ctx.lineTo(cx + w * 0.05, h * 0.45); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,120,.9)'; ctx.lineWidth = 3;
      ctx.setLineDash([14, 16]); ctx.lineDashOffset = -(p.t * 60) % 30;
      ctx.beginPath(); ctx.moveTo(cx, h * 0.45); ctx.lineTo(cx, h); ctx.stroke();
      ctx.setLineDash([]);
      p.pts.forEach(([a, b]) => dot(a * w, h * 0.45 - b * h * 0.3, 1.4, '#cfe2ff', 0.5));
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 帧循环 ---------- */
  frame(now) {
    const dt = Math.min(0.05, (now - (this.lastFrame || now)) / 1000 || 0.016);
    this.lastFrame = now;
    if (this.theme && !this.theme.fireworks && !this.theme.street) this.world.tick(dt);
    else if (!this.theme) this.world.tick(dt);
    if (!this.theme) this.previews.forEach((p) => this.drawPreview(p, dt));
    requestAnimationFrame((t) => this.frame(t));
  }

  toast(text) {
    clearTimeout(this.toastTimer);
    this.toastEl.textContent = text;
    this.toastEl.hidden = false;
    this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; }, 2200);
  }

  dismissBoot() {
    const boot = document.getElementById('boot-splash');
    if (!boot) return;
    boot.classList.add('is-done');
    try { localStorage.setItem('xm-boot-v1', '1'); } catch { /* 忽略 */ }
    setTimeout(() => boot.remove(), 700);
  }
}

/* ---------- 音乐播放器 ---------- */
class Music {
  constructor(onState) {
    this.onState = onState;
    this.audio = new Audio();
    this.audio.loop = true;
    this.audio.preload = 'none';
    this.audio.volume = 0.55;
    this.themeId = null;
    this.trackKey = null;
    this.title = '';
    this.failed = false;
    this.handoff = false;
    for (const ev of ['playing', 'pause', 'error']) this.audio.addEventListener(ev, () => { if (ev === 'error') this.failed = true; this.emit(); });
    this.emit();
  }

  tracksFor(themeId) {
    return Object.entries(TRACKS).filter(([, t]) => t.themes.includes(themeId)).map(([key, t]) => ({ key, title: t.title, short: t.short || t.title }));
  }

  state() {
    return {
      playing: !this.audio.paused, title: this.title || '未选择', failed: this.failed, handoff: this.handoff,
      trackKey: this.trackKey, tracks: this.themeId ? this.tracksFor(this.themeId) : []
    };
  }

  emit() { this.onState && this.onState(this.state()); }

  loadTrack(key, play) {
    const t = TRACKS[key];
    if (!t) return;
    this.failed = false;
    this.audio.src = t.url;
    this.title = t.title;
    this.trackKey = key;
    this.emit();
    if (play) this.play();
  }

  setTheme(themeId, prefer) {
    if (!themeId || !DEFAULT_TRACK[themeId]) return;
    this.themeId = themeId;
    const keys = this.tracksFor(themeId).map((t) => t.key);
    const key = prefer && keys.includes(prefer) ? prefer : (this.trackKey && keys.includes(this.trackKey) ? this.trackKey : DEFAULT_TRACK[themeId]);
    if (this.trackKey !== key || !this.audio.src.endsWith(TRACKS[key].url)) this.loadTrack(key, false);
    else this.emit();
  }

  selectTrack(key) {
    if (!TRACKS[key]) return;
    if (this.themeId && !TRACKS[key].themes.includes(this.themeId)) return;
    this.loadTrack(key, true);
  }

  async play() {
    if (!this.audio.src) return;
    this.handoff = false;
    try { await this.audio.play(); this.failed = false; } catch { this.failed = true; }
    this.emit();
  }

  pause() { this.audio.pause(); }

  handoffToCar() { this.handoff = true; this.audio.pause(); this.emit(); }

  toggle() { if (this.audio.paused) this.play(); else this.pause(); }
}

/* ---------- 启动 ---------- */
const app = new App(document.getElementById('app'));
window.__xmApp = app;
