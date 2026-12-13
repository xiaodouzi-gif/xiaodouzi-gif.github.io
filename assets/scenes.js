// 粒子场景引擎：所有主题共用一套 Points 粒子系统，形态 / 爆散 / 爱心三套目标点。
import * as THREE from '../vendor/three.module.min.js';

/* ---------- 工具 ---------- */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const hex = (c) => {
  const col = new THREE.Color(c);
  return [col.r, col.g, col.b];
};

/* ---------- 配色 ---------- */
export const PALETTES = {
  gold: { label: '暖金', swatch: ['#ffe0a4', '#c8a24e'], for: 'christmas tesla', colors: ['#ffe0a4', '#c8a24e', '#fff4d6', '#ffb347'] },
  cyber: { label: '赛博', swatch: ['#8fe8ff', '#a06bff'], for: 'christmas tesla', colors: ['#8fe8ff', '#a06bff', '#ffffff', '#5bf0c0'] },
  aurora: { label: '极光', swatch: ['#5bf0c0', '#7a6bff'], for: 'christmas tesla', colors: ['#5bf0c0', '#7a6bff', '#d9fff4', '#8fd0ff'] },
  candy: { label: '糖果', swatch: ['#ffb3d9', '#8fe6d0'], for: 'christmas', colors: ['#ffb3d9', '#8fe6d0', '#ffffff', '#ffd166'] },
  rainbow: { label: '幻彩', swatch: ['#ff8fb1', '#6fd6ff'], for: 'christmas', colors: ['#ff8fb1', '#6fd6ff', '#ffe66d', '#b28dff'] },
  amber: { label: '璀璨', swatch: ['#ffe9b0', '#ff9a3c'], for: 'christmas', colors: ['#ffe9b0', '#ff9a3c', '#fff7e0', '#ffcf70'] },
  pink: { label: '粉色', swatch: ['#ffb3a7', '#e0566e'], for: 'birthday', colors: ['#ffb3a7', '#e0566e', '#fff0ea', '#ffd9a0'] },
  blue: { label: '蓝色', swatch: ['#a9d8ff', '#3f74c9'], for: 'birthday', colors: ['#a9d8ff', '#3f74c9', '#f2f8ff', '#ffffff'] },
  purple: { label: '紫色', swatch: ['#d9b8ff', '#7a4bc4'], for: 'birthday', colors: ['#d9b8ff', '#7a4bc4', '#f6eeff', '#ffc2e0'] },
  ember: { label: '赤金', swatch: ['#ffd08a', '#ff5e3a'], for: 'newyear', colors: ['#ffd08a', '#ff5e3a', '#fff2cf', '#ffb066'] },
  frost: { label: '冰蓝', swatch: ['#9fe8ff', '#5a7bff'], for: 'newyear', colors: ['#9fe8ff', '#5a7bff', '#ffffff', '#d6f1ff'] },
  violet: { label: '紫夜', swatch: ['#d7a6ff', '#ff7ac8'], for: 'newyear', colors: ['#d7a6ff', '#ff7ac8', '#fff0fa', '#9d7bff'] },
  jade: { label: '青碧', swatch: ['#8affc8', '#ffd166'], for: 'newyear', colors: ['#8affc8', '#ffd166', '#f0fff8', '#5ad6a0'] }
};

export const BODY_MODES = [
  { key: 'solid', label: '实体树', hint: '松枝实体树身，礼盒彩球都有真实体积' },
  { key: 'blocks', label: '方块树', hint: '上千块发光方块堆成的树身，星尘落定而成就' },
  { key: 'particle', label: '纯粒子', hint: '整棵树回到最初的完全粒子形态' }
];
export const CLOUD_MODES = [
  { key: 'nest', label: '贴树', hint: '聚合时礼盒挂在树上，张手爆散才炸开' },
  { key: 'always', label: '常驻', hint: '礼盒一直飘在四周，爆散时飞得更散' },
  { key: 'burst', label: '仅爆散', hint: '聚合时保持干净，爆散才炸出礼盒' }
];
export const CAKE_STYLES = {
  classic: { label: '经典三层', hint: '纯粒子奶油蛋糕，最初的样子' },
  creamy: { label: '实体可爱', hint: '实体奶油蛋糕：裱花边、垂滴奶油、草莓与糖珠' },
  rose: { label: '玫瑰花园', hint: '实体奶油蛋糕，每层裹满玫瑰花' }
};
export const CANDLE_RANGE = { min: 1, max: 18, step: 1 };

export const CAR_PAINTS = {
  stealth: { label: '星空灰', swatch: '#5b6169', color: '#5b6169' },
  pearl: { label: '珍珠白', swatch: '#f4f1ec', color: '#f4f1ec' },
  glacier: { label: '冰河蓝', swatch: '#93b9d2', color: '#93b9d2' },
  marine: { label: '海洋蓝', swatch: '#2f5f8a', color: '#2f5f8a' },
  deepblue: { label: '深海蓝', swatch: '#1c3f66', color: '#1c3f66' },
  diamond: { label: '星钻黑', swatch: '#191c22', color: '#191c22' },
  solidblack: { label: '纯黑', swatch: '#111214', color: '#111214' },
  midnight: { label: '冷光银', swatch: '#7a8088', color: '#7a8088' },
  silver: { label: '银色', swatch: '#b0b6bc', color: '#b0b6bc' },
  red: { label: '中国红', swatch: '#a01822', color: '#a01822' },
  ultra: { label: '烈焰红', swatch: '#9d1620', color: '#9d1620' },
  quick: { label: '快银', swatch: '#a9b0b5', color: '#a9b0b5' }
};
export const CAR_SKINS = {
  none: { label: '原厂', swatch: '#8e95a0' },
  snow: { label: '雪花', swatch: '#dff2ff' },
  candy: { label: '糖果', swatch: 'repeating-linear-gradient(45deg,#e84059 0 6px,#ffffff 6px 12px)' },
  tree: { label: '圣诞树', swatch: '#2fae70' },
  gifts: { label: '礼物', swatch: '#e45b63' }
};
export const CAR_MODELS = [
  { id: 'y-juniper', label: '焕新 Y', title: 'Model Y Juniper', paints: ['stealth', 'pearl', 'glacier', 'diamond', 'ultra', 'quick'], len: 1.0, h: 1.0 },
  { id: 'y-2021', label: '旧版 Y', title: 'Model Y', paints: ['stealth', 'pearl', 'deepblue', 'midnight', 'solidblack', 'red', 'ultra', 'quick'], len: 1.0, h: 1.06 },
  { id: '3-highland', label: '焕新 3', title: 'Model 3 Highland', paints: ['stealth', 'pearl', 'marine', 'diamond', 'ultra', 'quick', 'solidblack'], len: 0.96, h: 0.9 },
  { id: '3-2019', label: '旧版 3', title: 'Model 3', paints: ['pearl', 'solidblack', 'deepblue', 'midnight', 'red', 'stealth', 'ultra', 'quick'], len: 0.96, h: 0.9 },
  { id: 's', label: 'Model S', title: 'Model S', paints: ['pearl', 'solidblack', 'midnight', 'deepblue', 'red', 'silver'], len: 1.06, h: 0.88 }
];

/* ---------- 通用目标点：爆散 / 爱心 ---------- */
function burstPoint(r, spread = 3.2) {
  const u = r() * 2 - 1;
  const a = r() * TAU;
  const s = Math.sqrt(Math.max(0, 1 - u * u));
  const k = spread * (0.45 + r() * 0.75);
  return [Math.cos(a) * s * k, u * k * 0.85, Math.sin(a) * s * k];
}
function heartPoint(r, scale = 1) {
  const t = r() * TAU;
  const d = 0.25 + r() * 0.75;
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [x * 0.1 * scale * d, (y * 0.1 + 0.25) * scale * d, (r() - 0.5) * 0.5 * scale];
}

/* ---------- 主题形态采样 ---------- */
function sampleChristmas(r, opt, colors) {
  const body = opt.body || 'solid';
  const cloud = opt.cloud || 'nest';
  const out = [];
  const tiers = 7;
  const push = (p, c, s = 1) => out.push({ position: p, color: c, size: s });

  // 树身
  const treeN = body === 'particle' ? 5200 : 7600;
  for (let i = 0; i < treeN; i++) {
    let t = r();
    if (body !== 'particle') {
      const tier = Math.floor(t * tiers) / tiers;
      t = tier + (r() * 0.9) / tiers;
    }
    const y = -1.65 + t * 3.5;
    const baseR = (1 - t) * 1.5;
    const rad = baseR * (body === 'particle' ? 0.35 + r() * 0.75 : 0.72 + r() * 0.3);
    const a = r() * TAU + t * 9;
    let x = Math.cos(a) * rad;
    let z = Math.sin(a) * rad;
    if (body === 'blocks') {
      const g = 0.13;
      x = Math.round(x / g) * g; z = Math.round(z / g) * g;
      push([x, Math.round(y / g) * g, z], pick(r, colors), 1.25);
      continue;
    }
    const droop = body === 'solid' ? -Math.abs(Math.sin(a * 6)) * 0.07 : 0;
    push([x, y + droop, z], r() < 0.16 ? '#ffffff' : pick(r, colors), 0.85 + r() * 0.5);
  }
  // 树顶星
  for (let i = 0; i < 260; i++) {
    const a = r() * TAU, u = r() * 2 - 1, s = Math.sqrt(1 - u * u), k = 0.07 + r() * 0.17;
    push([Math.cos(a) * s * k, 2.02 + u * k, Math.sin(a) * s * k], '#fff6d8', 1.7);
  }
  // 星环
  for (let i = 0; i < 520; i++) {
    const a = (i / 520) * TAU;
    const tilt = i % 2 ? 0.34 : -0.28;
    const R = i % 2 ? 2.05 : 2.35;
    push([Math.cos(a) * R, 0.15 + Math.sin(a) * R * tilt, Math.sin(a) * R], pick(r, colors), 0.8);
  }
  // 树干
  for (let i = 0; i < 220; i++) {
    const a = r() * TAU, k = 0.16 * Math.sqrt(r());
    push([Math.cos(a) * k, -2.1 + r() * 0.5, Math.sin(a) * k], '#a9825a', 0.9);
  }
  // 礼盒
  const giftSpots = [[-1.72, 1.02], [-0.92, 1.66], [1.68, 0.98], [0.86, 1.66], [1.44, -1.24], [-1.02, -1.56], [-2.06, 0.16], [2.12, -0.12], [0.24, 2.06], [-0.46, 2.02], [1.16, 1.44], [-1.42, -0.8]];
  if (cloud !== 'burst') {
    giftSpots.forEach(([gx, gz], gi) => {
      const onTree = cloud === 'nest';
      const baseY = onTree ? -1.35 + ((gi * 0.37) % 1) * 1.9 : -0.4 + r() * 2.4;
      const s = 0.2 + r() * 0.1;
      const giftColor = pick(r, colors);
      for (let i = 0; i < 150; i++) {
        // 立方体表面
        const face = Math.floor(r() * 6);
        const u = r() * 2 - 1, v = r() * 2 - 1;
        let px = u, py = v, pz = 1;
        if (face === 0) { px = 1; pz = u; py = v; }
        else if (face === 1) { px = -1; pz = u; py = v; }
        else if (face === 2) { py = 1; px = u; pz = v; }
        else if (face === 3) { py = -1; px = u; pz = v; }
        else if (face === 4) { pz = 1; px = u; py = v; }
        else { pz = -1; px = u; py = v; }
        push([gx + px * s, baseY + py * s, gz + pz * s], r() < 0.18 ? '#ffffff' : giftColor, 1.1);
      }
      // 丝带
      for (let i = 0; i < 40; i++) {
        const t = r() * 2 - 1;
        push([gx + t * s * 1.02, baseY + s * 1.02, gz], '#ffffff', 1.1);
        push([gx, baseY + s * 1.02, gz + t * s * 1.02], '#ffffff', 1.1);
      }
    });
  }
  // 雪
  for (let i = 0; i < 900; i++) {
    push([(r() - 0.5) * 9, -2.6 + r() * 5.6, (r() - 0.5) * 7 - 1.5], '#e8f4ff', 0.6 + r() * 0.5);
  }
  return out;
}

function candleLayout(n) {
  if (n <= 1) return [[0, 0]];
  const e = n <= 6 ? 0.4 : 0.62;
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.399963;
    const s = e * Math.sqrt((i + 0.55) / n);
    return [Math.cos(a) * s, Math.sin(a) * s];
  });
}

function sampleBirthday(r, opt, colors) {
  const style = opt.cake || 'classic';
  const candles = opt.candles ?? 6;
  const out = [];
  const push = (p, c, s = 1) => out.push({ position: p, color: c, size: s });
  const tiers = [{ r: 1.3, y: -1.7, h: 0.62 }, { r: 0.95, y: -1.08, h: 0.58 }, { r: 0.6, y: -0.5, h: 0.52 }];
  tiers.forEach((t, ti) => {
    const n = style === 'classic' ? 2600 : 3400;
    for (let i = 0; i < n; i++) {
      const side = r() < 0.62;
      const a = r() * TAU;
      if (side) {
        const y = t.y + r() * t.h;
        push([Math.cos(a) * t.r, y, Math.sin(a) * t.r], pick(r, colors), 0.9);
      } else {
        const k = t.r * Math.sqrt(r());
        push([Math.cos(a) * k, t.y + t.h, Math.sin(a) * k], r() < 0.4 ? '#ffffff' : pick(r, colors), 0.9);
      }
    }
    // 裱花边 / 垂滴奶油
    const edge = style === 'classic' ? 90 : 170;
    for (let i = 0; i < edge; i++) {
      const a = (i / edge) * TAU;
      const bump = Math.abs(Math.sin(a * (ti === 0 ? 18 : 14))) * 0.08;
      push([Math.cos(a) * (t.r + 0.03), t.y + t.h + bump, Math.sin(a) * (t.r + 0.03)], '#fffaf2', 1.2);
      if (style !== 'classic') {
        const drip = 0.1 + Math.abs(Math.sin(a * 9 + ti)) * 0.22;
        push([Math.cos(a) * (t.r + 0.02), t.y + t.h - drip, Math.sin(a) * (t.r + 0.02)], '#fff6ea', 1.05);
      }
    }
    if (style === 'creamy') {
      // 草莓与糖珠
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + ti * 0.4;
        for (let k = 0; k < 26; k++) {
          const u = r() * 2 - 1, b = r() * TAU, s = Math.sqrt(1 - u * u), rad = 0.08;
          push([Math.cos(a) * (t.r - 0.12) + Math.cos(b) * s * rad, t.y + t.h + 0.07 + u * rad, Math.sin(a) * (t.r - 0.12) + Math.sin(b) * s * rad], '#ff3b52', 1.1);
        }
      }
    }
    if (style === 'rose') {
      // 每层裹满玫瑰
      const roses = 16 - ti * 4;
      for (let i = 0; i < roses; i++) {
        const a = (i / roses) * TAU;
        const cy = t.y + t.h * 0.5;
        for (let k = 0; k < 46; k++) {
          const b = r() * TAU, rad = 0.05 + r() * 0.11;
          push([Math.cos(a) * (t.r + 0.06) + Math.cos(b) * rad * 0.6, cy + Math.sin(b) * rad, Math.sin(a) * (t.r + 0.06) + Math.cos(b) * rad * 0.6], r() < 0.5 ? colors[1] : colors[0], 1.05);
        }
      }
    }
  });
  // 蜡烛
  const top = tiers[2].y + tiers[2].h;
  candleLayout(candles).forEach(([cx, cz], i) => {
    for (let k = 0; k < 46; k++) {
      const a = r() * TAU, rad = 0.03;
      push([cx + Math.cos(a) * rad, top + r() * 0.42, cz + Math.sin(a) * rad], pick(r, ['#fff3e0', colors[0], colors[2]]), 1);
    }
    for (let k = 0; k < 60; k++) {
      const u = r(), a = r() * TAU, rad = 0.05 * (1 - u);
      push([cx + Math.cos(a) * rad, top + 0.46 + u * 0.22, cz + Math.sin(a) * rad], r() < 0.5 ? '#ffd66b' : '#ff9a3c', 1.5);
    }
  });
  // 漂浮星尘
  for (let i = 0; i < 600; i++) push([(r() - 0.5) * 8, -2.4 + r() * 5, (r() - 0.5) * 6 - 1], pick(r, colors), 0.6);
  return out.map((p) => ({ ...p, position: [p.position[0] * 1.15, p.position[1] * 1.15 + 0.5, p.position[2] * 1.15] }));
}

function sampleNewyear(r, opt, colors) {
  const out = [];
  const push = (p, c, s = 1) => out.push({ position: p, color: c, size: s });
  const year = String(opt.year || 2027);
  // 江面
  for (let i = 0; i < 3600; i++) {
    const x = (r() - 0.5) * 16, z = -1 - r() * 12;
    push([x, -1.75 + Math.sin(x * 2.2 + z) * 0.02, z], r() < 0.5 ? colors[1] : colors[0], 1.05);
  }
  // 城市天际线
  for (let b = 0; b < 46; b++) {
    const bx = -11 + b * 0.5 + (r() - 0.5) * 0.2;
    const bh = 0.6 + r() * 2.6;
    const bz = -9 - r() * 4;
    for (let i = 0; i < 170; i++) {
      const face = r() < 0.5;
      const y = -1.7 + r() * bh;
      const x = face ? bx + (r() - 0.5) * 0.42 : bx + (r() < 0.5 ? -0.21 : 0.21);
      push([x, y, bz + (face ? 0 : (r() - 0.5) * 0.3)], r() < 0.4 ? '#ffe9c4' : pick(r, colors), 1.05);
    }
  }
  // 桥
  for (let i = 0; i < 700; i++) {
    const t = i / 700;
    const x = -8 + t * 16;
    push([x, -1.55 + Math.sin(t * Math.PI) * 0.5, -6.5], colors[2], 0.8);
    if (i % 12 === 0) for (let k = 0; k < 10; k++) push([x, -1.55 - r() * 0.5 + Math.sin(t * Math.PI) * 0.5, -6.5], colors[0], 0.7);
  }
  // 年份数字
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#fff';
  g.font = '900 170px "DIN Alternate","Bahnschrift","Arial Black",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(year, 256, 100);
  const data = g.getImageData(0, 0, 512, 192).data;
  for (let i = 0; i < 5200; i++) {
    const px = Math.floor(r() * 512), py = Math.floor(r() * 192);
    if (data[(py * 512 + px) * 4] > 120) {
      push([(px - 256) / 100, (96 - py) / 100 + 0.55, 0], r() < 0.5 ? '#fff6e0' : colors[0], 1.25);
    }
  }
  return out;
}

function sampleTesla(r, opt, colors) {
  const out = [];
  const push = (p, c, s = 1) => out.push({ position: p, color: c, size: s });
  const model = CAR_MODELS.find((m) => m.id === opt.model) || CAR_MODELS[0];
  const paint = hex((CAR_PAINTS[opt.paint] || CAR_PAINTS.pearl).color);
  const skin = opt.skin || 'none';
  const L = 2.2 * model.len, H = 1.32 * model.h, W = 0.92;
  const top = (x) => {
    const t = Math.abs(x) / L;
    if (t > 0.98) return 0.1 * H;
    const cabin = Math.max(0, 1 - Math.pow(Math.abs(x + 0.08 * L) / (0.5 * L), 2.4));
    const hood = 0.34 * H - Math.pow(t, 3) * 0.16 * H;
    return hood + cabin * 0.44 * H;
  };
  const bottom = (x) => {
    const t = Math.abs(x) / L;
    return -0.4 * H + Math.pow(t, 6) * 0.2 * H;
  };
  // 车身
  for (let i = 0; i < 7000; i++) {
    const x = (r() * 2 - 1) * L;
    const yT = top(x), yB = bottom(x);
    const mode = r();
    let p;
    if (mode < 0.42) p = [x, yT, (r() * 2 - 1) * W * (0.72 + 0.28 * (1 - Math.abs(x) / L))];
    else if (mode < 0.72) p = [x, yB + r() * (yT - yB), (r() < 0.5 ? -1 : 1) * W * (0.8 + 0.2 * (1 - Math.abs(x) / L))];
    else p = [x, yB + r() * (yT - yB) * 0.5, (r() * 2 - 1) * W];
    const glass = p[1] > yB + (yT - yB) * 0.62 && Math.abs(p[0] + 0.1 * L) < 0.44 * L;
    let c = glass ? [0.5, 0.62, 0.78] : paint;
    if (skin === 'snow' && r() < 0.1) c = [1, 1, 1];
    if (skin === 'candy' && Math.floor((p[0] + 4) / 0.14) % 2 === 0) c = [0.91, 0.25, 0.35];
    if (skin === 'tree' && r() < 0.16) c = [0.18, 0.68, 0.44];
    if (skin === 'gifts' && r() < 0.14) c = [0.89, 0.36, 0.39];
    push(p, c, 1);
  }
  // 车轮
  [-0.62 * L, 0.62 * L].forEach((wx) => {
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 360; i++) {
        const a = r() * TAU, rad = 0.3 * H * (0.55 + 0.45 * Math.sqrt(r()));
        push([wx + Math.cos(a) * rad, -0.4 * H + Math.sin(a) * rad, side * W * 0.98], r() < 0.25 ? [0.85, 0.88, 0.92] : [0.16, 0.17, 0.2], 1);
      }
    });
  });
  // 霓虹光带缠成圣诞树
  for (let i = 0; i < 3600; i++) {
    const t = r();
    const y = -0.3 + t * 3.3;
    const rad = (1 - t) * 1.75;
    const a = t * 15 + (i % 2 ? 0 : Math.PI);
    push([Math.cos(a) * rad, y, Math.sin(a) * rad * 0.9], pick(r, colors), 1.1);
  }
  // 树顶星
  for (let i = 0; i < 220; i++) {
    const a = r() * TAU, u = r() * 2 - 1, s = Math.sqrt(1 - u * u), k = 0.06 + r() * 0.15;
    push([Math.cos(a) * s * k, 3.1 + u * k, Math.sin(a) * s * k], '#fff6d8', 1.7);
  }
  // 地面
  for (let i = 0; i < 1200; i++) push([(r() - 0.5) * 12, -0.44 * H - r() * 0.06, (r() - 0.5) * 9], r() < 0.5 ? '#3a82ff' : '#8fd0ff', 0.7);
  return out;
}

/* ---------- 主题定义 ---------- */
export const THEMES = [
  {
    id: 'christmas', title: 'Christmas Wonderland', name: '圣诞奇境',
    description: '雪落松枝，星环点亮冬夜。', palette: '#8fe8ff',
    sample: (r, opt, colors) => sampleChristmas(r, opt, colors),
    defaultPalette: 'cyber', palettes: ['gold', 'cyber', 'aurora', 'candy', 'rainbow', 'amber'],
    bodyModes: true, cloudModes: true, bgDock: true, maxParticles: 15000
  },
  {
    id: 'fireworks', title: 'New Year Fireworks Live', name: '跨年倒计时烟花秀',
    description: '北京时间实时倒数，零点满江烟火；五指张开，就在手的位置炸开一朵。', palette: '#ffc46b',
    fireworks: true, maxParticles: 0
  },
  {
    id: 'newyear', title: 'New Year Countdown', name: '跨年烟火',
    description: '倒数三秒，把「2027」点亮；手掌张开，让整条江都炸成烟花。', palette: '#ffb066',
    sample: (r, opt, colors) => sampleNewyear(r, opt, colors),
    defaultPalette: 'ember', palettes: ['ember', 'frost', 'violet', 'jade'],
    stateLabels: { IDLE: '江面候场', ASSEMBLE: '点亮年份', EXPLODE: '漫天烟火', HEART: '心愿成双' },
    maxParticles: 22000
  },
  {
    id: 'tesla', title: 'Tesla', name: '特斯拉',
    description: '中国大陆在售车身世代可选，各车型独立原厂车漆与圣诞贴花，霓虹光带缠成圣诞树。', palette: '#9fd8ff',
    sample: (r, opt, colors) => sampleTesla(r, opt, colors),
    defaultPalette: 'cyber', palettes: ['gold', 'cyber', 'aurora'],
    carDock: true, maxParticles: 16000
  },
  {
    id: 'birthday', title: 'Birthday Wonderland', name: '生日奇境',
    description: '烛光渐暖，许下此刻的愿望。', palette: '#f1bca9',
    sample: (r, opt, colors) => sampleBirthday(r, opt, colors),
    defaultPalette: 'pink', palettes: ['pink', 'blue', 'purple'],
    cakeStyles: true, candleRange: CANDLE_RANGE, bgDock: true, maxParticles: 20000
  },
  {
    id: 'v15', title: 'FSD Reality View', name: 'FSD 实景 · V15',
    description: '北京 → 上海 → 广州，一路实景巡航。', palette: '#4a8dff',
    street: true, maxParticles: 0
  }
];

/* ---------- 粒子世界 ---------- */
const VERT = `
attribute vec3 aBurst; attribute vec3 aHeart; attribute vec3 aColor;
attribute float aSize; attribute float aSeed;
uniform float uBurst, uHeart, uTime, uScale, uPR, uIdle;
varying vec3 vColor;
void main(){
  vec3 p = mix(position, aBurst, uBurst);
  p = mix(p, aHeart, uHeart);
  p += vec3(sin(uTime*0.7+aSeed*20.0), cos(uTime*0.6+aSeed*31.0), sin(uTime*0.5+aSeed*17.0)) * 0.035 * (0.35 + uIdle);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.72 + 0.28 * sin(uTime * 2.2 + aSeed * 50.0);
  vColor = aColor * tw;
  gl_PointSize = max(1.0, aSize * uScale * uPR / max(0.1, -mv.z));
}`;
const FRAG = `
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 3.2) + 0.35 * exp(-d2 * 1.1);
  gl_FragColor = vec4(vColor * a, 1.0);
}`;

export class ParticleWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 0.3, 7.4);
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.points = null;
    this.theme = null;
    this.state = 'IDLE';
    this.target = { burst: 0, heart: 0, idle: 1 };
    this.cur = { burst: 0, heart: 0, idle: 1 };
    this.rot = { x: 0.06, y: 0 };
    this.rotTarget = { x: 0.06, y: 0 };
    this.zoom = 1;
    this.zoomTarget = 1;
    this.autoSpin = 0.16;
    this.time = 0;
    this.opt = {};
    this.palette = null;
    this.resize();
  }

  setTheme(theme, opt = {}) {
    this.theme = theme;
    if (!theme) {
      if (this.points) { this.group.remove(this.points); this.points.geometry.dispose(); this.points.material.dispose(); this.points = null; }
      return;
    }
    this.opt = { ...opt };
    this.palette = theme.defaultPalette;
    this.rebuild();
  }

  setOption(patch) {
    this.opt = { ...this.opt, ...patch };
    this.rebuild();
  }

  setPalette(key) {
    if (!PALETTES[key]) return;
    this.palette = key;
    this.rebuild();
  }

  rebuild() {
    const theme = this.theme;
    if (!theme || !theme.sample) return;
    const colors = (PALETTES[this.palette] || PALETTES.cyber).colors;
    const r = rng(theme.id.length * 977 + 31);
    const pts = theme.sample(r, this.opt, colors).slice(0, theme.maxParticles || 12000);
    const n = pts.length;
    const pos = new Float32Array(n * 3), bur = new Float32Array(n * 3), hea = new Float32Array(n * 3);
    const col = new Float32Array(n * 3), size = new Float32Array(n), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      pos.set(p.position, i * 3);
      bur.set(burstPoint(r, theme.id === 'newyear' ? 4.2 : 3.2), i * 3);
      hea.set(heartPoint(r, theme.id === 'newyear' ? 1.25 : 1), i * 3);
      const c = typeof p.color === 'string' ? hex(p.color) : p.color;
      col.set(c, i * 3);
      size[i] = p.size || 1;
      seed[i] = r();
    }
    if (this.points) {
      this.group.remove(this.points);
      this.points.geometry.dispose();
      this.points.material.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aBurst', new THREE.BufferAttribute(bur, 3));
    geo.setAttribute('aHeart', new THREE.BufferAttribute(hea, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.uniforms = {
      uBurst: { value: 0 }, uHeart: { value: 0 }, uTime: { value: 0 },
      uScale: { value: 26 }, uPR: { value: Math.min(2, window.devicePixelRatio || 1) }, uIdle: { value: 1 }
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.group.add(this.points);
  }

  setState(state) {
    this.state = state;
    if (state === 'EXPLODE') this.target = { burst: 1, heart: 0, idle: 1.6 };
    else if (state === 'HEART') this.target = { burst: 0, heart: 1, idle: 0.6 };
    else if (state === 'ASSEMBLE') this.target = { burst: 0, heart: 0, idle: 0.35 };
    else this.target = { burst: 0, heart: 0, idle: 1 };
  }

  rotate(dx, dy) {
    this.rotTarget.y += dx * 0.006;
    this.rotTarget.x = Math.max(-0.9, Math.min(0.9, this.rotTarget.x + dy * 0.005));
  }

  scaleBy(f) {
    this.zoomTarget = Math.max(0.45, Math.min(2.6, this.zoomTarget * f));
  }

  reset() {
    this.rotTarget = { x: 0.06, y: 0 };
    this.zoomTarget = 1;
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // 竖屏放宽视角；车机横屏（约 1.6）比桌面（1.78）更窄，主体要略缩小才不会被面板挡住
    this.camera.fov = aspect < 0.8 ? 58 : aspect < 1.7 ? 50 : 42;
    if (aspect >= 0.8 && aspect < 1.7) {
      // 左侧有控制面板：画面中心右移 9%、整体下移 3%，给面板让位并避免主体顶部被裁
      this.camera.setViewOffset(w, h, -w * 0.09, -h * 0.03, w, h);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.updateProjectionMatrix();
    if (this.uniforms) this.uniforms.uPR.value = Math.min(2, window.devicePixelRatio || 1);
  }

  tick(dt) {
    this.time += dt;
    const k = Math.min(1, dt * 3.2);
    this.cur.burst += (this.target.burst - this.cur.burst) * k;
    this.cur.heart += (this.target.heart - this.cur.heart) * k;
    this.cur.idle += (this.target.idle - this.cur.idle) * k;
    this.rotTarget.y += this.autoSpin * dt * (this.state === 'EXPLODE' ? 0.4 : 1);
    this.rot.x += (this.rotTarget.x - this.rot.x) * Math.min(1, dt * 6);
    this.rot.y += (this.rotTarget.y - this.rot.y) * Math.min(1, dt * 6);
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 6);
    this.group.rotation.set(this.rot.x, this.rot.y, 0);
    this.group.scale.setScalar(this.zoom);
    if (this.uniforms) {
      this.uniforms.uBurst.value = this.cur.burst;
      this.uniforms.uHeart.value = this.cur.heart;
      this.uniforms.uIdle.value = this.cur.idle;
      this.uniforms.uTime.value = this.time;
    }
    if (this.points) this.renderer.render(this.scene, this.camera);
  }
}
