// Chapter 5: the trace becomes the system, drawn as a transit map.
// The red incident collapses into the amber cursor; the stack trace prints out of it; the cursor reads it bottom-up
// as one continuous line, and every frame becomes a station (solid: the worker's own stack trace shows it; dotted: the
// upstream services, known from distributed-tracing spans that share one trace ID). What neither can show
// (the queue's topology, the database, the provider, the boundary, the timeout) is drawn dashed and tagged with
// where that knowledge comes from. Pure function of p, so scrolling back is exact; t only animates idle life.
import { phase, clamp01 } from '../lib/geometry.js';
import { measureStrip } from '../lib/strip.js';

const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const SANS = '"Bricolage Grotesque", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const HEX = { amber: '#ffb21a', alarm: '#ff3b1f', alarmDeep: '#1a0402', alarmInk: '#fff1ee', night: '#050814', blue: '#0f2f9e', ink: '#0b1d5c', bug: '#e5301a', white: '#f4f6ff', soft: '#9fb3f5', mint: '#8fe3b8', bugLite: '#ff8a73' };
const TRACE = [
  "TypeError: Cannot read properties of undefined (reading 'id')",
  '    at chargeOrder (src/payments/charge.js:42:28)',
  '    at processQueue (src/workers/queue.js:88:13)',
  '    at async Promise.all (index 3)',
  '    at async retryWithBackoff (src/lib/retry.js:21:7)',
  // other processes never appear in a stack trace: the request's path upstream comes from the distributed trace
  'span order-service: orders.checkout (trace 4bf92f35)',
  'span checkout-api: POST /api/checkout (trace 4bf92f35)',
  'span gateway: POST /checkout (trace 4bf92f35)',
];
const SPANS = 5; // TRACE[1..4] are the worker's own stack frames; TRACE[5..] are spans from other services
// beats, in chapter progress
const T = { collapse: [0.02, 0.08], glide: [0.08, 0.15], print: [0.15, 0.26], drop: [0.27, 0.31], draw: [0.31, 0.66], cross: [0.66, 0.74], pull: [0.82, 1] };

// ── colour helpers ─────────────────────────────────────────────────────────
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const backOut = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };


// ── layouts (world units). Solid = a stack-trace frame; dashed + tag = inferred ─
function layoutDesktop() {
  return {
    poster: [16, 40, 1730, 1010],
    title: { x: 60, y: 172, size: 112, lh: 112, lines: ['The error was a map.'] },
    trace: { x: 110, y: 330, size: 15, lh: 25, split: false }, traceCamW: 820,
    label: 23, ref: 14, tag: 14, lw: 13, lw2: 8, off: 22,
    route: [
      { x: 150, y: 620, st: 7, name: 'Gateway', ref: 'span · POST /checkout', side: 'up' },
      { x: 400, y: 620, st: 6, name: 'Checkout API', ref: 'span · POST /api/checkout', side: 'down' },
      { x: 490, y: 620 }, { x: 630, y: 480 },
      { x: 730, y: 480, st: 5, name: 'Order service', ref: 'span · orders.checkout', side: 'up', ix: 2 },
      { x: 828, y: 480, st: 4, minor: 'retryWithBackoff', mref: 'lib/retry.js:21' },
      { x: 978, y: 480, st: 3, minor: 'Promise.all', mref: 'index 3' },
      { x: 1040, y: 480, st: 2, name: 'Queue', ref: 'workers/queue.js:88', side: 'up', ix: 1 },
      { x: 1100, y: 480 }, { x: 1240, y: 620 },
      { x: 1340, y: 620, st: 1, name: 'Payments worker', ref: 'payments/charge.js:42', side: 'up', ix: 2.6 },
    ],
    queue: [4, 10], queueTag: { x: 885, y: 446, name: '4 workers', tag: 'from config', align: 'center' },
    data: [{ x: 730, y: 502 }, { x: 730, y: 660 }, { x: 830, y: 760, db: true }, { x: 1240, y: 760 }, { x: 1340, y: 760 }, { x: 1340, y: 677 }],
    db: { name: 'Orders DB', tag: 'from docs', side: 'down' },
    provider: { x: 1610, y: 620, name: 'Payment provider', tag: 'from logs, by request ID', side: 'up' },
    timeout: { dx: 0, dy: 44, name: '10 s timeout', tag: 'from config', align: 'center' },
    breakAt: 0.5,
    river: [[1500, 40], [1440, 330], [1500, 640], [1460, 1010]], riverW: 74,
    zone: [52, 400, 1410, 850], zoneLabel: 'your system', zoneTag: 'system knowledge',
    bugNote: { dx: 0, dy: -118, align: 'center' },
    legend: { x: 64, y: 925, cols: [0, 270, 590, 1170], row: 0, size: 17 },
    followK: 2.35, breakK: 1.7,
  };
}
function layoutMobile() {
  return {
    poster: [24, -20, 712, 1750],
    title: { x: 54, y: 165, size: 70, lh: 72, lines: ['The error', 'was a map.'] },
    trace: { x: 40, y: -250, size: 15, lh: 22, split: true }, traceCamW: 370,
    label: 29, ref: 16, tag: 26, lw: 15, lw2: 9, off: 24,
    route: [
      { x: 220, y: 360, st: 7, name: 'Gateway', ref: 'span · POST /checkout', side: 'right' },
      { x: 220, y: 490, st: 6, name: 'Checkout API', ref: 'span · POST /api/checkout', side: 'right' },
      { x: 220, y: 540 }, { x: 312, y: 670 },
      { x: 312, y: 730, st: 5, name: 'Order service', ref: 'span · checkout', side: 'right', ix: 1 },
      { x: 312, y: 812, st: 4, minor: 'retry', mref: 'retry.js:21' },
      { x: 312, y: 884, st: 3, minor: 'Promise.all', mref: 'index 3' },
      { x: 312, y: 960, st: 2, name: 'Queue', ref: 'workers/queue.js:88', side: 'right', ix: 1 },
      { x: 312, y: 1010 }, { x: 220, y: 1140 },
      { x: 220, y: 1200, st: 1, name: 'Payments worker', ref: 'payments/charge.js:42', side: 'right', ix: 1 },
    ],
    queue: [4, 10], queueTag: { x: 274, y: 800, name: '4 workers', tag: 'from config', align: 'right' },
    data: [{ x: 288, y: 730 }, { x: 110, y: 730 }, { x: 110, y: 1010, db: true }, { x: 110, y: 1200 }, { x: 196, y: 1200 }],
    db: { name: 'Orders DB', tag: 'from docs', side: 'right' },
    provider: { x: 220, y: 1500, name: 'Payment provider', tag: 'from logs, by request ID', side: 'right' },
    timeout: { dx: -30, dy: 46, name: '10 s timeout', tag: 'from config', align: 'right' },
    breakAt: 0.5,
    river: [[24, 1330], [250, 1375], [470, 1320], [696, 1360]], riverW: 66,
    zone: [56, 322, 692, 1255], zoneLabel: 'your system', zoneTag: 'system knowledge',
    bugNote: { dx: 34, dy: 4, align: 'left' },
    legend: { x: 60, y: 1600, cols: [0], row: 42, size: 27, stack: true },
    followK: 1.8, breakK: 1.5, followDX: 95,
  };
}

// ── path geometry ──────────────────────────────────────────────────────────
function fillet(corners, r) {
  const pts = [];
  corners.forEach((c, i) => {
    if (i === 0 || i === corners.length - 1 || c.st != null || c.db) { pts.push({ x: c.x, y: c.y, src: c }); return; }
    const a = corners[i - 1], b = corners[i + 1];
    const d1 = Math.hypot(c.x - a.x, c.y - a.y), d2 = Math.hypot(b.x - c.x, b.y - c.y);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const p1 = { x: c.x + (a.x - c.x) * rr / d1, y: c.y + (a.y - c.y) * rr / d1 };
    const p2 = { x: c.x + (b.x - c.x) * rr / d2, y: c.y + (b.y - c.y) * rr / d2 };
    for (let k = 0; k <= 10; k++) { const u = k / 10, v = 1 - u; pts.push({ x: v * v * p1.x + 2 * u * v * c.x + u * u * p2.x, y: v * v * p1.y + 2 * u * v * c.y + u * u * p2.y }); }
  });
  // densify straight runs so partial drawing and sampling are smooth
  const dense = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
    for (let k = 1; k <= n; k++) dense.push({ x: lerp(a.x, b.x, k / n), y: lerp(a.y, b.y, k / n), src: k === n ? b.src : undefined });
  }
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  return { pts: dense, cum, total: cum[cum.length - 1] };
}
function at(path, d) {
  const { pts, cum } = path; d = Math.max(0, Math.min(path.total, d));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], seg = cum[hi] - cum[lo] || 1, k = (d - cum[lo]) / seg;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), ang: Math.atan2(b.y - a.y, b.x - a.x) };
}
function distOf(path, src) { const i = path.pts.findIndex(p => p.src === src); return path.cum[Math.max(0, i)]; }
function offsetPoly(corners, d) {
  return corners.map((c, i) => {
    const a = corners[i - 1] || c, b = corners[i + 1] || c;
    const n1 = i > 0 ? norm(c.x - a.x, c.y - a.y) : null, n2 = i < corners.length - 1 ? norm(b.x - c.x, b.y - c.y) : null;
    const na = n1 || n2, nb = n2 || n1;
    let nx = -(na.y + nb.y), ny = na.x + nb.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const cosH = (-na.y * nx + na.x * ny) || 1; // miter length
    return { ...c, x: c.x + nx * d / cosH, y: c.y + ny * d / cosH };
  });
}
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };



export default function trace(sec, { reduced }) {
  const stage = sec.querySelector('.stage'), cv = sec.querySelector('.tr__canvas'), ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, L, M, G, inc, cam = { x: 0, y: 0, s: 1 }, p = 0, raf = 0, visible = false, actorRect = null;
  const sx = x => (x - cam.x) * cam.s + W / 2, sy = y => (y - cam.y) * cam.s + H / 2;
  const lerpCam = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)) });

  function build() {
    DPR = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    M = W < 700; L = M ? layoutMobile() : layoutDesktop();
    const route = fillet(L.route, 46);
    const stops = L.route.filter(c => c.st != null).map(c => ({ ...c, d: distOf(route, c) }));
    const qCorners = offsetPoly(L.route.slice(L.queue[0], L.queue[1] + 1), L.off);
    const queue = fillet(qCorners.map(c => ({ x: c.x, y: c.y })), 40);
    const data = fillet(L.data, 40);
    const dbPt = L.data.find(c => c.db);
    const W0 = L.route[L.route.length - 1], P = L.provider;
    const brk = { x: lerp(W0.x, P.x, L.breakAt), y: lerp(W0.y, P.y, L.breakAt) };
    const [x0, y0, x1, y1] = L.poster;
    const fit = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min(W / (x1 - x0), H / (y1 - y0)) * 0.97 };
    const tl = [];
    TRACE.forEach((line, i) => {
      if (L.trace.split && i > 0) { const m = line.trim().match(/^(.*?)(\s\(.*\))?$/); tl.push({ i, text: m[1], sub: (m[2] || '').trim() }); }
      else if (L.trace.split) tl.push({ i, text: 'TypeError: Cannot read', sub: "properties of undefined (reading 'id')" });
      else tl.push({ i, text: line, sub: '' });
    });
    let y = L.trace.y; tl.forEach(l => { l.y = y; y += L.trace.lh * (l.sub ? 2 : 1); });
    const tb = { x: L.trace.x, y0: L.trace.y - L.trace.size, y1: y };
    const traceCam = { x: L.trace.x + L.traceCamW / 2 - (M ? 20 : 60), y: (tb.y0 + tb.y1) / 2 + (M ? 10 : 20), s: W / L.traceCamW };
    const n = stops.length - 1;
    stops.forEach((s, j) => { s.arrive = T.draw[0] + j * (T.draw[1] - T.draw[0]) / n; });
    stops[0].arrive = T.drop[1] - 0.018;
    G = { route, stops, queue, data, dbPt, W0, brk, fit, tl, tb, traceCam, n };
    inc = buildIncident();
  }

  // the incident's system strip, redrawn exactly where the incident left it (measured from its SVG), as
  // particles the cursor can swallow. Falls back to an even strip if the incident is not on the page.
  function buildIncident() {
    const parts = [], m = measureStrip();
    let nodes, slot, ly, xAt;
    if (m && m.nodes.length === 6) {
      ({ slot, ly } = m); nodes = m.nodes; xAt = { x: m.xm.x + m.xm.w / 2, y: m.xm.y + m.xm.h / 2 };
      nodes.forEach(n => {
        parts.push({ k: 'r', x: n.x + n.w / 2, y: n.y + n.h / 2, w: n.w, h: n.h, c: n.bad ? HEX.alarm : rgba(HEX.alarm, 0.55), fill: n.bad ? '#4a0d06' : null, dash: n.ext });
        if (n.name) { // same place as the SVG label: x + 16, baseline + 34 in viewBox units
          const sc = m.font / 19; ctx.font = `600 ${m.font}px ${SANS}`; const tw = ctx.measureText(n.name).width;
          parts.push({ k: 't', x: n.x + 16 * sc + tw / 2, y: n.y + 34 * sc - m.font * 0.34, w: tw, str: n.name, size: m.font, c: HEX.alarmInk });
        }
      });
      m.links.forEach(l => parts.push({ k: 'l', x: l.x + l.w / 2, y: ly, w: l.w, c: l.bad ? HEX.alarm : rgba(HEX.alarm, 0.5), dash: l.bad }));
      m.pile.forEach(r => parts.push({ k: 'r', x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h, c: HEX.alarm, fill: rgba(HEX.alarm, 0.6) }));
      parts.push({ k: 'x', x: xAt.x, y: xAt.y, size: Math.max(10, m.xm.w), c: HEX.alarm });
    } else {
      const mg = M ? 22 : 56, nN = 6, sx0 = mg, sx1 = W - mg, nw = M ? 42 : 150, nh = M ? 30 : 64;
      ly = M ? H * 0.5 : H * 0.55;
      const gap = (sx1 - sx0 - nN * nw) / (nN - 1); nodes = [];
      for (let i = 0; i < nN; i++) { const x = sx0 + i * (nw + gap); nodes.push({ x, y: ly - nh / 2, w: nw, h: nh }); parts.push({ k: 'r', x: x + nw / 2, y: ly, w: nw, h: nh, c: i === 4 ? HEX.alarm : rgba(HEX.alarm, 0.55), dash: i === 5 }); }
      xAt = { x: (nodes[4].x + nw + nodes[5].x) / 2, y: ly };
      parts.push({ k: 'x', x: xAt.x, y: xAt.y, size: M ? 12 : 18, c: HEX.alarm });
      slot = { w: M ? 12 : 16, h: M ? 20 : 28 }; slot.x = xAt.x - slot.w / 2; slot.y = ly - (M ? 46 : 70);
    }
    const cx = slot.x + slot.w / 2, cy = slot.y + slot.h / 2;
    let maxD = 1; parts.forEach(q => { q.d = Math.hypot(q.x - cx, q.y - cy); maxD = Math.max(maxD, q.d, Math.hypot(cx, cy), Math.hypot(W - cx, cy)); });
    parts.forEach(q => { q.dn = q.d / maxD; });
    return { parts, slot, ly, nodes, nw: nodes[0].w, xAt, maxD };
  }

  // ── camera ────────────────────────────────────────────────────────────────
  function penS(q) {
    const { stops, n } = G;
    const u = phase(q, T.draw[0], T.draw[1]) * n, seg = Math.min(n - 1, Math.floor(u)), loc = ease(Math.min(1, u - seg));
    return lerp(stops[seg].d, stops[seg + 1].d, loc);
  }
  function penPos(q) {
    if (q < T.draw[0]) return { ...at(G.route, 0) };
    if (q <= T.draw[1]) return at(G.route, penS(q));
    const k = 1 - Math.pow(1 - phase(q, T.cross[0], T.cross[1]), 2.4);
    const a = G.W0, b = G.brk;
    return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  function camera(q) {
    const { fit, traceCam } = G;
    if (reduced) return q >= (T.drop[0] + T.drop[1]) / 2 ? fit : traceCam;
    const follow = r => {
      let c;
      if (r <= T.draw[1]) { const s = penS(r), a = at(G.route, s - 60), b = at(G.route, s + 110); c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      else { const pp = penPos(r), e = at(G.route, G.route.total); c = { x: lerp(e.x, pp.x, 0.7), y: pp.y }; }
      const s0 = r <= T.draw[1] ? penS(r) : G.route.total, early = 1 - ease(phase(s0, 0, M ? 520 : 760));
      const kz = lerp(lerp(L.followK, M ? 1.4 : 1.75, early), L.breakK, ease(phase(r, T.cross[0], T.cross[1] + 0.04)));
      return { x: c.x + (L.followDX || 0) * (1 - early) + (M ? 30 : 190) * early, y: c.y + (M ? -20 : -50) - (M ? 140 : 125) * early, s: fit.s * kz };
    };
    if (q < T.drop[0]) return traceCam;
    if (q < T.drop[1]) return lerpCam(traceCam, follow(T.drop[1]), ease(phase(q, T.drop[0], T.drop[1])));
    if (q < T.pull[0]) return follow(Math.min(q, T.cross[1]));
    return lerpCam(follow(T.cross[1]), fit, ease(phase(q, T.pull[0], 0.98)));
  }

  // ── drawing helpers ───────────────────────────────────────────────────────
  function strokePath(path, d0, d1, color, w, dash, round) {
    if (d1 <= d0) return;
    ctx.beginPath(); let started = false;
    for (let i = 0; i < path.pts.length; i++) {
      const d = path.cum[i]; if (d < d0) continue;
      if (!started) { const a = at(path, d0); ctx.moveTo(sx(a.x), sy(a.y)); started = true; }
      if (d > d1) break;
      ctx.lineTo(sx(path.pts[i].x), sy(path.pts[i].y));
    }
    const e = at(path, d1); ctx.lineTo(sx(e.x), sy(e.y));
    ctx.strokeStyle = color; ctx.lineWidth = w * cam.s; ctx.lineCap = dash && !round ? 'butt' : 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash(dash ? dash.map(v => v * cam.s) : []); ctx.stroke(); ctx.setLineDash([]);
  }
  // text in world units; small print (refs, tags) hides itself when it would render below 11px
  function text(str, x, y, size, weight, color, family = SANS, align = 'left', alpha = 1, minPx = 0) {
    let px = size * cam.s;
    if (M && family !== MONO || M && minPx) px = Math.max(px, 13); // phone: map labels never below 13px
    if (M && family === MONO) px = Math.max(px, 11.5); // and file:line refs never below 11.5px
    if (alpha <= 0.01 || px < minPx) return;
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.font = `${weight} ${px}px ${family}`; ctx.fillText(str, sx(x), sy(y)); ctx.globalAlpha = 1;
  }
  const lgap = w => (M ? Math.max(w, 16 / cam.s) : w); // line spacing in world units, never tighter than the 13px floor allows
  const rrect = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const TAG = 'rgba(244,246,255,.62)';
  const tagText = (str, x, y, align, a) => text(str, x, y, L.tag, 500, TAG, SANS, align, a, 10.5);

  // ── frame ─────────────────────────────────────────────────────────────────
  function draw(t) {
    if (!G) build();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const q = p;
    cam = camera(q);
    const blueK = ease(phase(q, 0.14, 0.38));
    const deep = mix(HEX.night, HEX.blue, 0.38);
    const bg = q < T.collapse[1] + 0.01 ? mix(HEX.alarmDeep, deep, ease(phase(q, T.collapse[0] + 0.02, T.collapse[1] + 0.01))) : mix(deep, HEX.blue, blueK);
    const C = { lineC: HEX.white, qC: HEX.soft, dC: HEX.mint, labC: HEX.white, refC: rgba(HEX.white, 0.6), stFill: mix(HEX.night, HEX.blue, blueK) };
    ctx.fillStyle = reduced && q < T.drop[0] && q > 0.05 ? mix(HEX.night, HEX.blue, 0.6) : bg; ctx.fillRect(0, 0, W, H);
    if (reduced) {
      // no collapse and no camera: the trace is read, then the complete map cross-fades in
      // one scene at a time: the incident leaves before the trace arrives, the trace before the map
      const mid = (T.drop[0] + T.drop[1]) / 2;
      if (q < 0.05) drawIncident(t, 0, 1 - phase(q, 0.02, 0.045));
      else if (q < mid) drawTrace(q, C, phase(q, 0.05, 0.08) * (1 - phase(q, T.drop[0], mid)));
      const a = phase(q, mid, T.drop[1]);
      if (a > 0) { ctx.fillStyle = rgba(HEX.blue, a); ctx.fillRect(0, 0, W, H); cam = G.fit; ctx.globalAlpha = a; drawWorld(t, 1, a, C); ctx.globalAlpha = 1; }
      actorRect = cursorRect(t, q < T.drop[0] ? q : 1);
      return;
    }
    const worldA = phase(q, 0.13, 0.18);
    if (worldA > 0) drawWorld(t, q, worldA, C);
    if (q < 0.15) drawIncident(t, phase(q, T.collapse[0], T.collapse[1]), 1);
    // keep the bar clear: the map fades out under the navigation instead of colliding with it
    if (worldA > 0) { const sh = M ? 92 : 84, g = ctx.createLinearGradient(0, 0, 0, sh); g.addColorStop(0, rgba(bg, worldA)); g.addColorStop(0.55, rgba(bg, 0.85 * worldA)); g.addColorStop(1, rgba(bg, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, sh); }
    actorRect = cursorRect(t, q);
    // trail behind the pen (fresh ink, not the cursor)
  }

  function drawGrid(a) {
    for (const [step, par, al] of [[40, 0.72, 0.05], [200, 1, 0.1]]) {
      const s = cam.s * (par === 1 ? 1 : 0.9), ox = W / 2 - cam.x * cam.s * par, oy = H / 2 - cam.y * cam.s * par;
      const st = step * s; if (st < 6) continue;
      ctx.strokeStyle = rgba(HEX.white, al * a); ctx.lineWidth = 1; ctx.beginPath();
      for (let x = ((ox % st) + st) % st; x < W; x += st) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); }
      for (let y = ((oy % st) + st) % st; y < H; y += st) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
      ctx.stroke();
    }
  }

  function drawWorld(t, q, a, C) {
    const { route, stops, queue, data, W0, brk } = G;
    drawGrid(a);
    // river: the trust boundary between your code and the provider's
    const rA = phase(q, 0.6, 0.7);
    if (rA > 0) {
      const r = L.river; ctx.beginPath(); ctx.moveTo(sx(r[0][0]), sy(r[0][1]));
      ctx.bezierCurveTo(sx(r[1][0]), sy(r[1][1]), sx(r[2][0]), sy(r[2][1]), sx(r[3][0]), sy(r[3][1]));
      ctx.strokeStyle = rgba(HEX.white, 0.09 * rA); ctx.lineWidth = L.riverW * cam.s; ctx.lineCap = 'butt'; ctx.stroke();
    }
    // the boundary of your system: inferred, so dashed and tagged
    const zA = phase(q, 0.78, 0.92);
    if (zA > 0) {
      const [x0, y0, x1, y1] = L.zone, per = 2 * (x1 - x0 + y1 - y0);
      ctx.setLineDash([10 * cam.s, 8 * cam.s]);
      ctx.strokeStyle = rgba(HEX.white, 0.5); ctx.lineWidth = 2;
      ctx.beginPath(); let left = per * zA;
      const edges = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
      ctx.moveTo(sx(x0), sy(y0));
      for (const [ax, ay, bx, by] of edges) { const el = Math.hypot(bx - ax, by - ay), k = Math.min(1, left / el); ctx.lineTo(sx(lerp(ax, bx, k)), sy(lerp(ay, by, k))); left -= el; if (left <= 0) break; }
      ctx.stroke(); ctx.setLineDash([]);
      text(L.zoneLabel, x0 + 14, y0 - 14, L.ref + 3, 600, C.labC, SANS, 'left', zA * 0.9);
      ctx.font = `600 ${Math.max((L.ref + 3) * cam.s, M ? 13 : 0)}px ${SANS}`;
      tagText(L.zoneTag, x0 + 14 + (ctx.measureText(L.zoneLabel + ' ').width) / cam.s, y0 - 14, 'left', zA);
    }
    // what the trace never mentioned, but the system has: queue topology and the data line (dashed)
    const O = stops.find(s => s.st === 5), Wk = stops.find(s => s.st === 1);
    const qk = phase(q, O.arrive, Wk.arrive), dk = phase(q, O.arrive + 0.02, T.cross[0] + 0.02);
    strokePath(queue, 0, queue.total * qk, C.qC, L.lw2, [14, 10]);
    strokePath(data, 0, data.total * dk, C.dC, L.lw2, [14, 10]);
    const qt = L.queueTag, qtA = phase(qk, 0.6, 1);
    if (qtA > 0) { text(qt.name, qt.x, qt.y, L.ref + 2, 600, C.qC, SANS, qt.align, qtA, 10.5); tagText(qt.tag, qt.x, qt.y + lgap(L.tag * 1.25), qt.align, qtA); }

    // the request line: drawn by the pen from the frames themselves (solid)
    const s = q < T.draw[0] ? 0 : q <= T.draw[1] ? penS(q) : route.total;
    // dotted up to the first frame of the worker's own stack (spans from other services), solid from there on
    const dS = G.stops.find(x => x.st === SPANS - 1).d;
    strokePath(route, 0, Math.min(s, dS), C.lineC, L.lw * 0.8, [0.01, L.lw * 1.75], true);
    strokePath(route, dS, s, C.lineC, L.lw);
    if (q > T.cross[0]) {
      const k = 1 - Math.pow(1 - phase(q, T.cross[0], T.cross[1]), 2.4);
      const pp = { x: lerp(W0.x, brk.x, k), y: lerp(W0.y, brk.y, k) };
      const near = { x: lerp(W0.x, brk.x, 0.62), y: lerp(W0.y, brk.y, 0.62) };
      const kk = Math.min(k, 0.62);
      ctx.beginPath(); ctx.moveTo(sx(W0.x), sy(W0.y)); ctx.lineTo(sx(lerp(W0.x, brk.x, kk)), sy(lerp(W0.y, brk.y, kk)));
      ctx.strokeStyle = C.lineC; ctx.lineWidth = L.lw * cam.s; ctx.lineCap = 'round'; ctx.stroke();
      if (k > 0.62) { ctx.beginPath(); ctx.moveTo(sx(near.x), sy(near.y)); ctx.lineTo(sx(pp.x), sy(pp.y)); ctx.strokeStyle = HEX.bug; ctx.stroke(); }
      const gA = phase(q, T.cross[1] - 0.02, T.cross[1] + 0.03);
      if (gA > 0) {
        const P = L.provider, gap = 26, dir = norm(P.x - brk.x, P.y - brk.y);
        ctx.globalAlpha = gA; ctx.beginPath(); ctx.moveTo(sx(brk.x + dir.x * gap), sy(brk.y + dir.y * gap)); ctx.lineTo(sx(P.x), sy(P.y));
        ctx.setLineDash([4 * cam.s, 12 * cam.s]); ctx.strokeStyle = rgba(HEX.bug, 0.9); ctx.lineWidth = L.lw * 0.6 * cam.s; ctx.stroke(); ctx.setLineDash([]);
        const bx = sx(brk.x), by = sy(brk.y), m = 9 * cam.s; ctx.strokeStyle = HEX.bug; ctx.lineWidth = 3.2 * cam.s; ctx.beginPath();
        ctx.moveTo(bx - m, by - m); ctx.lineTo(bx + m, by + m); ctx.moveTo(bx + m, by - m); ctx.lineTo(bx - m, by + m); ctx.stroke(); ctx.globalAlpha = 1;
        const to = L.timeout;
        text(to.name, brk.x + to.dx, brk.y + to.dy, L.ref + 2, 600, HEX.bugLite, SANS, to.align, gA, 10.5);
        tagText(to.tag, brk.x + to.dx, brk.y + to.dy + lgap(L.tag * 1.25), to.align, gA);
      }
    }
    if (!reduced && q > T.draw[0] && q < 0.94) { // amber trail: fresh ink behind the pen, cooling to white
      const fade = 1 - phase(q, 0.8, 0.9), len = 220 * fade;
      for (let i = 0; i < 10; i++) { const d0 = s - len * (1 - i / 10), d1 = s - len * (1 - (i + 1) / 10); strokePath(route, Math.max(0, d0), Math.max(0, d1), rgba(HEX.amber, (i + 1) / 10 * fade), L.lw * 1.02); }
    }

    // stations: every one is a frame of the trace, with its file and line
    for (const st of stops) {
      const k = phase(q, st.arrive - 0.004, st.arrive + 0.018); if (k <= 0) continue;
      const sc = backOut(k), pos = at(route, st.d), nx = -Math.sin(pos.ang), ny = Math.cos(pos.ang);
      if (st.minor) {
        const sg = M ? -1 : 1, base = M ? L.lw / 2 + 2 : L.off + L.lw2 / 2 + 3, m = 13 * sc;
        ctx.strokeStyle = C.lineC; ctx.lineWidth = 4 * cam.s; ctx.beginPath();
        ctx.moveTo(sx(st.x + sg * nx * base), sy(st.y + sg * ny * base)); ctx.lineTo(sx(st.x + sg * nx * (base + m)), sy(st.y + sg * ny * (base + m))); ctx.stroke();
        const la = phase(k, 0.4, 1);
        if (M) { text(st.minor, st.x + 34, st.y + 2, L.ref + 3, 600, C.labC, SANS, 'left', la, 10.5); text(st.mref, st.x + 34, st.y + 2 + lgap(L.ref * 1.3), L.ref, 400, C.refC, MONO, 'left', la, 10.5); }
        else { text(st.minor, st.x, st.y + base + m + 20, L.ref + 2, 600, C.labC, SANS, 'center', la); text(st.mref, st.x, st.y + base + m + 38, L.ref, 400, C.refC, MONO, 'center', la); }
        continue;
      }
      const r = 10.5 * sc;
      if (st.ix) {
        const len = L.off * st.ix;
        ctx.save(); ctx.translate(sx(st.x), sy(st.y)); ctx.rotate(Math.atan2(ny, nx));
        rrect(-r * cam.s, -r * cam.s, (len + 2 * r) * cam.s, 2 * r * cam.s, r * cam.s);
        ctx.fillStyle = C.stFill; ctx.fill(); ctx.strokeStyle = C.lineC; ctx.lineWidth = 4.5 * cam.s; ctx.stroke(); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(sx(st.x), sy(st.y), r * cam.s, 0, Math.PI * 2); ctx.fillStyle = C.stFill; ctx.fill(); ctx.strokeStyle = C.lineC; ctx.lineWidth = 4.5 * cam.s; ctx.stroke();
      }
      stationLabel(st, st.side, C, phase(k, 0.5, 1), st.ix ? L.off * st.ix : 0);
    }
    // Orders DB: inferred (hollow, dashed ring)
    const dbA = phase(dk, 0.35, 0.5);
    if (dbA > 0) {
      const d = G.dbPt; ctx.beginPath(); ctx.arc(sx(d.x), sy(d.y), 10.5 * cam.s * backOut(dbA), 0, Math.PI * 2); ctx.fillStyle = C.stFill; ctx.fill();
      ctx.setLineDash([5 * cam.s, 4 * cam.s]); ctx.strokeStyle = C.dC; ctx.lineWidth = 4 * cam.s; ctx.stroke(); ctx.setLineDash([]);
      inferredLabel({ ...L.db, x: d.x, y: d.y }, L.db.side, C, dbA, C.dC);
    }
    // the provider: across the water, inferred from logs, and closed
    const pA = phase(q, 0.64, 0.72);
    if (pA > 0) {
      const P = L.provider, r = 13 * cam.s;
      ctx.globalAlpha = pA; ctx.beginPath(); ctx.arc(sx(P.x), sy(P.y), r, 0, Math.PI * 2); ctx.fillStyle = C.stFill; ctx.fill();
      ctx.setLineDash([5 * cam.s, 4 * cam.s]); ctx.strokeStyle = HEX.bug; ctx.lineWidth = 4.5 * cam.s; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(sx(P.x) - r * 0.62, sy(P.y)); ctx.lineTo(sx(P.x) + r * 0.62, sy(P.y)); ctx.stroke(); ctx.globalAlpha = 1;
      inferredLabel(P, P.side, C, pA, C.labC);
    }
    // the bug, named where it happens
    const bA = phase(q, T.cross[1] - 0.01, T.cross[1] + 0.03);
    if (bA > 0) {
      const bn = L.bugNote, x = brk.x + bn.dx, y = brk.y + bn.dy;
      text('timeout → res is undefined', x, y, L.label * (M ? 0.74 : 0.92), 700, HEX.bugLite, SANS, bn.align, bA);
      text('charge.js line 42', x, y + lgap(L.label * 1.05), L.ref + 1, 400, HEX.bugLite, MONO, bn.align, bA, 10.5);
    }
    drawTrace(q, C, 1);
    // the poster: title and legend
    const tA = phase(q, 0.9, 0.98);
    if (tA > 0) {
      const tt = L.title; tt.lines.forEach((ln, i) => text(ln, tt.x, tt.y + i * tt.lh + (1 - ease(tA)) * 24, tt.size, 800, C.labC, SANS, 'left', tA));
      drawLegend(phase(q, 0.93, 1), C);
    }
  }

  function stationLabel(st, side, C, a, span) {
    if (a <= 0) return;
    const ls = L.label, rs = L.ref;
    if (side === 'up') { text(st.name, st.x, st.y - 50, ls, 700, C.labC, SANS, 'center', a); text(st.ref, st.x, st.y - 28, rs, 400, C.refC, MONO, 'center', a, 10.5); }
    else if (side === 'down') { text(st.name, st.x, st.y + 50 + span, ls, 700, C.labC, SANS, 'center', a); text(st.ref, st.x, st.y + 72 + span, rs, 400, C.refC, MONO, 'center', a, 10.5); }
    else { text(st.name, st.x + 30, st.y + 2, ls, 700, C.labC, SANS, 'left', a); text(st.ref, st.x + 30, st.y + 2 + lgap(rs * 1.45), rs, 400, C.refC, MONO, 'left', a, 10.5); }
  }
  function inferredLabel(st, side, C, a, col) {
    const ls = L.label * 0.92;
    if (side === 'up') { text(st.name, st.x, st.y - 50, ls, 700, col, SANS, 'center', a); tagText(st.tag, st.x, st.y - 28, 'center', a); }
    else if (side === 'down') { text(st.name, st.x, st.y + 50, ls, 700, col, SANS, 'center', a); tagText(st.tag, st.x, st.y + 72, 'center', a); }
    else if (side === 'below') { text(st.name, st.x - 30, st.y + 48, ls, 700, col, SANS, 'left', a); tagText(st.tag, st.x - 30, st.y + 48 + lgap(L.tag * 1.3), 'left', a); }
    else { text(st.name, st.x + 30, st.y + 2, ls, 700, col, SANS, 'left', a); tagText(st.tag, st.x + 30, st.y + 2 + lgap(L.tag * 1.3), 'left', a); }
  }

  function labelAnchor(i) {
    if (i === 0) { const bn = L.bugNote; return { x: G.brk.x + bn.dx, y: G.brk.y + bn.dy, align: bn.align }; }
    const st = G.stops.find(s => s.st === i);
    if (st.minor) return M ? { x: st.x + 34, y: st.y + 2, align: 'left' } : { x: st.x, y: st.y + L.off + L.lw2 / 2 + 36, align: 'center' };
    return st.side === 'right' ? { x: st.x + 30, y: st.y + 2, align: 'left' } : { x: st.x, y: st.side === 'up' ? st.y - 50 : st.y + 50, align: 'center' };
  }
  const totalChars = () => G.tl.reduce((n, l) => n + l.text.length + l.sub.length, 0);

  function drawTrace(q, C, alpha) {
    if (q < T.print[0] || q > T.cross[1] + 0.06) return;
    const { tl } = G, tr = L.trace, total = totalChars();
    let budget = reduced ? total : Math.floor(phase(q, T.print[0], T.print[1]) * total);
    const arrive = i => (i === 0 ? T.cross[1] : G.stops.find(s => s.st === i).arrive);
    let next = -1; for (let i = TRACE.length - 1; i >= 0; i--) if (q < arrive(i)) { next = i; break; }
    for (const l of tl) {
      const show = Math.min(l.text.length + l.sub.length, Math.max(0, budget)); budget -= l.text.length + l.sub.length;
      if (show <= 0) continue;
      const ar = arrive(l.i), f = reduced ? 0 : ease(phase(q, ar - 0.03, ar));
      const reading = q >= T.drop[0] && l.i === next;
      const a = alpha * (q < T.drop[0] ? 1 : reading ? 1 : 0.26) * (1 - phase(f, 0.55, 0.95));
      if (a <= 0.01) continue;
      const dst = labelAnchor(l.i);
      const x = lerp(tr.x, dst.x, f), y = lerp(l.y, dst.y, f), size = tr.size * lerp(1, 0.7, f);
      const t1 = l.text.slice(0, show), t2 = show > l.text.length ? l.sub.slice(0, show - l.text.length) : '';
      const col = l.i === 0 ? HEX.bugLite : reading ? HEX.amber : l.i >= SPANS ? HEX.soft : HEX.white;
      const align = f > 0.5 ? dst.align : 'left';
      text(t1, x, y, size, l.i === 0 ? 600 : 400, col, MONO, align, a);
      if (t2) text(t2, x + (M ? 18 : 0), y + tr.lh, size * 0.92, 400, rgba(HEX.white, 0.7), MONO, align, a);
    }
  }

  function drawLegend(a, C) {
    if (a <= 0) return;
    const lg = L.legend, s = lg.size;
    const items = M
      ? [['solid', 'Stack trace'], ['dotted', 'Distributed trace'], ['dashed', 'Inferred from logs, docs'], ['closed', 'Broken here']]
      : [['solid', 'In the stack trace'], ['dotted', 'In the distributed trace'], ['dashed', 'Inferred from logs, docs and system knowledge'], ['closed', 'Broken here']];
    items.forEach((it, i) => {
      const x = lg.x + (lg.stack ? 0 : lg.cols[i]), yy = lg.y + (lg.stack ? i * lgap(lg.row) : 0);
      ctx.globalAlpha = a;
      if (it[0] === 'none') { /* continuation line */ } else if (it[0] !== 'closed') {
        ctx.beginPath(); ctx.moveTo(sx(x), sy(yy)); ctx.lineTo(sx(x + 46), sy(yy)); ctx.strokeStyle = HEX.white; ctx.lineWidth = (it[0] === 'solid' ? L.lw : it[0] === 'dotted' ? L.lw * 0.8 : L.lw2) * cam.s;
        ctx.lineCap = it[0] === 'dashed' ? 'butt' : 'round'; ctx.setLineDash(it[0] === 'dashed' ? [14 * cam.s, 10 * cam.s] : it[0] === 'dotted' ? [0.01, L.lw * 1.75 * cam.s] : []); ctx.stroke(); ctx.setLineDash([]);
      } else { ctx.beginPath(); ctx.arc(sx(x + 22), sy(yy), 11 * cam.s, 0, Math.PI * 2); ctx.strokeStyle = HEX.bug; ctx.lineWidth = 4 * cam.s; ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx(x + 15), sy(yy)); ctx.lineTo(sx(x + 29), sy(yy)); ctx.stroke(); }
      ctx.globalAlpha = 1;
      text(it[1], x + 62, yy + s * 0.34, s, 600, C.labC, SANS, 'left', a);
    });
  }

  function drawIncident(t, k, fade) {
    if (fade <= 0.01) return;
    const { parts, slot, nodes, nw, ly, xAt } = inc;
    const cx = slot.x + slot.w / 2, cy = slot.y + slot.h / 2;
    const fl = Math.pow(0.5 + 0.5 * Math.sin(t * 6.2), 10) * 0.22 * (1 - k) * fade;
    // the alarm's heartbeat (held in ?still renders)
    if (fl > 0.005 && !reduced && !document.documentElement.classList.contains('still')) { ctx.fillStyle = rgba(HEX.alarm, fl); ctx.fillRect(0, 0, W, H); }
    const suck = (q, ox, oy) => {
      if (reduced) return { x: ox, y: oy, sc: 1, al: fade, a: 0 };
      const ki = phase(k, q.dn * 0.42, q.dn * 0.42 + 0.58), e = ki * ki * ki;
      const dx = ox - cx, dy = oy - cy, ang = ki * ki * 2.2, c = Math.cos(ang), s = Math.sin(ang), r = 1 - e;
      return { x: cx + (dx * c - dy * s) * r, y: cy + (dx * s + dy * c) * r, sc: Math.max(0.02, 1 - ki * ki * 0.95), al: (1 - phase(ki, 0.82, 1)) * fade, a: ang };
    };
    for (const q of parts) {
      const o = suck(q, q.x, q.y); if (o.al <= 0.01) continue;
      ctx.globalAlpha = o.al; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.scale(o.sc, o.sc);
      if (q.k === 'r') { ctx.strokeStyle = q.c; ctx.lineWidth = 2; ctx.setLineDash(q.dash ? [6, 6] : []); if (q.fill) { ctx.fillStyle = q.fill; ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); } ctx.strokeRect(-q.w / 2, -q.h / 2, q.w, q.h); ctx.setLineDash([]); }
      if (q.k === 'l') { ctx.strokeStyle = q.c; ctx.lineWidth = 2; ctx.setLineDash(q.dash ? [5, 5] : []); ctx.beginPath(); ctx.moveTo(-q.w / 2, 0); ctx.lineTo(q.w / 2, 0); ctx.stroke(); ctx.setLineDash([]); }
      if (q.k === 't') { ctx.fillStyle = q.c; ctx.font = `600 ${q.size}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.str, 0, 0); }
      if (q.k === 'x') { ctx.strokeStyle = q.c; ctx.lineWidth = 3; const m = q.size / 2; ctx.beginPath(); ctx.moveTo(-m, -m); ctx.lineTo(m, m); ctx.moveTo(m, -m); ctx.lineTo(-m, m); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    const x0 = nodes[0].x + nw / 2, x1 = xAt.x - 10;
    for (let i = 0; i < 18; i++) {
      const u = ((t * 0.32 + i / 18) % 1), ox = lerp(x0, x1, u < 0.85 ? u / 0.85 : 1 - (u - 0.85) / 0.15 * 0.25), oy = ly + (i % 3 - 1) * (M ? 4 : 6);
      const o = suck({ dn: Math.hypot(ox - cx, oy - cy) / inc.maxD }, ox, oy); if (o.al <= 0.01) continue;
      ctx.globalAlpha = o.al; ctx.fillStyle = u > 0.8 ? HEX.alarm : HEX.alarmInk;
      ctx.beginPath(); ctx.arc(o.x, o.y, (M ? 3 : 4.5) * o.sc, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    // shockwave once everything is in
    const ring = phase(p, T.collapse[1] - 0.02, T.glide[0] + 0.01);
    if (ring > 0 && ring < 1 && !reduced) { ctx.strokeStyle = rgba(HEX.amber, (1 - ring) * 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 10 + ring * Math.max(W, H) * 0.5, 0, Math.PI * 2); ctx.stroke(); }
  }

  // ── the amber cursor (the site's one actor), in stage coordinates ──────────
  function cursorRect(t, q) {
    const sl = inc.slot, tr = L.trace, monoW = tr.size * 0.62, monoH = tr.size * 1.15;
    const typePos = () => {
      let budget = reduced ? totalChars() : Math.floor(phase(q, T.print[0], T.print[1]) * totalChars()), last = G.tl[0], col = 0, sub = false;
      for (const l of G.tl) { if (budget <= 0) break; last = l; const n = l.text.length + l.sub.length; if (budget >= n) { col = l.sub ? l.sub.length : l.text.length; sub = !!l.sub; budget -= n; } else { if (budget > l.text.length) { col = budget - l.text.length; sub = true; } else { col = budget; sub = false; } budget = 0; } }
      ctx.font = `400 ${tr.size}px ${MONO}`;
      const str = sub ? last.sub.slice(0, col) : last.text.slice(0, col);
      return { x: tr.x + (sub && M ? 18 : 0) + ctx.measureText(str).width + 3, y: (sub ? last.y + tr.lh : last.y) - tr.size * 0.88 };
    };
    if (q < T.glide[0]) {
      const k = phase(q, T.collapse[0], T.collapse[1]), grow = reduced ? 1 : 1 + 0.6 * Math.sin(Math.PI * k);
      const w = sl.w * grow, h = sl.h * grow;
      return { x: sl.x + sl.w / 2 - w / 2, y: sl.y + sl.h / 2 - h / 2, w, h };
    }
    if (q < T.print[0]) {
      const k = 0.5 - 0.5 * Math.cos(Math.PI * phase(q, T.glide[0], T.glide[1])); // sine: the gentlest top speed
      return { x: lerp(sl.x, sx(tr.x), k), y: lerp(sl.y, sy(G.tl[0].y - tr.size * 0.88), k), w: lerp(sl.w, monoW * cam.s, k), h: lerp(sl.h, monoH * cam.s, k) };
    }
    if (q < T.drop[0]) { const c = typePos(); return { x: sx(c.x), y: sy(c.y), w: monoW * cam.s, h: monoH * cam.s }; }
    // block -> square pen head that draws the line -> a cursor parked at the break
    const q0 = typePos(), pen = penPos(q);
    const dk = ease(phase(q, T.drop[0], T.drop[1])), parked = phase(q, T.cross[1], T.cross[1] + 0.03);
    const head = L.lw * 1.9;
    const cxw = lerp(q0.x + monoW / 2, pen.x, dk), cyw = lerp(q0.y + monoH / 2, pen.y, dk);
    let bw = lerp(monoW, head, dk), bh = lerp(monoH, head, dk);
    bw = lerp(bw, L.lw * 0.95, parked); bh = lerp(bh, L.lw * 1.7, parked);
    const cxp = lerp(cxw, G.brk.x - Math.cos(pen.ang) * 16, parked), cyp = lerp(cyw, G.brk.y - Math.sin(pen.ang) * 16 - L.lw * 2.1, parked);
    const w = Math.max(bw * cam.s, 6), h = Math.max(bh * cam.s, 10);
    return { x: sx(cxp) - w / 2, y: sy(cyp) - h / 2, w, h };
  }

  const loop = now => { draw(now / 1000); raf = visible && !reduced ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(sec);
  addEventListener('resize', () => { G = null; });

  // pinned or not: the incident shows itself until this stage is stuck to the top, then this stage takes over
  // in place (the section overlaps the incident by one screen), so the swap cannot be seen
  const watch = () => { const s = sec.getBoundingClientRect().top <= 0.5; if (s !== sec.classList.contains('is-stuck')) { sec.classList.toggle('is-stuck', s); if (s) inc = buildIncident(); } requestAnimationFrame(watch); };
  requestAnimationFrame(watch);
  return {
    progress(v) { p = v; if (reduced || !raf || !visible) draw(performance.now() / 1000); },
    actor() {
      if (!G) draw(performance.now() / 1000);
      if (!actorRect) return null;
      const r = stage.getBoundingClientRect();
      return { x: r.left + actorRect.x, y: r.top + actorRect.y, w: actorRect.w, h: actorRect.h };
    },
  };
}
