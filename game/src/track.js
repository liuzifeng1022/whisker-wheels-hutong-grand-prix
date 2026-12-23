// Whisker Wheels — track geometry: a closed Catmull-Rom spline through the
// control points, resampled evenly by arc length so "distance along track"
// is a single number every system (laps, AI, items, minimap) can share.
'use strict';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

class Track {
  constructor(def) {
    this.def = def;
    this.halfWidth = RACE.trackHalfWidth;
    // The grid always launches UP the screen: if the authored points would
    // send the field downwards first (steering feels inverted), run the
    // circuit the other way round from the same start line.
    let pts = def.points;
    if (pts[1][1] > pts[0][1]) pts = [pts[0]].concat(pts.slice(1).reverse());
    // Dense spline samples, then an even resample by arc length.
    const n = pts.length, dense = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      for (let j = 0; j < 160; j++) dense.push(catmullRom(p0, p1, p2, p3, j / 160));
    }
    const cum = [0];
    for (let i = 1; i <= dense.length; i++) {
      const a = dense[i - 1], b = dense[i % dense.length];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.length = cum[cum.length - 1];
    this.count = 1600;
    this.samples = [];
    let seg = 0;
    for (let i = 0; i < this.count; i++) {
      const s = (i / this.count) * this.length;
      while (seg < dense.length - 1 && cum[seg + 1] < s) seg++;
      const a = dense[seg % dense.length], b = dense[(seg + 1) % dense.length];
      const span = Math.max(1e-6, cum[seg + 1] - cum[seg]);
      const f = Math.min(1, Math.max(0, (s - cum[seg]) / span));
      this.samples.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f });
    }
    for (let i = 0; i < this.count; i++) {
      const prev = this.samples[(i - 1 + this.count) % this.count];
      const next = this.samples[(i + 1) % this.count];
      const dx = next.x - prev.x, dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const s = this.samples[i];
      s.tx = dx / len; s.ty = dy / len;      // tangent (direction of travel)
      s.nx = -s.ty; s.ny = s.tx;             // left normal
      s.angle = Math.atan2(s.ty, s.tx);
    }
    // Curvature ahead of each sample, for AI braking and drift hints.
    for (let i = 0; i < this.count; i++) {
      let turn = 0;
      for (let k = 4; k <= 44; k += 8) {
        const a = this.samples[(i + k) % this.count].angle;
        const b = this.samples[(i + k + 8) % this.count].angle;
        turn += Math.abs(angleDiff(b, a));
      }
      this.samples[i].curve = turn;
    }
    // World bounds, for the minimap and the pre-rendered ground layer.
    this.minX = Math.min(...this.samples.map(s => s.x)) - 820;
    this.maxX = Math.max(...this.samples.map(s => s.x)) + 820;
    this.minY = Math.min(...this.samples.map(s => s.y)) - 820;
    this.maxY = Math.max(...this.samples.map(s => s.y)) + 820;
  }

  wrapS(s) { return ((s % this.length) + this.length) % this.length; }

  // Point at arc-distance s, offset sideways by `lateral` (left is positive).
  pointAt(s, lateral = 0) {
    const f = (this.wrapS(s) / this.length) * this.count;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    const a = this.samples[i], b = this.samples[j];
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    const tx = a.tx + (b.tx - a.tx) * t, ty = a.ty + (b.ty - a.ty) * t;
    const len = Math.hypot(tx, ty) || 1;
    return {
      x: x + (-ty / len) * lateral, y: y + (tx / len) * lateral,
      tx: tx / len, ty: ty / len, angle: Math.atan2(ty, tx), index: i,
      curve: a.curve,
    };
  }

  // Nearest sample index near a hint (karts move a few samples per frame, so a
  // window search is exact in practice and immune to shortcuts across the infield).
  nearestIndex(x, y, hint) {
    let best = hint, bestD = Infinity;
    for (let k = -56; k <= 72; k++) {
      const i = ((hint + k) % this.count + this.count) % this.count;
      const s = this.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return { index: best, dist: Math.sqrt(bestD) };
  }

  // Coarse distance to the centreline, for placing scenery off the asphalt.
  coarseDist(x, y) {
    let best = Infinity;
    for (let i = 0; i < this.count; i += 6) {
      const s = this.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
// Small deterministic RNG so scenery and staged screenshots are stable.
function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
