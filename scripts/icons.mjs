// Renders the shareable images: apple-touch-icon.png (from favicon.svg) and og-image.png (the social card, 1280 x 640,
// from scripts/showcase/readme-header.html?social). Set SITE_URL to print the address on the card.
//   node scripts/icons.mjs   (needs the site served on :8810)
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://localhost:8810/';
const b = await launch();
const p = await b.newPage({ viewport: { width: 180, height: 180 } });
await p.goto(BASE + '404.html'); await p.setContent(`<style>html,body{margin:0}img{width:180px;height:180px;display:block}</style><img src="${BASE}favicon.svg">`);
await p.waitForTimeout(200); await p.screenshot({ path: 'apple-touch-icon.png' });
const o = await b.newPage({ viewport: { width: 1280, height: 640 } });
const host = (process.env.SITE_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
await o.goto(`${BASE}scripts/showcase/readme-header.html?social&url=${encodeURIComponent(host)}`);
await o.waitForSelector('[data-ready]');
await o.screenshot({ path: 'og-image.png' });
await b.close();
console.log('apple-touch-icon.png og-image.png');
