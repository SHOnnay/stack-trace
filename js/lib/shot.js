// The opening shot's pure parts: timeline, the window that grows out of the ink cursor, the code corridor
// behind it, and the choice of which glyphs rebuild the first line. No DOM here, so it can be tested.

// Hero chapter progress (0..1) for each beat. Landing happens before the hello chapter takes over at p = 1.
export const SHOT = {
  ledeOut: [0, 0.03],
  zoom: [0.02, 0.4],      // the poster scales about the ink cursor until the window fills the screen
  travel: [0.02, 0.6],    // the camera moves down the corridor, slowing to a stop
  pick: [0.54, 0.62],     // the glyphs of the first line light up in the code around you
  fly: [0.6, 0.84],       // they fly into the editor, left to right; the last one lands by 0.84
  land: 0.86,             // the real characters replace them
  frame: [0.74, 0.92],    // the editor frame and title arrive
};

export const clamp01 = v => Math.min(1, Math.max(0, v));
export const phase = (v, a, b) => clamp01((v - a) / (b - a));
export const smooth = k => k * k * (3 - 2 * k);

// Scale that makes a w×h window centred on O cover a W×H screen.
export function fullScale(ink, O, W, H) {
  return 1.04 * Math.max((2 * Math.max(O.x, W - O.x)) / ink.w, (2 * Math.max(O.y, H - O.y)) / ink.h);
}
// Exponential interpolation: equal scroll gives equal change of scale, so the push feels steady.
export function zoomScale(p, sFull) {
  return Math.exp(Math.log(sFull) * smooth(phase(p, SHOT.zoom[0], SHOT.zoom[1])));
}
export function windowRect(ink, O, s) {
  return { x: O.x - (ink.w * s) / 2, y: O.y - (ink.h * s) / 2, w: ink.w * s, h: ink.h * s };
}

// Camera depth along the corridor: decelerates to a stop at the end of travel.
export const CORRIDOR_DEPTH = 9;
export function cameraZ(p, drift = 0) {
  const k = phase(p, SHOT.travel[0], SHOT.travel[1]);
  return CORRIDOR_DEPTH * (1 - (1 - k) * (1 - k)) + drift;
}

// The corridor is a run of code frames: rectangular planes of text facing the camera at an even spacing, so
// passing them has a beat. Each frame carries one line along its top and bottom edge and a block of lines
// outside its left and right edges; the middle stays empty, for the amber cursor. Lines run on through the
// program in reading order. The last frame is the one the camera stops in front of (the "rest" frame): its
// opening surrounds the editor.
export const REST_K = 0.62;                       // apparent scale of the rest frame when the camera stops
export const REST_Z = CORRIDOR_DEPTH + 1 / REST_K;
export const FRAME_GAP = 0.95;
export const SIDE = 3;                            // lines per side block
export function frames(program, rest, { gap = FRAME_GAP, beyond = 4 } = {}) {
  const per = 2 + 2 * SIDE, out = [];
  const first = REST_Z - Math.floor((REST_Z - 1.2) / gap) * gap;
  let n = 0;
  const count = Math.round((REST_Z - first) / gap) + beyond + 1;
  for (let f = 0; f < count; f++) {
    const z = first + f * gap, isRest = Math.abs(z - REST_Z) < 1e-6;
    const src = isRest ? rest : Array.from({ length: per }, () => program[n++ % program.length]);
    const lines = [];
    lines.push({ side: 'T', row: 0, text: src[0] });
    for (let r = 0; r < SIDE; r++) lines.push({ side: 'L', row: r, text: src[1 + r] });
    for (let r = 0; r < SIDE; r++) lines.push({ side: 'R', row: r, text: src[1 + SIDE + r] });
    lines.push({ side: 'B', row: 0, text: src[per - 1] });
    out.push({ f, z, rest: isRest, lines });
  }
  return out;
}

// Perspective projection. U is the screen's half-size in pixels; k is the scale at that depth.
export function project(item, cz, vp, U) {
  const d = item.z - cz;
  if (d <= 0.05) return null;
  const k = 1 / d;
  return { x: vp.x + (item.x || 0) * k * U, y: vp.y + (item.y || 0) * k * U, k, d };
}

// For each character of the target, pick a cell of the rest frame that holds it: the nearest unused one to
// the character's slot, so every glyph travels a short, inward path and none cross the whole screen.
// cells: [{ ch, x, y, id }], slots: [{ x, y }]. Spaces are not flown. Returns [{ j, ch, cell }].
export function pickNearest(target, cells, slots) {
  const used = new Set(), picks = [];
  [...target].forEach((ch, j) => {
    if (ch === ' ' || !slots[j]) return;
    let best = null, bd = Infinity;
    for (const c of cells) {
      if (c.ch !== ch || used.has(c.id)) continue;
      const d = (c.x - slots[j].x) ** 2 + (c.y - slots[j].y) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return;
    used.add(best.id); picks.push({ j, ch, cell: best });
  });
  return picks;
}

// Quadratic arc from a to b, bowed toward c: glyphs swing in rather than sliding straight.
export function arc(a, b, c, k) {
  const u = 1 - k;
  return { x: u * u * a.x + 2 * u * k * c.x + k * k * b.x, y: u * u * a.y + 2 * u * k * c.y + k * k * b.y };
}
