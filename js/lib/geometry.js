// Trace line -> blueprint segments. Pure: the state depends only on t, so scrubbing backwards is exact.
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const phase = (t, a, b) => clamp01((t - a) / (b - a));
const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2); // cubic in-out
const lerp = (a, b, k) => a + (b - a) * k;

// from: { x, y, w } the trace line's baseline; to: target segments [{x1,y1,x2,y2}].
// Phases: detach (line lifts off its text), straighten (pieces spread to equal lengths), move (pieces fly to their places).
export function piecesAt(from, to, t) {
  const k = to.length;
  const lift = ease(phase(t, 0, 0.2));            // detach: small drop below the text
  const spread = ease(phase(t, 0.15, 0.4));       // straighten: gaps open between pieces
  return to.map((seg, j) => {
    const a = from.x + (from.w * j) / k, b = from.x + (from.w * (j + 1)) / k;
    const gap = (from.w / k) * 0.12 * spread;
    const y = from.y + 14 * lift;
    const start = { x1: a + gap, y1: y, x2: b - gap, y2: y };
    const m = ease(phase(t, 0.35 + j * 0.06, 0.85 + j * 0.03)); // staggered move
    return {
      x1: lerp(start.x1, seg.x1, m), y1: lerp(start.y1, seg.y1, m),
      x2: lerp(start.x2, seg.x2, m), y2: lerp(start.y2, seg.y2, m),
    };
  });
}

// Rectangle as 4 segments (top, right, bottom, left), drawn clockwise.
export const box = (x, y, w, h) => [
  { x1: x, y1: y, x2: x + w, y2: y }, { x1: x + w, y1: y, x2: x + w, y2: y + h },
  { x1: x + w, y1: y + h, x2: x, y2: y + h }, { x1: x, y1: y + h, x2: x, y2: y },
];

export const easeInOut = ease;
export const lerpRect = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), o: lerp(a.o ?? 1, b.o ?? 1, k) });

// Keyframes: [{ p, v: [numbers] }] sorted by p. Returns eased interpolation of v at p (held outside the range).
export function keyframesAt(keys, p) {
  if (p <= keys[0].p) return keys[0].v.slice();
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i].p) {
      const a = keys[i - 1], b = keys[i], k = ease((p - a.p) / (b.p - a.p));
      return a.v.map((x, j) => lerp(x, b.v[j], k));
    }
  }
  return keys[keys.length - 1].v.slice();
}

// Stages of a growing drawing: node positions per stage (null = absent). Returns { x, y, w, h, o } per node at t in [0, stages-1].
export function stageAt(nodes, t) {
  const i = Math.max(0, Math.min(Math.floor(t), nodes[0].at.length - 2)), k = ease(clamp01(t - i));
  return nodes.map(n => {
    const a = n.at[i], b = n.at[i + 1];
    if (!a && !b) return { x: 0, y: 0, w: 0, h: 0, o: 0 };
    if (!a) return { ...b, o: k };
    if (!b) return { ...a, o: 1 - k };
    return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), o: 1 };
  });
}
