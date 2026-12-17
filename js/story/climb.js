// Chapter 6: the climb is a change of scale. It opens on the line the trace pointed at (charge.js line 42), then
// pulls back: the line, its file, its service, the whole system, the system in three regions with machine cursors
// typing inside the services. You stay findable the whole way. In the last stretch the camera dives back into one
// line of one service while the ground turns from blue to paper, and hands over to the review.
import { phase } from '../lib/geometry.js';

const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace', SANS = '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif';
const BLUE = [15, 47, 158], PAPER = [239, 237, 231], WHITE = [244, 246, 255], INK = [11, 29, 92];
const mixc = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k))})`;
const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// The file the whole story is about. Line 42 is the crash; line 35 is where the review starts.
const SRC = [
  "import { payments } from '../lib/provider.js';", "import { db } from '../lib/db.js';", "import { queue } from '../lib/queue.js';",
  "import { logger } from '../lib/logger.js';", "import { safeCall } from './safe-call.js';", '',
  "const CURRENCIES = new Set(['usd', 'eur', 'gbp']);", '', '// provider params for one order', 'export function paramsFor(order) {',
  '  if (!CURRENCIES.has(order.currency)) {', '    throw new Error(`unsupported currency ${order.currency}`);', '  }', '  return {',
  '    amount: order.totalCents,', '    currency: order.currency,', '    customer: order.customerId,', '    metadata: { orderId: order.id },', '  };', '}', '',
  'export async function refundOrder(order, cents) {', '  const charge = await db.charges.find(order.chargeId);', '  if (!charge) return null;',
  '  return payments.refunds.create({ charge: charge.id, amount: cents });', '}', '', '// called by the worker for every orders.created message',
  'export async function onOrderCreated(msg) {', '  const order = await db.orders.find(msg.orderId);', "  if (order.status !== 'pending') return;",
  '  await chargeOrder(order);', '}', '', 'export async function chargeOrder(order) {', '  const t0 = Date.now();', '  const res = await safeCall(() =>',
  '    payments.charges.create(paramsFor(order), {', '      idempotencyKey: `order-${order.id}`,', '    })', '  );',
  "  await db.orders.update(order.id, { status: 'paid', chargeId: res.id });", "  logger.info({ orderId: order.id, ms: Date.now() - t0 }, 'charged');",
  "  await queue.publish('orders.paid', { orderId: order.id });", '  return res;', '}', '', 'export async function retryFailed(limit = 50) {',
  "  const rows = await db.orders.where({ status: 'failed' }).limit(limit);", '  for (const order of rows) await chargeOrder(order);', '  return rows.length;', '}', '',
  'export function isPaid(order) {', "  return order.status === 'paid' && Boolean(order.chargeId);", '}', '', '// TODO: move webhooks out of this file',
  "export { handleWebhook } from './webhooks.js';",
];
const BUG = 42, HAND = 35;
const CW = 0.6, LH = 1.5, GUT = 3.6, TOP = 3.5;          // world units: the code font is 1 unit
const FW = 50, FH = TOP + SRC.length * LH + 1;
const lineY = n => TOP + (n - 1) * LH;
const ERR = "TypeError: Cannot read properties of undefined (reading 'id')";
const BAD = SRC[BUG - 1].indexOf('res.id');

// files inside the Payments worker; charge.js is the first
const PW_FILES = [
  { name: 'charge.js', x: 0, y: 0, w: FW, h: FH, src: true },
  { name: 'webhooks.js', x: 58, y: 0, w: FW, h: 52 }, { name: 'refund.js', x: 58, y: 58.5, w: FW, h: FH - 58.5 },
  { name: 'queue.js', x: 116, y: 0, w: FW, h: 36 }, { name: 'retry.js', x: 116, y: 42.5, w: FW, h: 30 }, { name: 'index.js', x: 116, y: 79, w: FW, h: FH - 79 },
];
const SW = 182, SH = 110.5;
// services: top-left of each box, desktop and mobile layouts; the Payments worker is the origin
const SERVICES = {
  desktop: { gw: [-908, -8], api: [-608, -8], queue: [-308, -8], pw: [-8, -8], prov: [352, -8], orders: [-608, 222], db: [-308, 222] },
  mobile: { gw: [-258, -408], api: [-8, -408], orders: [-258, -208], queue: [-8, -208], db: [-258, -8], pw: [-8, -8], prov: [-8, 222] },
};
const NAMES = { gw: 'Gateway', api: 'Checkout API', queue: 'Queue', pw: 'Payments worker', prov: 'Provider', orders: 'Order service', db: 'Orders DB' };
const EDGES = [['gw', 'api'], ['api', 'queue'], ['queue', 'pw'], ['pw', 'prov'], ['api', 'orders'], ['orders', 'db'], ['pw', 'db']];
const REGIONS = ['us-east', 'eu-west', 'ap-south'];
const GEO = {
  desktop: { label: 15, boundary: { x: -940, y: -60, w: 1146, h: 412 }, sys: { x: -960, y: -84, w: 1512, h: 456 }, step: [1750, 0], region: 52 },
  mobile: { label: 21, boundary: { x: -285, y: -462, w: 484, h: 590 }, sys: { x: -296, y: -476, w: 506, h: 820 }, step: [0, 1050], region: 70 },
};

// other files: a few rectangles with lines of code as bars, the same every time
function fakeFiles(seed) {
  const R = rng(seed), out = [];
  const cols = 3, colW = (SW - 16 - 16) / cols;
  for (let c = 0; c < cols; c++) {
    let y = 0;
    while (y < SH - 30) {
      const h = Math.min(SH - 16 - y, 18 + R() * 40);
      const lines = []; for (let i = 0; i < Math.floor((h - 4) / LH); i++) lines.push(R() < 0.15 ? 0 : 0.2 + R() * 0.8);
      out.push({ x: c * (colW + 8), y, w: colW, h, lines }); y += h + 6;
    }
  }
  return out;
}
const FAKE = Object.fromEntries(Object.keys(NAMES).map((k, i) => [k, fakeFiles(11 + i * 7)]));
const PW_LINES = PW_FILES.map((f, i) => { const R = rng(90 + i); return Array.from({ length: Math.floor((f.h - TOP) / LH) }, () => (R() < 0.15 ? 0 : 0.25 + R() * 0.75)); });

export default function climb(sec, { reduced }) {
  const stage = sec.querySelector('.stage'), canvas = sec.querySelector('canvas'), ctx = canvas.getContext('2d');
  const ol = sec.querySelector('.climb__steps'), steps = [...sec.querySelectorAll('.climb__steps li')];
  let W = 0, H = 0, dpr = 1, M = false, G = GEO.desktop, S = SERVICES.desktop, top = 64, bottom = 600, frames = null;
  let p = 0, raf = 0, visible = false, you = null, CUM = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1];

  const box = k => ({ x: S[k][0], y: S[k][1], w: SW, h: SH });
  const offset = r => [(r - 1) * G.step[0], (r - 1) * G.step[1]];

  function frameOf(b, padK = 0.9) {
    const vw = W, vh = bottom - top;
    const s = Math.min(vw * padK / b.w, vh * padK / b.h);
    return { s, cx: b.x + b.w / 2, cy: b.y + b.h / 2, vx: W / 2, vy: (top + bottom) / 2 };
  }

  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    M = W < 700; G = M ? GEO.mobile : GEO.desktop; S = M ? SERVICES.mobile : SERVICES.desktop;
    const sr = stage.getBoundingClientRect(), or = ol.getBoundingClientRect();
    top = 64; bottom = Math.max(top + 200, or.top - sr.top - 12);
    const ly = lineY(BUG);
    // the line: whole on desktop; on a phone the end of it, where the error is, at a readable size
    // the character: the dot in res.id, where undefined was read
    const C0 = frameOf({ x: GUT + (BAD + 2.6) * CW, y: ly - 0.9, w: 4.4 * CW, h: 3.2 }, 0.9);
    const L0 = M ? frameOf({ x: GUT + 34 * CW, y: ly - 5, w: 24.5, h: 12 }, 1) : frameOf({ x: -1, y: ly - 5, w: 52, h: 12 }, 0.92);
    // the function: chargeOrder, lines 35 to 46
    const FN = frameOf({ x: -1, y: lineY(HAND) - 2.2, w: M ? 36 : 52, h: (46 - HAND + 1) * LH + 4 }, 0.94);
    const L1 = frameOf({ x: -3, y: -4, w: FW + 6, h: FH + 7 });
    const L2 = frameOf({ x: -14, y: -34, w: SW + 12, h: SH + 40 });
    const L3 = frameOf(G.sys, 0.94);
    const n = REGIONS.length, sys = G.sys;
    const all = { x: sys.x - G.step[0] - 30, y: sys.y - G.step[1] - G.region * 1.6, w: sys.w + 2 * G.step[0] + 60, h: sys.h + 2 * G.step[1] + G.region * 1.6 + 30 };
    const L4 = frameOf(all, 0.96);
    // the end: the line the review opens with, left-aligned and level with the middle of the screen
    const s = M ? 13 : 22, mx = M ? 16 - GUT * s : Math.max(16, Math.min(32, W * 0.024)) + 20;
    const F = { s, cx: (W / 2 - mx) / s, cy: lineY(HAND) + LH / 2, vx: W / 2, vy: H * 0.5 };
    frames = [C0, L0, FN, L1, L2, L3, L4, F]; void n;
    // time per step in proportion to how far it zooms (log of the scale ratio): one steady pull back
    const w = []; for (let i = 0; i < 6; i++) w.push(Math.sqrt(Math.abs(Math.log(frames[i].s / frames[i + 1].s))) + 1.4); // sqrt and a floor: every level gets its own beat
    const tot = w.reduce((a, b) => a + b, 0); let acc = 0; CUM = [0, ...w.map(x => (acc += x) / tot)];
  }

  // camera between two frames: scale moves evenly in log space, the centre in step with 1/scale
  function between(A, B, k) {
    const s = A.s * Math.pow(B.s / A.s, k);
    const w = Math.abs(A.s - B.s) < 1e-6 ? k : (1 / A.s - 1 / s) / (1 / A.s - 1 / B.s);
    return { s, cx: A.cx + (B.cx - A.cx) * w, cy: A.cy + (B.cy - A.cy) * w, vx: A.vx + (B.vx - A.vx) * w, vy: A.vy + (B.vy - A.vy) * w };
  }

  // scroll -> zoom position tn along the frames (0 character, 1 line, 2 function, 3 module, 4 service,
  // 5 system, 6 regions), one continuous move with soft ends; legacy level t (0 line .. 4 regions) for the drawing
  const LEVELS = ['character', 'line', 'function', 'module', 'service', 'system', 'regions'];
  const Z = [0.23, 0.8];
  function zoomAt(v) {
    const l = phase(v, Z[0], Z[1]), u = 0.65 * l + 0.35 * ease(l); // mostly steady, soft at both ends
    let i = 0; while (i < 5 && u > CUM[i + 1]) i++;
    return i + (u - CUM[i]) / Math.max(1e-6, CUM[i + 1] - CUM[i]);
  }
  const legacy = tn => (tn <= 1 ? 0 : tn <= 3 ? (tn - 1) / 2 : tn - 2);

  function camAt(tn, d) {
    if (d > 0) return between(frames[6], frames[7], ease(d));
    const i = Math.min(5, Math.floor(tn)), k = tn - i;
    return k <= 0 ? { ...frames[i] } : between(frames[i], frames[i + 1], k);
  }

  function scene(cam, tn, d, now, alpha) {
    const t = legacy(tn);
    const s = cam.s, X = x => (x - cam.cx) * s + cam.vx, Y = y => (y - cam.cy) * s + cam.vy;
    const fadeOut = 1 - phase(d, 0.45, 0.8), paperK = phase(d, 0.4, 0.85);
    const th = paperK > 0.5 ? 'paper' : 'blue'; if (sec.dataset.theme !== th) sec.dataset.theme = th; // nav ink follows the ground
    const fg = mixc(WHITE, INK, paperK);
    const on = (x, y, w, h) => X(x + w) > -20 && X(x) < W + 20 && Y(y + h) > -20 && Y(y) < H + 20;
    const text = (str, x, y, size, weight, color, font, a, align = 'left') => {
      const px = size * s; if (px < 3 || px > 2400 || a <= 0.01) return;
      ctx.globalAlpha = a * alpha; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      ctx.font = `${weight} ${px}px ${font}`; ctx.fillText(str, X(x), Y(y));
    };
    const sizeA = (size, lo, hi) => phase(size * s, lo, hi);
    const rect = (x, y, w, h, fill, stroke, lw, a, dash) => {
      if (!on(x, y, w, h) || a <= 0.01) return;
      ctx.globalAlpha = a * alpha;
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(X(x), Y(y), w * s, h * s); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.strokeRect(X(x), Y(y), w * s, h * s); ctx.setLineDash([]); }
    };
    const kSys = phase(t, 1.9, 2.7), kReg = phase(t, 3.15, 3.8);

    for (let r = 0; r < REGIONS.length; r++) {
      const [ox, oy] = offset(r), main = r === 1;
      const rA = (main ? 1 : kReg) * (main ? 1 : fadeOut);
      if (rA <= 0.01) continue;
      const sys = G.sys;
      if (!on(sys.x + ox - 200, sys.y + oy - 200, sys.w + 400, sys.h + 400)) continue;
      // region frame and name
      if (kReg > 0) {
        rect(sys.x + ox - 20, sys.y + oy - 20, sys.w + 40, sys.h + 40, null, 'rgba(232,238,255,.3)', 1.5, kReg * fadeOut);
        text(REGIONS[r], sys.x + ox - 20, sys.y + oy - 20 - G.region * 0.4, G.region, 600, '#9fb3f5', SANS, kReg * fadeOut * sizeA(G.region, 9, 13) * (1 - phase(G.region * s, 56, 90)));
      }
      // your system: the boundary
      const bA = phase(t, 2.3, 2.9) * (main ? 1 : 0.7) * rA * fadeOut;
      const bd = G.boundary;
      rect(bd.x + ox, bd.y + oy, bd.w, bd.h, null, '#ffb21a', Math.max(1.5, Math.min(2.5, 2.5 * s)), bA, [2, 7]);
      text('your system', bd.x + ox + 8, bd.y + oy - G.label * 0.4, G.label * 0.9, 600, '#ffb21a', SANS, bA * sizeA(G.label * 0.9, 10, 13));
      // edges
      const eA = (main ? phase(t, 1.7, 2.5) : 1) * rA * fadeOut;
      if (eA > 0.01) {
        ctx.globalAlpha = eA * alpha; ctx.strokeStyle = 'rgba(244,246,255,.75)'; ctx.lineWidth = Math.max(1, Math.min(3, 2.4 * s));
        for (const [a, b] of EDGES) {
          const A = box(a), B = box(b);
          ctx.beginPath(); ctx.moveTo(X(A.x + ox + SW / 2), Y(A.y + oy + SH / 2)); ctx.lineTo(X(B.x + ox + SW / 2), Y(B.y + oy + SH / 2)); ctx.stroke();
        }
      }
      // services
      for (const k of Object.keys(S)) {
        const b = box(k), x0 = b.x + ox, y0 = b.y + oy, isPw = k === 'pw', ext = k === 'prov';
        const sA = (main && !isPw ? kSys : 1) * rA * (main && isPw ? 1 : fadeOut);
        if (sA <= 0.01 || !on(x0, y0, SW, SH + 40)) continue;
        // the service you are in gets an amber outline while it is the subject: its boundary
        const own = main && isPw ? phase(t, 1.4, 1.9) * (1 - phase(t, 2.4, 2.9)) : 0;
        rect(x0, y0, SW, SH, ext ? null : 'rgba(9,30,112,.92)', null, 0, sA * (main && isPw ? fadeOut : 1));
        rect(x0, y0, SW, SH, null, ext ? '#9fb3f5' : 'rgba(244,246,255,.9)', Math.max(1, Math.min(3, 3 * s)), sA * (1 - own) * (main && isPw ? fadeOut : 1), ext ? [6, 6] : null);
        if (own > 0) rect(x0 - 3, y0 - 3, SW + 6, SH + 6, null, '#ffb21a', 3, own * fadeOut, [3, 7]);
        text(NAMES[k], x0, y0 - 5, G.label, 600, ext ? '#9fb3f5' : '#f4f6ff', SANS, sA * (main && isPw ? fadeOut : 1) * sizeA(G.label, 10, 13) * (1 - phase(G.label * s, 72, 110)));
        if (ext) continue;
        // files and their lines
        const files = isPw ? PW_FILES.map((f, i) => ({ ...f, x: f.x, y: f.y, lines: PW_LINES[i] })) : FAKE[k].map(f => ({ ...f, x: f.x + 8, y: f.y + 8 }));
        for (const f of files) {
          const fx = isPw ? x0 + 8 + f.x : x0 + f.x, fy = isPw ? y0 + 8 + f.y : y0 + f.y;
          if (!on(fx, fy, f.w, f.h)) continue;
          const isSrc = f.src && main;
          const fA = sA * (isSrc ? 1 : fadeOut) * phase(f.w * s, 4, 10);
          if (!isSrc || d === 0) rect(fx, fy, f.w, f.h, null, `rgba(232,238,255,${isSrc ? 0.5 : 0.28})`, 1, fA * (isSrc ? fadeOut : 1));
          if (f.name) text(f.name, fx + 0.8, fy + 2.3, 1.8, 600, '#9fb3f5', SANS, fA * fadeOut * sizeA(1.8, 9, 12));
          const lh = LH * s;
          if (lh < 0.7) continue;
          if (f.src) {
            // the real file: the bug line marked; text when it can be read, bars when it cannot
            for (let n = 1; n <= SRC.length; n++) {
              const ly = fy + TOP + (n - 1) * LH; if (Y(ly) > H + 40 || Y(ly + LH) < -40) continue;
              const str = SRC[n - 1], isBug = n === BUG, isHand = n === HAND && main;
              const lA = sA * (isHand ? 1 : fadeOut);
              if (lA <= 0.01) continue;
              if (isBug) rect(fx, ly, f.w, LH, 'rgba(255,59,31,.22)', null, 0, lA * (main ? 1 : 0.6));
              if (s >= 4.5) {
                text(String(n), fx + GUT - 1, ly + 1.08, 0.8, 400, isHand ? mixc([159, 179, 245], [120, 128, 150], paperK) : '#9fb3f5', MONO, lA * 0.8, 'right');
                const col = isBug ? '#ffffff' : isHand ? fg : 'rgba(200,214,255,.82)';
                text(str, fx + GUT, ly + 1.08, 1, isBug ? 500 : 400, col, MONO, lA);
              } else if (str.trim()) {
                const ind = str.length - str.trimStart().length;
                rect(fx + GUT + ind * CW, ly + 0.45, (str.length - ind) * CW, 0.6, isBug ? '#ff8a73' : 'rgba(200,214,255,.55)', null, 0, lA);
              }
            }
            // the error, read at the line: a squiggle under res.id and the message beneath
            if (main) {
              const eA = (1 - phase(t, 0.6, 1.2)) * sA * (1 - phase(s, 30, 60)); // not at character scale
              const ly = fy + lineY(BUG), ux = fx + GUT + BAD * CW;
              if (eA > 0.01 && s > 3) {
                ctx.globalAlpha = eA * alpha; ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = Math.max(1.5, 0.09 * s); ctx.beginPath();
                const x1 = X(ux), x2 = X(ux + 6 * CW), yb = Y(ly + 1.35), amp = 0.12 * s, step = 0.3 * s;
                for (let x = x1, i = 0; x <= x2; x += step, i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, x, yb + (i % 2 ? amp : -amp));
                ctx.stroke();
                const msg = M ? ["TypeError: Cannot read properties", "of undefined (reading 'id')"] : [ERR];
                const mx = M ? fx + GUT + 35.4 * CW : fx + GUT + 2 * CW, mw = Math.max(...msg.map(m => m.length)) * 0.78 * CW + 1.2;
                rect(mx - 0.6, ly + 1.75, mw, msg.length * 1.15 + 0.7, '#2a0603', '#ff3b1f', 1, eA * 0.96);
                msg.forEach((m, i) => text(m, mx, ly + 2.75 + i * 1.15, 0.78, 500, '#ffb4a3', MONO, eA));
              }
            }
          } else {
            f.lines.forEach((len, i) => {
              if (!len) return;
              const ly = fy + TOP + i * LH; if (ly + LH > fy + f.h) return;
              rect(fx + 1.4, ly + 0.45, (f.w - 3) * len, 0.6, 'rgba(200,214,255,.4)', null, 0, fA);
            });
          }
        }
        // machine cursors typing inside the services
        const aiA = (main ? phase(t, 2.6, 3.2) : kReg) * fadeOut * rA;
        if (aiA > 0.01) {
          for (let j = 0; j < 3; j++) {
            const seed = (k.charCodeAt(0) * 31 + k.length * 7 + r * 13 + j * 5) % 97 / 97;
            const sp = 0.07 + seed * 0.08, tt = reduced ? seed * 3 : now / 1000 * sp + seed * 5;
            const row = Math.floor(tt) % 10, fr = tt % 1;
            const cx0 = x0 + 10, cy = y0 + 12 + row * ((SH - 24) / 10), wmax = SW - 20;
            const cxp = cx0 + fr * wmax * (0.4 + seed * 0.6);
            ctx.globalAlpha = aiA * alpha * 0.5; ctx.fillStyle = '#2ef2ff';
            const th = Math.min(3, Math.max(1.5, 1.6 * s));
            ctx.fillRect(X(cx0), Y(cy) - th / 2, (cxp - cx0) * s, th);
            ctx.globalAlpha = aiA * alpha;
            const cwp = Math.min(7, Math.max(3, 3.2 * s)), chp = Math.min(13, Math.max(6, 6.5 * s));
            ctx.fillRect(X(cxp), Y(cy) - chp / 2, cwp, chp);
          }
        }
      }
    }
    // the function you are in: chargeOrder, bracketed while it is the subject
    const fnA = phase(tn, 1.45, 1.95) * (1 - phase(tn, 2.35, 2.9)) * fadeOut;
    if (fnA > 0.01) {
      const fx0 = S.pw[0] + 8, fy0 = S.pw[1] + 8 + lineY(HAND) - 0.35, fh = (46 - HAND + 1) * LH + 0.2;
      rect(fx0 - 0.6, fy0, (M ? 36 : FW) + 1.2, fh, null, '#ffb21a', 2, fnA, [4, 6]);
      text('chargeOrder()', fx0 - 0.6, fy0 - 0.6, 1.1, 600, '#ffb21a', MONO, fnA * sizeA(1.1, 10, 13));
    }
    // you: the amber cursor lives in the main charge.js; when it gets too small to see, a ring finds it
    const [ox, oy] = [S.pw[0] + 8, S.pw[1] + 8];
    const kd = ease(phase(d, 0.15, 0.85));
    const wx = ox + GUT + (BAD + 6 + (SRC[HAND - 1].length + 1 - BAD - 6) * kd) * CW, wy = oy + lineY(BUG + (HAND - BUG) * kd) + 0.1;
    const cw = 0.62 * s, chh = 1.3 * s;
    you = { x: X(wx), y: Y(wy), w: cw, h: chh };
    const small = 1 - phase(cw, 5, 9);
    if (small > 0) {
      const pulse = reduced ? 0 : (now / 1400) % 1;
      const cx = X(wx) + cw / 2, cy = Y(wy) + chh / 2;
      ctx.globalAlpha = small * alpha * fadeOut; ctx.strokeStyle = '#ffb21a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = small * alpha * fadeOut * (1 - pulse) * 0.7; ctx.beginPath(); ctx.arc(cx, cy, 15 + pulse * 22, 0, Math.PI * 2); ctx.stroke();
      const lA = phase(t, 3.3, 3.8) * fadeOut;
      if (lA > 0) {
        ctx.globalAlpha = lA * alpha; ctx.fillStyle = '#ffb21a'; ctx.font = `600 ${M ? 14 : 16}px ${SANS}`; ctx.textBaseline = 'middle';
        ctx.textAlign = 'left'; ctx.fillText('you review', cx + 22, cy);
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    if (!frames) return;
    const d = phase(p, 0.84, 0.99), tn = zoomAt(p), t = legacy(tn);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
    const ground = mixc(BLUE, PAPER, phase(d, 0.4, 0.85));
    ctx.fillStyle = ground; ctx.fillRect(0, 0, W, H);
    if (reduced) {
      // no flight: whole stages, one at a time: the old one leaves before the next arrives, never both
      const seq = (a, b, f, ta, tb, da = 0, db = 0) => { const oa = 1 - phase(f, 0.3, 0.5), ob = phase(f, 0.5, 0.7); if (oa > 0) scene(frames[a], ta, da, now, oa); if (ob > 0) scene(frames[b], tb, db, now, ob); };
      if (d > 0) seq(6, 7, phase(d, 0.2, 0.8), 6, 6, 0, 1);
      else { const a = Math.floor(tn), b = Math.min(6, a + 1); seq(a, b, tn - a, a, b); }
    } else scene(camAt(tn, d), tn, d, now, 1);
    // the bar stays clear: the drawing fades out under the navigation
    { const sh = top + (M ? 34 : 30), c = ground.slice(4, -1), g = ctx.createLinearGradient(0, 0, 0, sh);
      g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.6, `rgba(${c},.9)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, sh); }
    // powers of ten: where on the scale you are, named
    const hud = (1 - phase(d, 0, 0.3)) * phase(p, 0.2, 0.26);
    if (hud > 0.01) {
      const x0 = M ? 16 : Math.max(16, Math.min(32, W * 0.024)), y0 = top + (M ? 6 : 10), span = M ? Math.min(W - 32, 260) : 300;
      ctx.globalAlpha = hud; ctx.strokeStyle = 'rgba(244,246,255,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y0 + 0.5); ctx.lineTo(x0 + span, y0 + 0.5); ctx.stroke();
      for (let i = 0; i < 7; i++) { const x = x0 + span * i / 6; ctx.fillStyle = 'rgba(244,246,255,.5)'; ctx.fillRect(Math.round(x), y0 - 3, 1, 7); }
      const mx = x0 + span * Math.min(6, tn) / 6;
      ctx.fillStyle = '#ffb21a'; ctx.fillRect(mx - 3, y0 - 6, 6, 13);
      const near = Math.round(Math.min(6, tn)), fr = 1 - Math.min(1, Math.abs(tn - near) * 2.2);
      ctx.font = `600 ${M ? 13 : 14}px ${SANS}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.globalAlpha = hud * (0.35 + 0.65 * fr); ctx.fillStyle = '#f4f6ff';
      ctx.fillText(LEVELS[near], Math.min(x0 + span - 60, Math.max(x0, mx - 20)), y0 + 12);
      ctx.globalAlpha = 1;
    }
    // the steps get a clear floor: the drawing fades out above them
    const sa = 1 - phase(d, 0, 0.35);
    if (sa > 0) {
      const gr = ctx.createLinearGradient(0, bottom - 36, 0, bottom + 8), c = ground.slice(4, -1);
      gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},${sa})`);
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, bottom - 36, W, 44);
      ctx.fillStyle = `rgba(${c},${sa})`; ctx.fillRect(0, bottom + 8, W, H - bottom);
    }
    const st = t < 1.5 ? 0 : t < 2.5 ? 1 : t < 3.5 ? 2 : 3;
    steps.forEach((li, i) => { li.classList.toggle('on', i <= st); li.classList.toggle('now', i === st); });
    ol.style.opacity = (1 - phase(d, 0, 0.35)).toFixed(3);
  }

  const loop = now => { draw(now); raf = visible && !reduced ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf && !reduced) raf = requestAnimationFrame(loop); }).observe(sec);
  const fontsReady = (document.fonts?.load(`600 16px ${SANS}`) || Promise.resolve()).then(() => document.fonts?.load(`400 16px ${MONO}`));
  new ResizeObserver(() => { fontsReady.then(() => { layout(); draw(performance.now()); }); }).observe(canvas);

  return {
    progress(v) { p = v; if (reduced || !raf) draw(performance.now()); },
    zoom: v => (frames ? zoomAt(v) : null), // dev: the zoom level (0 character .. 6 regions) at progress v
    actor() {
      if (!frames) { layout(); draw(performance.now()); }
      if (!you) return null;
      const r = stage.getBoundingClientRect();
      if (you.w < 6) return { x: r.left + you.x + you.w / 2 - 4, y: r.top + you.y + you.h / 2 - 4, w: 8, h: 8 };
      return { x: r.left + you.x, y: r.top + you.y, w: you.w, h: you.h };
    },
  };
}
