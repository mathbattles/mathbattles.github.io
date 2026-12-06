import { PLANE_H, PLANE_W, SOLDIER_R, SPAWN_CLEARANCE } from './constants';
import { Rng } from './rng';
import { pickShape, rockTouches, type RockShape } from './shapes';
import { Terrain, type Circle } from './terrain';

/**
 * The newer map generators. Generation 2: layouts (classic, clusters, walls, caves), mirrored
 * maps, cover between enemy spawns, unbreakable stone and bouncy pads. Generation 3 drops caves
 * and bouncy pads, and its mirrored maps are only roughly mirrored: every copied rock moves,
 * grows or shrinks a little, and each half gets a few loose rocks of its own.
 * Everything comes from the seed, so replays rebuild the same map.
 */

export type Layout = 'classic' | 'clusters' | 'walls' | 'caves';
export const LAYOUTS: readonly Layout[] = ['classic', 'clusters', 'walls', 'caves'];
/** The layouts generation 3 uses: no caves. */
export const LAYOUTS_3: readonly Layout[] = ['classic', 'clusters', 'walls'];
export type MapGen = 2 | 3;

interface GenOptions {
  shapes: 'mixed' | 'circles';
  mirror: boolean;
}

const clampX = (x: number, mirror: boolean) => Math.max(10, Math.min((mirror ? PLANE_W / 2 : PLANE_W) - 10, x));
const clampY = (y: number) => Math.max(10, Math.min(PLANE_H - 10, y));

/** Which layout a seed gets. */
export function layoutFor(seed: number, gen: MapGen = 3): Layout {
  const r = new Rng((Math.trunc(seed) ^ 0x6a09e667) >>> 0);
  const roll = r.next();
  if (gen === 3) return roll < 0.4 ? 'classic' : roll < 0.68 ? 'clusters' : 'walls';
  return roll < 0.34 ? 'classic' : roll < 0.56 ? 'clusters' : roll < 0.8 ? 'walls' : 'caves';
}

/** Builds a random map for a seed. Mirrored maps are generated on the left half and copied. */
export function generateMap(seed: number, opts: GenOptions, gen: MapGen = 3): Circle[] {
  const rng = new Rng((Math.trunc(seed) ^ 0x3c6ef372) >>> 0);
  const layout = layoutFor(seed, gen);
  const m = opts.mirror;
  let rocks: Circle[];
  switch (layout) {
    case 'clusters': rocks = clusters(rng, m); break;
    case 'walls': rocks = walls(rng, m); break;
    case 'caves': rocks = caves(rng, m); break;
    default: rocks = classic(rng, m);
  }
  // Shapes, then materials.
  rocks = rocks.map((c) => {
    if (c.shape || opts.shapes !== 'mixed') return c;
    const shape: RockShape = pickShape(rng.next());
    return shape === 'circle' ? c : { ...c, shape, rot: Math.round(rng.next() * 628) / 100 };
  });
  for (const c of rocks) if (c.r >= 18 && rng.next() < 0.12) c.mat = 'stone';
  if (gen === 3) {
    // No bouncy pads. Mirrored maps are only roughly mirrored, so the halves don't match exactly.
    if (!m) return stripShapes(rocks, opts);
    const out = mirrorRocks(rocks, rng);
    for (const half of [0, 1]) {
      const extra = 1 + rng.int(2);
      for (let i = 0; i < extra; i++) {
        out.push({ x: Math.round(half * PLANE_W / 2 + 20 + rng.int(PLANE_W / 2 - 40)), y: clampY(rng.int(PLANE_H)), r: 14 + rng.int(11) });
      }
    }
    return stripShapes(out, opts);
  }
  const pads = 1 + (rng.next() < 0.5 ? 1 : 0);
  for (let i = 0; i < pads; i++) {
    const r = 19 + rng.int(6);
    const shape: RockShape = rng.next() < 0.5 ? 'pill' : 'rounded';
    rocks.push({ x: clampX(rng.int(m ? PLANE_W / 2 : PLANE_W), m), y: clampY(rng.int(PLANE_H)), r, shape, rot: Math.round(rng.next() * 314) / 100, mat: 'bouncy' });
  }
  // "Circles only" means every rock is round, walls and pads included.
  rocks = stripShapes(rocks, opts);
  return m ? mirrorRocks(rocks) : rocks;
}

/** "Circles only" means every rock is round, walls included. */
function stripShapes(rocks: Circle[], opts: GenOptions): Circle[] {
  return opts.shapes !== 'mixed' ? rocks.map(({ shape: _shape, rot: _rot, ...c }) => c) : rocks;
}

/**
 * Copies the left half onto the right, turning shapes the other way so both halves match.
 * With `jitter`, each copy is moved, resized and turned a little, so the halves are close but
 * not identical. Small rocks move less, so walls made of them stay closed.
 */
export function mirrorRocks(left: Circle[], jitter?: Rng): Circle[] {
  const out: Circle[] = [];
  for (const c of left) {
    if (c.x >= PLANE_W / 2) continue;
    out.push(c);
    // A rock sitting right on the middle line would only overlap its own copy.
    if (PLANE_W / 2 - c.x < 3) continue;
    if (!jitter) {
      out.push({ ...c, x: PLANE_W - c.x, ...(c.rot !== undefined ? { rot: Math.round(-c.rot * 100) / 100 } : {}) });
      continue;
    }
    const move = Math.min(15, c.r * 0.35);
    const x = Math.round(Math.max(PLANE_W / 2, Math.min(PLANE_W - 10, PLANE_W - c.x + (jitter.next() * 2 - 1) * move)));
    const y = Math.round(clampY(c.y + (jitter.next() * 2 - 1) * move));
    const r = Math.max(12, Math.round(c.r * (0.88 + jitter.next() * 0.24)));
    const turn = (jitter.next() * 2 - 1) * 0.6;
    out.push({ ...c, x, y, r, ...(c.rot !== undefined ? { rot: Math.round((-c.rot + turn) * 100) / 100 } : {}) });
  }
  return out;
}

function classic(rng: Rng, m: boolean): Circle[] {
  const count = Math.max(6, Math.round(rng.gaussian() * 5 + 15)) * (m ? 0.5 : 1);
  const out: Circle[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.max(14, Math.round(rng.gaussian() * 18 + 38));
    out.push({ x: rng.int(m ? PLANE_W / 2 : PLANE_W), y: rng.int(PLANE_H), r });
  }
  return out;
}

function clusters(rng: Rng, m: boolean): Circle[] {
  const out: Circle[] = [];
  const groups = (m ? 2 : 3) + rng.int(m ? 2 : 3);
  for (let g = 0; g < groups; g++) {
    const cx = 60 + rng.int((m ? PLANE_W / 2 : PLANE_W) - 120);
    const cy = 60 + rng.int(PLANE_H - 120);
    const n = 4 + rng.int(5);
    for (let i = 0; i < n; i++) {
      out.push({ x: clampX(cx + rng.gaussian() * 42, m), y: clampY(cy + rng.gaussian() * 42), r: 14 + rng.int(22) });
    }
  }
  return out;
}

function walls(rng: Rng, m: boolean): Circle[] {
  const out: Circle[] = [];
  const chains = (m ? 1 : 2) + rng.int(m ? 2 : 3);
  for (let w = 0; w < chains; w++) {
    let x = 60 + rng.int((m ? PLANE_W / 2 : PLANE_W) - 120);
    let y = 50 + rng.int(PLANE_H - 100);
    let a = rng.next() * Math.PI * 2;
    const bend = (rng.next() - 0.5) * 0.012;
    const length = 150 + rng.int(220);
    const r = 13 + rng.int(8);
    const rect = rng.next() < 0.5;
    for (let d = 0; d < length; d += r * 1.3) {
      out.push(rect ? { x: clampX(x, m), y: clampY(y), r, shape: 'rect', rot: Math.round(a * 100) / 100 } : { x: clampX(x, m), y: clampY(y), r });
      x += Math.cos(a) * r * 1.3;
      y += Math.sin(a) * r * 1.3;
      a += bend * r;
      if (x < 15 || y < 15 || y > PLANE_H - 15 || x > (m ? PLANE_W / 2 : PLANE_W) - 15) break;
    }
  }
  // A few loose rocks between the walls.
  for (let i = 0; i < (m ? 2 : 4); i++) out.push({ x: rng.int(m ? PLANE_W / 2 : PLANE_W), y: rng.int(PLANE_H), r: 18 + rng.int(18) });
  return out;
}

function caves(rng: Rng, m: boolean): Circle[] {
  // A solid band of rock...
  const top = PLANE_H * (0.22 + rng.next() * 0.1);
  const bottom = PLANE_H * (0.7 + rng.next() * 0.1);
  const left = PLANE_W * 0.18;
  const right = m ? PLANE_W / 2 + 10 : PLANE_W * 0.82;
  const cells: Circle[] = [];
  for (let y = top; y <= bottom; y += 30) {
    for (let x = left; x <= right; x += 30) cells.push({ x: Math.round(x + (rng.next() - 0.5) * 8), y: Math.round(y + (rng.next() - 0.5) * 8), r: 24 });
  }
  // ...with winding tunnels and a few pockets carved out.
  const tunnels = Array.from({ length: 1 + rng.int(2) }, () => ({ y0: top + (bottom - top) * (0.25 + rng.next() * 0.5), amp: 20 + rng.int(40), freq: 0.01 + rng.next() * 0.02, ph: rng.next() * 6 }));
  const pockets = Array.from({ length: 2 + rng.int(2) }, () => ({ x: left + rng.next() * (right - left), y: top + rng.next() * (bottom - top), r: 40 + rng.int(20) }));
  return cells.filter((c) => {
    for (const t of tunnels) if (Math.abs(c.y - (t.y0 + Math.sin(c.x * t.freq + t.ph) * t.amp)) < 32) return false;
    for (const p of pockets) if (Math.hypot(c.x - p.x, c.y - p.y) < p.r) return false;
    return true;
  });
}

/** True when nothing solid lies on the straight line between two soldiers. */
export function lineOfSight(terrain: Terrain, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const skip = SOLDIER_R + 2;
  for (let d = skip; d < len - skip; d += 3) {
    const x = Math.round(a.x + ((b.x - a.x) * d) / len);
    const y = Math.round(a.y + ((b.y - a.y) * d) / len);
    if (terrain.solidAt(x, y)) return false;
  }
  return true;
}

/**
 * Cover from spawn: a rock on any clear straight line between enemies. 'all' blocks every pair
 * (ranked) and reports failure if it can't; 'most' blocks three in four (casual).
 */
export function addCover(
  seed: number,
  rocks: Circle[],
  spots: { x: number; y: number }[],
  pairs: [number, number][],
  mode: 'all' | 'most',
  mirror: boolean,
): Circle[] | null {
  const rng = new Rng((Math.trunc(seed) ^ 0x510e527f) >>> 0);
  const out = [...rocks];
  for (const [i, j] of pairs) {
    const a = spots[i]!;
    const b = spots[j]!;
    if (!lineOfSight(new Terrain(out), a, b)) continue;
    if (mode === 'most' && rng.next() >= 0.75) continue;
    let done = false;
    for (let k = 0; k < 16 && !done; k++) {
      // On a mirrored map a pair facing across the middle gets its rock right on the middle line.
      const t = mirror && Math.abs(a.x + b.x - PLANE_W) < 2 ? 0.5 : 0.35 + rng.next() * 0.3;
      const r = 26 + rng.int(13);
      const c: Circle = { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t), r };
      if (spots.some((s) => rockTouches(c, s.x, s.y, SPAWN_CLEARANCE))) continue;
      out.push(c);
      if (mirror && Math.abs(c.x - PLANE_W / 2) > 3) out.push({ ...c, x: PLANE_W - c.x });
      done = !lineOfSight(new Terrain(out), a, b);
    }
    if (!done && mode === 'all') return null;
  }
  return out;
}
