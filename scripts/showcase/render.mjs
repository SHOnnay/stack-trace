// Showcase video renderer: real website, deterministic frames, original sound, H.264 MP4.
//   node scripts/showcase/render.mjs <teaser|trailer|walkthrough> [land|vert] [--url=https://...] [--fresh]
// Needs the release build served on :8820 (SITE) with its headers, and the project on :8810 (DEV) for the end card.
// Frames come from the page under Playwright's fake clock, so every run produces the same film. Shots are cached
// per segment; --fresh re-renders all, and a changed --url re-renders only the end card.
import { launch } from '../pw.mjs';
import { EDITS } from './edits.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const name = args[0], form = args[1] && !args[1].startsWith('--') ? args[1] : 'land';
const url = (args.find(a => a.startsWith('--url=')) || '').slice(6), fresh = args.includes('--fresh');
const SITE = process.env.SITE || 'http://localhost:8820/', DEV = process.env.DEV || 'http://localhost:8810/';
const FPS = 30;
const FORMS = { land: { viewport: { width: 1440, height: 810 }, dpr: 4 / 3, out: [1920, 1080] }, vert: { viewport: { width: 432, height: 768 }, dpr: 2.5, out: [1080, 1920] } };
const F = FORMS[form], edit = EDITS[name];
if (!edit) { console.error('unknown edit', name); process.exit(1); }
const ROOT = new URL('../../release/showcase/', import.meta.url).pathname, WORK = `${ROOT}work/${name}-${form}/`;
mkdirSync(WORK, { recursive: true });
const ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });

const EASE = { linear: k => k, in: k => k * k * k, out: k => 1 - Math.pow(1 - k, 3), inout: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) };
const HIDE_NAV = '.nav{visibility:hidden!important} #actor.is-idle{animation:none!important}';

const browser = await launch();
async function newPage(path, nav) {
  const ctx = await browser.newContext({ viewport: F.viewport, deviceScaleFactor: F.dpr, reducedMotion: 'no-preference', bypassCSP: true });
  const p = await ctx.newPage();
  await p.clock.install({ time: 0 });
  await p.goto(path, { waitUntil: 'networkidle' });
  if (!nav) await p.addStyleTag({ content: HIDE_NAV });
  return { p, ctx };
}
async function settle(p) { for (let i = 0; i < 40; i++) { await p.clock.runFor(50); if (await p.evaluate(() => document.documentElement.dataset.ready === '1' || !document.querySelector('[data-ch]'))) break; } await p.clock.runFor(300); }
const yOf = async (p, at) => {
  if (typeof at === 'number') return at;
  if (at.startsWith('#')) return p.evaluate(id => document.getElementById(id).offsetTop, at.slice(1));
  const [c, v] = at.split(':'); return p.evaluate(([c, v]) => { window.__goTo(c, +v); return scrollY; }, [c, v]);
};

async function renderShot(shot, i) {
  if (form === 'vert' && shot.vert) shot = { ...shot, ...shot.vert }; // phone layout differs: some shots start later
  const dir = `${WORK}s${String(i).padStart(2, '0')}/`, seg = `${WORK}s${String(i).padStart(2, '0')}.mp4`;
  const key = JSON.stringify({ shot, url: shot.kind === 'card' ? url : '', card: shot.kind === 'card' ? readFileSync(new URL('./endcard.html', import.meta.url), 'utf8').length : 0, form, v: 3 });
  if (!fresh && existsSync(seg) && existsSync(seg + '.key') && readFileSync(seg + '.key', 'utf8') === key) return seg;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = Math.round(shot.secs * FPS);
  let p, ctx;
  if (shot.kind === 'intro') {
    ({ p, ctx } = await newPage(SITE + 'index.html', shot.nav));
    await p.clock.runFor(shot.from * 1000);
  } else if (shot.kind === 'card') {
    ({ p, ctx } = await newPage(`${DEV}scripts/showcase/endcard.html?${shot.short ? 'short=1&' : ''}url=${encodeURIComponent(url.replace(/^https?:\/\//, ''))}`, true));
    await settle(p);
  } else {
    const page = shot.page || 'index.html';
    const start = page === 'index.html' && typeof shot.from === 'string' && shot.from.includes(':') ? `?at=${shot.from}` : '';
    ({ p, ctx } = await newPage(SITE + page + start, shot.nav));
    await settle(p);
  }
  let y0 = 0, y1 = 0;
  if (shot.kind === 'scroll') {
    y1 = await yOf(p, shot.to); y0 = await yOf(p, shot.from);
    if (shot.page && typeof shot.to === 'number') y1 = Math.min(y1, await p.evaluate(() => document.documentElement.scrollHeight - innerHeight));
    await p.evaluate(y => { scrollTo(0, y); window.ScrollTrigger?.update(); }, y0); await p.clock.runFor(200);
  }
  const each = shot.each, fired = new Set();
  for (let f = 0; f < n; f++) {
    const k = n > 1 ? f / (n - 1) : 1;
    if (shot.kind === 'intro') await p.clock.runFor(((shot.to - shot.from) * 1000) / n);
    else if (shot.kind === 'card') { await p.evaluate(k => window.__frame(k), k); await p.clock.runFor(1000 / FPS); }
    else {
      const y = y0 + (y1 - y0) * (EASE[shot.ease || 'linear'])(k);
      await p.evaluate(y => { scrollTo(0, y); window.ScrollTrigger?.update(); }, y);
      if (each) await p.evaluate(`(${each})(${k})`);
      for (const [ak, js] of shot.at || []) if (k >= ak && !fired.has(ak)) { fired.add(ak); await p.evaluate(`(${js})()`); }
      await p.clock.runFor(1000 / FPS);
    }
    await p.screenshot({ path: `${dir}${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
  }
  await ctx.close();
  ff(['-framerate', String(FPS), '-i', `${dir}%05d.jpg`, '-vf', `scale=${F.out[0]}:${F.out[1]}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-r', String(FPS), seg]);
  writeFileSync(seg + '.key', key); rmSync(dir, { recursive: true, force: true });
  console.log(`  shot ${i} ${shot.kind} ${shot.from ?? ''}→${shot.to ?? ''} ${n} frames`);
  return seg;
}

const segs = [];
for (const [i, s] of edit.shots.entries()) segs.push(await renderShot(s, i));
await browser.close();

// ── assemble: hard cuts and cross-dissolves ────────────────────────────────
const durs = edit.shots.map(s => Math.round(s.secs * FPS) / FPS);
const xf = edit.shots.map((s, i) => (i > 0 && typeof s.cut === 'number' && s.cut > 0 ? s.cut / FPS : 0));
let filter = segs.map((_, i) => `[${i}:v]fps=${FPS},settb=1/${FPS * 512},setpts=N/(${FPS}*TB)[n${i}];`).join(''), last = '[n0]', t = durs[0];
const starts = [0];
for (let i = 1; i < segs.length; i++) {
  const d = xf[i], out = `[v${i}]`;
  if (d > 0) { filter += `${last}[n${i}]xfade=transition=fade:duration=${d.toFixed(3)}:offset=${(t - d).toFixed(3)},settb=1/${FPS * 512}${out};`; starts.push(t - d); t += durs[i] - d; }
  else { filter += `${last}[n${i}]concat=n=2:v=1:a=0,settb=1/${FPS * 512}${out};`; starts.push(t); t += durs[i]; }
  last = out;
}
const total = t;

// ── sound: original, synthesised here; nothing licensed or sampled ─────────
// bed: a low A drone; type: key clicks; hit/impact: low thumps; alarm: a slow two-tone pulse; rise: a filtered swell;
// tone: a held fifth; tick: a soft click; resolve: an A-major bloom under the end card.
const cue = { type: [], hit: [], impact: [], alarm: [], rise: [], tone: [], tick: [], resolve: [] };
edit.shots.forEach((s, i) => (s.sfx || []).forEach(c => { if (c !== 'bed' && cue[c]) cue[c].push([starts[i], durs[i]]); }));
const gen = (expr, d) => ['-f', 'lavfi', '-t', d.toFixed(3), '-i', `aevalsrc='${expr}':s=48000:c=stereo`];
const ain = [], amix = [];
const add = (expr, start, d, gain, extra = '') => {
  const idx = segs.length + ain.length / 6; ain.push(...gen(expr, d));
  amix.push(`[${idx}:a]${extra}volume=${gain},adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)},apad=whole_dur=${total.toFixed(3)}[a${amix.length}]`);
};
add('0.5*sin(2*PI*55*t)+0.3*sin(2*PI*82.41*t)+0.12*sin(2*PI*110*t)*sin(2*PI*0.13*t)', 0, total, 0.09, 'lowpass=f=400,afade=t=in:d=1.5,afade=t=out:st=' + (total - 1.8).toFixed(2) + ':d=1.8,');
for (const [s, d] of cue.type) add('(random(0)*2-1)*exp(-mod(t+0.013*sin(t*7),0.085)*90)*(0.6+0.4*sin(t*23))', s, d, 0.16, 'highpass=f=1800,lowpass=f=7000,');
for (const [s] of cue.hit) add('sin(2*PI*48*t)*exp(-t*5)+0.3*(random(0)*2-1)*exp(-t*30)', s, 1.2, 0.5, 'lowpass=f=900,');
for (const [s] of cue.impact) add('sin(2*PI*(40+30*exp(-t*8))*t)*exp(-t*3)+0.4*(random(0)*2-1)*exp(-t*18)', s, 1.6, 0.62, 'lowpass=f=1200,');
for (const [s, d] of cue.alarm) add('(sin(2*PI*220*t)*0.5+sin(2*PI*233.08*t)*0.5)*(0.5+0.5*sin(2*PI*2.2*t))', s, d, 0.05, 'lowpass=f=1500,afade=t=in:d=0.2,afade=t=out:st=' + Math.max(0, d - 0.3).toFixed(2) + ':d=0.3,');
for (const [s, d] of cue.rise) add('(random(0)*2-1)*0.5+0.5*sin(2*PI*(110+220*t/' + d.toFixed(2) + ')*t)', s, d, 0.07, 'lowpass=f=2400,afade=t=in:d=' + (d * 0.8).toFixed(2) + ',afade=t=out:st=' + (d * 0.85).toFixed(2) + ':d=' + (d * 0.15).toFixed(2) + ',');
for (const [s, d] of cue.tone) add('0.5*sin(2*PI*220*t)+0.35*sin(2*PI*329.63*t)+0.15*sin(2*PI*440*t)', s, d + 0.8, 0.07, 'afade=t=in:d=0.4,afade=t=out:st=' + (d * 0.6).toFixed(2) + ':d=' + (d * 0.4 + 0.8).toFixed(2) + ',');
for (const [s] of cue.tick) add('sin(2*PI*1760*t)*exp(-t*60)', s, 0.25, 0.12);
for (const [s, d] of cue.resolve) add('(0.4*sin(2*PI*110*t)+0.3*sin(2*PI*220*t)+0.25*sin(2*PI*277.18*t)+0.2*sin(2*PI*329.63*t)+0.12*sin(2*PI*440*t))*exp(-t*0.45)', s + d * 0.5, d * 0.5 + 0.3, 0.16, 'afade=t=in:d=0.08,');
filter += `${amix.map((_, i) => `[a${i}]`).join('')}amix=inputs=${amix.length}:normalize=0,atrim=0:${total.toFixed(3)},alimiter=limit=0.7,loudnorm=I=-18:TP=-2:LRA=9[aout]`;
// amix chain uses `,` within each branch; join branches with `;`
filter += `;${last}scale=in_range=pc:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[vout]`;
const graph = filter.replace(/;\[(\d+):a\]/g, ';[$1:a]') + ';' + amix.join(';');

const out = `${ROOT}stack-trace-${name}${form === 'vert' ? '-vertical' : ''}-${F.out[0]}x${F.out[1]}.mp4`;
ff([...segs.flatMap(s => ['-i', s]), ...ain, '-filter_complex', graph, '-map', '[vout]', '-map', '[aout]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out]);
console.log(`${out}  ${total.toFixed(2)} s`);
writeFileSync(`${WORK}timeline.json`, JSON.stringify({ starts, durs, total }, null, 1));
