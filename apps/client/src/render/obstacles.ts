/** Obstacle designs. They only change how rocks look: the shape and the rules stay the same. */
import { localOutline, type RockShape } from '@mathbattles/sim';

type Painter = (c: CanvasRenderingContext2D, x: number, y: number, r: number, i: number) => void;

export interface ObstacleStyle {
  /** Debris color when this obstacle is hit. */
  debris: (i: number) => string;
  paint: Painter;
}

const GOLDEN = 2.399963;

/** Places spots the same way on every redraw, so they don't jump around. */
function scatter(x: number, y: number, r: number, i: number, gap: number, each: (px: number, py: number, k: number) => void): void {
  const count = Math.floor(r / gap);
  for (let k = 0; k < count; k++) {
    const a = k * GOLDEN + i;
    const d = r * Math.sqrt((k + 0.5) / count) * 0.85;
    each(x + Math.cos(a) * d, y + Math.sin(a) * d, k);
  }
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** A shaded lower edge and a bright upper edge give each circle a rounded look. */
function rimAndShine(c: CanvasRenderingContext2D, x: number, y: number, r: number, rim: string, shine = '#ffffff66'): void {
  c.strokeStyle = rim;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(x, y + 2.5, r, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = shine;
  c.lineWidth = 2.5;
  c.beginPath();
  // Tiny circles can be smaller than this inset, and a negative radius would throw.
  c.arc(x, y, Math.max(0.5, r - 3.5), Math.PI * 1.1, Math.PI * 1.65);
  c.stroke();
}

const CANDY = [
  { fill: '#f7d65c', rim: '#d9a92a', spot: '#e6bb3a' },
  { fill: '#6fb7f2', rim: '#3e86cf', spot: '#529fe0' },
];

const candy: Painter = (c, x, y, r, i) => {
  const look = CANDY[i % CANDY.length]!;
  c.fillStyle = look.fill;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = look.spot;
  scatter(x, y, r, i, 7, (px, py, k) => dot(c, px, py, 1.6 + (k % 3)));
  rimAndShine(c, x, y, r, look.rim);
};

const blackWhite: Painter = (c, x, y, r, i) => {
  const dark = i % 2 === 0;
  c.fillStyle = dark ? '#161616' : '#fafafa';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = dark ? '#5a5a5a' : '#c4c4c4';
  scatter(x, y, r, i, 7, (px, py, k) => dot(c, px, py, 1.4 + (k % 3)));
  c.strokeStyle = dark ? '#000000' : '#161616';
  c.lineWidth = dark ? 5 : 4;
  c.beginPath();
  c.arc(x, y, r - 1, 0, Math.PI * 2);
  c.stroke();
};

function bands(c: CanvasRenderingContext2D, x: number, y: number, r: number, colors: string[], tilt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const h = (r * 2) / colors.length;
  colors.forEach((color, k) => {
    c.fillStyle = color;
    c.fillRect(-r - 2, -r + k * h, r * 2 + 4, h + 1);
  });
  c.restore();
}

const planets: Painter = (c, x, y, r, i) => {
  switch (i % 5) {
    case 0: // Banded gas giant with a storm.
      bands(c, x, y, r, ['#e7c9a0', '#c98f5b', '#f0dcc0', '#b5713f', '#e7c9a0', '#cc9866', '#ecd7b8'], 0.14);
      c.fillStyle = '#b5482c';
      c.beginPath();
      c.ellipse(x + r * 0.28, y + r * 0.26, r * 0.22, r * 0.12, 0.14, 0, Math.PI * 2);
      c.fill();
      break;
    case 1: // Blue and green world with clouds.
      c.fillStyle = '#2f7fd8';
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.fillStyle = '#4faa5c';
      scatter(x, y, r, i, 15, (px, py, k) => {
        c.beginPath();
        c.ellipse(px, py, r * 0.24 + (k % 3) * 2, r * 0.15, k, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = '#ffffffb0';
      scatter(x, y, r, i + 2, 22, (px, py, k) => {
        c.beginPath();
        c.ellipse(px, py, r * 0.2, r * 0.05 + 1, k * 0.4, 0, Math.PI * 2);
        c.fill();
      });
      break;
    case 2: // Rusty red world with craters.
      c.fillStyle = '#c9583a';
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.fillStyle = '#9c3f27';
      scatter(x, y, r, i, 9, (px, py, k) => dot(c, px, py, 1.5 + (k % 4)));
      c.fillStyle = '#f1e3d6';
      c.beginPath();
      c.ellipse(x, y - r * 0.92, r * 0.42, r * 0.15, 0, 0, Math.PI * 2);
      c.fill();
      break;
    case 3: // Pale ice giant.
      bands(c, x, y, r, ['#8fdcd8', '#74cfd0', '#a6e6e0', '#74cfd0', '#8fdcd8'], -0.3);
      break;
    default: // Ringed planet, with the ring kept inside the circle.
      bands(c, x, y, r, ['#ecd9a6', '#d9bd7c', '#f0e2b8', '#d2b06b', '#ecd9a6'], 0.28);
      c.strokeStyle = '#8a6a33';
      c.lineWidth = Math.max(1.4, r * 0.09);
      c.beginPath();
      c.ellipse(x, y, r * 0.96, r * 0.26, 0.28, 0, Math.PI * 2);
      c.stroke();
      break;
  }
  // Night side.
  const shade = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r * 1.05);
  shade.addColorStop(0, '#00000000');
  shade.addColorStop(1, '#00000080');
  c.fillStyle = shade;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

const moon: Painter = (c, x, y, r, i) => {
  c.fillStyle = '#b9bcc4';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  scatter(x, y, r, i, 9, (px, py, k) => {
    const size = 2 + (k % 4) * 1.5;
    c.fillStyle = '#9498a3';
    dot(c, px, py, size);
    c.fillStyle = '#d4d6dc';
    dot(c, px + size * 0.3, py + size * 0.3, size * 0.55);
  });
  rimAndShine(c, x, y, r, '#7d818c');
};

const cookies: Painter = (c, x, y, r, i) => {
  c.fillStyle = '#d9a766';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = '#c28f4f';
  scatter(x, y, r, i + 3, 5, (px, py) => dot(c, px, py, 1));
  c.fillStyle = '#4a2c17';
  scatter(x, y, r, i, 8, (px, py, k) => {
    c.beginPath();
    c.ellipse(px, py, 2.4 + (k % 3), 1.8 + (k % 2), k, 0, Math.PI * 2);
    c.fill();
  });
  rimAndShine(c, x, y, r, '#a8743a', '#ffffff40');
};

const POOL = ['#e8b90f', '#1c4fc2', '#d62828', '#6d2f9e', '#ef7d12', '#147a3d', '#7f1d1d', '#111111'];

const pool: Painter = (c, x, y, r, i) => {
  const n = (i % 15) + 1;
  const color = POOL[(n - 1) % 8]!;
  const striped = n > 8;
  c.fillStyle = striped ? '#fafafa' : color;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  if (striped) {
    c.fillStyle = color;
    c.fillRect(x - r, y - r * 0.52, r * 2, r * 1.04);
  }
  if (r >= 9) {
    c.fillStyle = '#fafafa';
    dot(c, x, y, r * 0.38);
    c.fillStyle = '#111111';
    c.font = `700 ${r * 0.42}px "Shantell Sans", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(n), x, y + 0.5);
  }
  rimAndShine(c, x, y, r, '#00000044', '#ffffff99');
};

const NEON = ['#ff3fa4', '#27e0ff', '#a6ff3d', '#ffd23d', '#b98cff'];

const neon: Painter = (c, x, y, r, i) => {
  const color = NEON[i % NEON.length]!;
  c.fillStyle = '#12122a';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.strokeStyle = color;
  c.globalAlpha = 0.28;
  c.lineWidth = 9;
  c.beginPath();
  c.arc(x, y, r - 2, 0, Math.PI * 2);
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(x, y, r - 2, 0, Math.PI * 2);
  c.stroke();
  if (r > 16) {
    c.globalAlpha = 0.55;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, r * 0.6, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }
};

const FRUIT = [
  { rind: '#f08a1d', pith: '#ffe9c7', flesh: '#ffa62b' },
  { rind: '#5fa52c', pith: '#f2f8c9', flesh: '#b4dc4b' },
  { rind: '#e8627a', pith: '#ffe6e0', flesh: '#ff8a8a' },
  { rind: '#e9c91c', pith: '#fff8cf', flesh: '#ffe34d' },
];

const fruit: Painter = (c, x, y, r, i) => {
  const look = FRUIT[i % FRUIT.length]!;
  c.fillStyle = look.rind;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = look.pith;
  dot(c, x, y, Math.max(0.5, r * 0.88));
  c.fillStyle = look.flesh;
  const segments = 8;
  const inner = Math.max(0.5, r * 0.8);
  for (let k = 0; k < segments; k++) {
    const a = (k / segments) * Math.PI * 2 + i;
    c.beginPath();
    c.moveTo(x + Math.cos(a + 0.39) * r * 0.06, y + Math.sin(a + 0.39) * r * 0.06);
    c.arc(x, y, inner, a + 0.06, a + (Math.PI * 2) / segments - 0.06);
    c.closePath();
    c.fill();
  }
};

const snowballs: Painter = (c, x, y, r, i) => {
  c.fillStyle = '#f4f8ff';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = '#dbe6f5';
  scatter(x, y, r, i, 8, (px, py, k) => dot(c, px, py, 1.2 + (k % 3) * 0.8));
  rimAndShine(c, x, y, r, '#a9bcd6', '#ffffffcc');
};

const ORNAMENT = ['#d62f3a', '#e0a400', '#2f9e44', '#2f6fdb', '#9b4fd6'];

const ornaments: Painter = (c, x, y, r, i) => {
  const color = ORNAMENT[i % ORNAMENT.length]!;
  c.fillStyle = color;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  // A pale band with dots across the middle.
  c.fillStyle = '#ffffffaa';
  c.fillRect(x - r, y - r * 0.18, r * 2, r * 0.36);
  c.fillStyle = color;
  for (let k = -3; k <= 3; k++) dot(c, x + k * r * 0.28, y, Math.max(0.6, r * 0.06));
  // The metal cap at the top.
  c.fillStyle = '#d9c27a';
  c.fillRect(x - r * 0.22, y - r, r * 0.44, r * 0.2);
  rimAndShine(c, x, y, r, '#00000044', '#ffffffcc');
};

const GIFT = [
  { box: '#d62f3a', ribbon: '#ffd33d' },
  { box: '#2f9e44', ribbon: '#ffffff' },
  { box: '#2f6fdb', ribbon: '#ff8cc2' },
  { box: '#9b4fd6', ribbon: '#ffd33d' },
];

const gifts: Painter = (c, x, y, r, i) => {
  const look = GIFT[i % GIFT.length]!;
  c.fillStyle = look.box;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = look.ribbon;
  const band = Math.max(2, r * 0.22);
  c.fillRect(x - band / 2, y - r, band, r * 2);
  c.fillRect(x - r, y - band / 2, r * 2, band);
  c.beginPath();
  c.ellipse(x - r * 0.22, y - band, r * 0.24, r * 0.14, -0.6, 0, Math.PI * 2);
  c.ellipse(x + r * 0.22, y - band, r * 0.24, r * 0.14, 0.6, 0, Math.PI * 2);
  c.fill();
  rimAndShine(c, x, y, r, '#00000040', '#ffffff66');
};

const SPRINKLES = ['#ffd33d', '#4fb3ff', '#57d977', '#ffffff', '#b57bff'];

const donuts: Painter = (c, x, y, r, i) => {
  c.fillStyle = '#d9a066';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  // Icing with a wavy edge.
  c.fillStyle = i % 2 ? '#ff8fb8' : '#6b3e26';
  c.beginPath();
  for (let a = 0; a <= 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    const rr = r * (0.8 + Math.sin(a * 2.3 + i) * 0.05);
    if (a === 0) c.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
    else c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  c.fill();
  scatter(x, y, r * 0.75, i, 6, (px, py, k) => {
    if (Math.hypot(px - x, py - y) < r * 0.36) return;
    c.strokeStyle = SPRINKLES[k % SPRINKLES.length]!;
    c.lineWidth = Math.max(1, r * 0.06);
    c.beginPath();
    c.moveTo(px - 2, py - 1);
    c.lineTo(px + 2, py + 1);
    c.stroke();
  });
  // The hole is solid in the game, so it's drawn as dough in shadow.
  c.fillStyle = '#9a6a38';
  dot(c, x, y, Math.max(1, r * 0.26));
  c.fillStyle = '#7a5129';
  dot(c, x, y + r * 0.05, Math.max(0.6, r * 0.18));
  rimAndShine(c, x, y, r, '#8a5a2b', '#ffffff55');
};

export const OBSTACLE_STYLES: Record<string, ObstacleStyle> = {
  candy: { paint: candy, debris: (i) => CANDY[i % CANDY.length]!.fill },
  bw: { paint: blackWhite, debris: (i) => (i % 2 === 0 ? '#161616' : '#e8e8e8') },
  planets: { paint: planets, debris: () => '#a8836a' },
  moon: { paint: moon, debris: () => '#a4a7b0' },
  cookies: { paint: cookies, debris: () => '#c28f4f' },
  pool: { paint: pool, debris: (i) => POOL[i % 8]! },
  neon: { paint: neon, debris: (i) => NEON[i % NEON.length]! },
  fruit: { paint: fruit, debris: (i) => FRUIT[i % FRUIT.length]!.flesh },
  snowballs: { paint: snowballs, debris: () => '#e6eef9' },
  ornaments: { paint: ornaments, debris: (i) => ORNAMENT[i % ORNAMENT.length]! },
  gifts: { paint: gifts, debris: (i) => GIFT[i % GIFT.length]!.box },
  donuts: { paint: donuts, debris: () => '#d9a066' },
};

export function obstacleStyle(id: string | undefined): ObstacleStyle {
  return (id && OBSTACLE_STYLES[id]) || OBSTACLE_STYLES.candy!;
}

/** Draws one obstacle, clipped to its circle. */
/** Traces a rock's outline: a circle, or its shape turned by rot. */
export function rockPath(c: CanvasRenderingContext2D, x: number, y: number, r: number, shape?: RockShape, rot = 0): void {
  const pts = localOutline(shape, r);
  c.beginPath();
  if (!pts) {
    c.arc(x, y, r, 0, Math.PI * 2);
    return;
  }
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  pts.forEach(([px, py], k) => {
    const X = x + px * cos - py * sin;
    const Y = y + px * sin + py * cos;
    if (k === 0) c.moveTo(X, Y);
    else c.lineTo(X, Y);
  });
  c.closePath();
}

/**
 * Draws one rock in a design. The design paints a disc, clipped to the rock's outline, so every
 * design works with every shape. Shaped rocks get their own rim, since the disc's rim is cut off.
 */
export function drawObstacle(c: CanvasRenderingContext2D, style: ObstacleStyle, x: number, y: number, r: number, i: number, shape?: RockShape, rot = 0): void {
  const shaped = !!shape && shape !== 'circle';
  c.save();
  rockPath(c, x, y, r, shape, rot);
  c.clip();
  style.paint(c, x, y, r, i);
  if (shaped) {
    // A soft inner rim along the flat sides gives the shape depth, like the round rocks have.
    rockPath(c, x, y + 2, r, shape, rot);
    c.strokeStyle = 'rgba(0,0,0,0.22)';
    c.lineWidth = 6;
    c.stroke();
    rockPath(c, x, y, r - 3, shape, rot);
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
  if (shaped) {
    rockPath(c, x, y, r, shape, rot);
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 1.4;
    c.stroke();
  }
}

/** A small repeatable number for a rock, so its cracks always look the same. */
function hash(x: number, y: number, k: number): number {
  const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Unbreakable stone: dark slate, cross-hatched and chiselled, held by an iron band with rivets.
 * It never takes the board's obstacle design, so it always reads as "this won't break".
 */
export function drawStone(c: CanvasRenderingContext2D, x: number, y: number, r: number, shape: RockShape | undefined, rot: number, dark: boolean): void {
  c.save();
  rockPath(c, x, y, r, shape, rot);
  c.clip();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
  g.addColorStop(0, '#7a8396');
  g.addColorStop(0.55, '#454c5c');
  g.addColorStop(1, '#262a33');
  c.fillStyle = g;
  c.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
  // Cross-hatching, like a pencil shading in stone.
  c.strokeStyle = 'rgba(255,255,255,0.11)';
  c.lineWidth = 1;
  c.beginPath();
  for (let d = -2 * r; d <= 2 * r; d += 6) {
    c.moveTo(x + d - r, y - r);
    c.lineTo(x + d + r, y + r);
    c.moveTo(x + d + r, y - r);
    c.lineTo(x + d - r, y + r);
  }
  c.stroke();
  // Chiselled cracks.
  c.strokeStyle = 'rgba(10,12,18,0.7)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a = hash(x, y, k) * Math.PI * 2;
    const len = r * (0.35 + hash(x, y, k + 9) * 0.35);
    const sx = x + Math.cos(a) * r * 0.2;
    const sy = y + Math.sin(a) * r * 0.2;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a + 0.4) * len * 0.5, sy + Math.sin(a + 0.4) * len * 0.5);
    c.lineTo(sx + Math.cos(a - 0.2) * len, sy + Math.sin(a - 0.2) * len);
    c.stroke();
  }
  // The iron band across the middle, turned with the rock.
  c.translate(x, y);
  c.rotate(rot);
  const bh = Math.max(5, r * 0.32);
  c.fillStyle = '#8b92a1';
  c.fillRect(-r - 2, -bh / 2, r * 2 + 4, bh);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(-r - 2, -bh / 2, r * 2 + 4, Math.max(1.2, bh * 0.22));
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.fillRect(-r - 2, bh / 2 - Math.max(1.2, bh * 0.2), r * 2 + 4, Math.max(1.2, bh * 0.2));
  const rivets = Math.max(2, Math.round(r / 11));
  for (let k = 0; k < rivets; k++) {
    const rx = -r * 0.7 + (k * r * 1.4) / Math.max(1, rivets - 1);
    c.beginPath();
    c.arc(rx, 0, Math.max(1.6, bh * 0.2), 0, Math.PI * 2);
    c.fillStyle = '#e4e7ec';
    c.fill();
    c.strokeStyle = '#2a2e37';
    c.lineWidth = 1;
    c.stroke();
  }
  c.restore();
  // A bold outline, light on the dark boards and dark on paper.
  rockPath(c, x, y, r, shape, rot);
  c.strokeStyle = dark ? '#f6f1df' : '#13151c';
  c.lineWidth = 2.6;
  c.stroke();
}

/**
 * Bouncy pad: glossy coral rubber with a teal rim and a spring drawn inside. squash (0 to 1)
 * flattens it for a moment when a shot bounces off.
 */
export function drawPad(c: CanvasRenderingContext2D, x: number, y: number, r: number, shape: RockShape | undefined, rot: number, squash: number, dark: boolean): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = Math.max(0, Math.min(1, squash));
  c.scale(1 + 0.2 * s, 1 - 0.2 * s);
  c.rotate(-rot);
  c.translate(-x, -y);
  rockPath(c, x, y, r, shape, rot);
  c.save();
  c.clip();
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, '#ff8a6b');
  g.addColorStop(0.5, '#ff5d73');
  g.addColorStop(1, '#e8436a');
  c.fillStyle = g;
  c.fillRect(x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6);
  // The spring coiled inside.
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.beginPath();
  const turns = 5;
  for (let k = 0; k <= turns * 2; k++) {
    const px = -r * 0.62 + (k / (turns * 2)) * r * 1.24;
    const py = (k % 2 === 0 ? -1 : 1) * r * 0.22;
    if (k === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.stroke();
  // Shine.
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.beginPath();
  c.ellipse(-r * 0.3, -r * 0.32, r * 0.35, r * 0.13, -0.25, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // A teal rubber rim, then a clear outline for the theme.
  rockPath(c, x, y, r - 1.5, shape, rot);
  c.strokeStyle = '#14c2b0';
  c.lineWidth = 3;
  c.stroke();
  rockPath(c, x, y, r, shape, rot);
  c.strokeStyle = dark ? '#ffffff' : '#1b1d2a';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
