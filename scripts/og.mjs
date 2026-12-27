// Draws the 1200x630 share images in public/og/ from the case-study titles.
// Run by hand (npm run og) after adding a study; the PNGs are committed so
// builds need no browser. Pages without an image fall back to home.png.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const DIR = 'src/content/case-studies';
const OUT = 'public/og';
const TMP = resolve('node_modules/.og.html');
const field = (src, key) => src.match(new RegExp(`^${key}: '(.*)'$`, 'm'))[1].replaceAll("''", "'");
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = (f) => pathToFileURL(resolve(`node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${f}-normal.woff2`));
const mono = pathToFileURL(resolve('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'));

const cards = [
  { id: 'home', path: 'forsythfamous.pages.dev', title: 'Forsyth Famous', core: 'Cloud Infrastructure & DevOps Engineer. Every change is proposed, gated, then committed.' },
  ...readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => {
    const src = readFileSync(`${DIR}/${f}`, 'utf8');
    const id = f.replace('.md', '');
    return { id, path: `/work/${id}`, title: field(src, 'title'), core: field(src, 'core') };
  }),
];

const html = (c) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:400;src:url(${font(400)})}
@font-face{font-family:P;font-weight:600;src:url(${font(600)})}
@font-face{font-family:M;src:url(${mono})}
body{margin:0;width:1200px;height:630px;background:#0b1120;color:#cbd5e1;font-family:P;position:relative}
.line{position:absolute;left:95px;top:0;bottom:0;width:2px;background:#3a4a63}
.dot{position:absolute;left:84px;width:18px;height:18px;border-radius:50%;border:3px solid #64748b;background:#0b1120}
.live{background:#22c55e;border-color:#22c55e}
main{position:absolute;left:150px;right:90px;top:120px}
.p{font:26px M;color:#4ade80}
h1{margin:20px 0 28px;color:#f8fafc;font-size:${c.id === 'home' ? 104 : 72}px;line-height:1.08;letter-spacing:-.03em;font-weight:600;text-wrap:balance}
p{margin:0;font-size:34px;line-height:1.4;text-wrap:balance}
footer{position:absolute;left:150px;bottom:62px;font:24px M;color:#94a3b8}
</style><div class="line"></div><div class="dot live" style="top:124px"></div><div class="dot" style="bottom:64px"></div>
<main><div class="p">${esc(c.path)}</div><h1>${esc(c.title)}</h1><p>${esc(c.core)}</p></main>
<footer>${c.id === 'home' ? 'Azure · AWS · Terraform · Kubernetes' : 'Forsyth Famous · Cloud Infrastructure & DevOps Engineer'}</footer>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) {
  writeFileSync(TMP, html(c));
  await page.goto(pathToFileURL(TMP).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${c.id}.png` });
  console.log(`${OUT}/${c.id}.png`);
}
rmSync(TMP);
await browser.close();
