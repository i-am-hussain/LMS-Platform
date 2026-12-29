import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const OUT = path.resolve('.tmp-shots');
const targets = process.argv.slice(2); // name=url@width,height

const profile = mkdtempSync(path.join(tmpdir(), 'forma-cdp-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWs() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}

const wsUrl = await getWs();
const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let nextId = 1;
const pending = new Map();
const events = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
  } else if (msg.method) events.push(msg.method);
};
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');

for (const spec of targets) {
  const m = spec.match(/^([^=]+)=([^@]+)@(\d+),(\d+)(?:,([a-z]+))?$/);
  if (!m) continue;
  const [, name, urlPath, w, h, forcedTheme] = m;
  const width = Number(w); const height = Number(h);
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 600,
  });
  await send('Page.navigate', { url: `http://localhost:5173${urlPath}` });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: `localStorage.setItem('forma_theme', '${forcedTheme || 'dark'}');` });
  await send('Page.navigate', { url: `http://localhost:5173${urlPath}` });
  await sleep(5000);
  const audit = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const vw = document.documentElement.clientWidth;
      const bad = [];
      for (const el of document.querySelectorAll('body *')) {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.position === 'fixed') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > vw + 1 || r.left < -1) {
          // skip children of elements that clip overflow
          let p = el.parentElement, clipped = false;
          while (p && p !== document.body) {
            const ps = getComputedStyle(p);
            if (/(hidden|clip|auto|scroll)/.test(ps.overflowX)) { clipped = true; break; }
            p = p.parentElement;
          }
          if (clipped) continue;
          bad.push(el.tagName.toLowerCase() + '.' + String(el.className.baseVal ?? el.className).split(' ').slice(0,2).join('.') + ' L' + Math.round(r.left) + ' R' + Math.round(r.right));
        }
      }
      return {
        vw,
        docW: document.documentElement.scrollWidth,
        docH: document.documentElement.scrollHeight,
        title: document.title,
        bad: [...new Set(bad)].slice(0, 12),
      };
    })()`,
  });
  const info = audit.result.value;
  const clipH = Math.min(info.docH, 4000);
  const shot = await send('Page.captureScreenshot', {
    format: 'png', captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height: clipH, scale: 1 },
  });
  writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ name, width, ...info }));
}

ws.close();
chrome.kill();
