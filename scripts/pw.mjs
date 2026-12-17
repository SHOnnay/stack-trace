// Finds Playwright: local install first, then the npx cache.
import { createRequire } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch {
  const base = join(homedir(), '.npm/_npx');
  const hit = readdirSync(base).map(d => join(base, d, 'node_modules/playwright')).find(existsSync);
  if (!hit) throw new Error('Playwright not found: run `npx playwright --version` once');
  pw = req(hit);
}
export const { chromium } = pw;
export const launch = () => chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
