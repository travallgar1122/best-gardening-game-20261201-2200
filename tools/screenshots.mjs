// Captures screenshots/ from shots.json and smoke-tests live play, using only Node's standard
// library: starts `node serve.ts` on 8080, launches the Playwright Chromium binary headless and
// drives it over the DevTools protocol (Node's built-in WebSocket).
//   node tools/screenshots.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const PORT = 8080;
const BASE = `http://127.0.0.1:${PORT}/`;
const MAX_BYTES = 256 * 1024;
const QUALITIES = [85, 75, 65, 55, 45];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const children = [];
let profile = null;
function cleanup() {
  for (const c of children) try { c.kill('SIGKILL'); } catch {}
  if (profile) try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on('exit', cleanup);

async function waitFor(fn, ms, what) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const v = await fn(); if (v) return v; } catch {}
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
}

// ---------- server and browser ----------
const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
children.push(server);
await waitFor(async () => (await fetch(BASE)).ok, 10000, 'serve.ts');

profile = mkdtempSync(join(tmpdir(), 'petalpatch-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' });
children.push(chrome);
const portFile = join(profile, 'DevToolsActivePort');
await waitFor(() => existsSync(portFile) && readFileSync(portFile, 'utf8').includes('\n'), 15000, 'Chromium DevTools port');
const [cdpPort, cdpPath] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${cdpPort}${cdpPath}`);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 1;
const pending = new Map();
const listeners = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(`${msg.error.message}`)) : res(msg.result);
  } else if (msg.method) for (const l of listeners) l(msg);
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = nextId++;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
});

async function openPage(url) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const errors = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
  });
  const s = (method, params) => send(method, params, sessionId);
  await s('Page.enable');
  await s('Runtime.enable');
  await s('Log.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url });
  const evaluate = async (expression) => {
    const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };
  return { s, evaluate, errors, close: () => send('Target.closeTarget', { targetId }) };
}

// A canvas is "not blank" when a grid of samples shows many distinct colours.
const BLANK_CHECK = `(() => {
  const c = document.getElementById('game');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const seen = new Set();
  let opaque = 0;
  for (let y = 4; y < c.height; y += 23) for (let x = 4; x < c.width; x += 29) {
    const i = (y * c.width + x) * 4;
    if (d[i + 3] > 0) opaque++;
    seen.add((d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3));
  }
  return { colours: seen.size, opaque };
})()`;

function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('not a JPEG');
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('no SOF marker');
}

let failed = false;
const fail = (msg) => { failed = true; console.error(`FAIL ${msg}`); };

// ---------- the shots ----------
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
for (const shot of shots) {
  const page = await openPage(BASE + shot.query);
  await waitFor(() => page.evaluate('window.__shotReady === true'), 15000, `${shot.name} __shotReady`);
  await sleep(1000);
  const blank = await page.evaluate(BLANK_CHECK);
  if (blank.colours < 40 || blank.opaque === 0) fail(`${shot.name} looks blank (${blank.colours} colours)`);
  let buf = null, quality = 0;
  for (const q of QUALITIES) {
    const r = await page.s('Page.captureScreenshot', { format: 'jpeg', quality: q, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
    buf = Buffer.from(r.data, 'base64');
    quality = q;
    if (buf.length <= MAX_BYTES) break;
  }
  const dim = jpegSize(buf);
  if (buf.length > MAX_BYTES) fail(`${shot.name} is ${buf.length} bytes even at quality ${quality}`);
  if (dim.width !== 1280 || dim.height !== 800) fail(`${shot.name} is ${dim.width}x${dim.height}`);
  if (page.errors.length) fail(`${shot.name} console errors: ${page.errors.join(' | ')}`);
  writeFileSync(join(root, 'screenshots', shot.name), buf);
  console.log(`shot ${shot.name}: ${dim.width}x${dim.height} JPEG q${quality}, ${buf.length} bytes, ${blank.colours} sampled colours`);
  await page.close();
}

// ---------- live play smoke test ----------
{
  const page = await openPage(BASE);
  await waitFor(() => page.evaluate('!!window.__petalpatch'), 15000, 'window.__petalpatch');
  const read = () => page.evaluate('({ ...window.__petalpatch })');
  const click = async (x, y) => {
    await page.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await page.s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    await page.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(150);
  };
  const key = async (k, code) => {
    await page.s('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, text: k });
    await page.s('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code });
    await sleep(150);
  };
  const before = await read();
  console.log('live start:', JSON.stringify(before));
  if (before.state !== 'title' || before.coins !== 40 || before.day !== 1) fail('live play did not open on the Day 1 title screen with 40 coins');
  await click(440, 500);                       // start
  await key('1', 'Digit1');                    // radish seed
  await click(112, 378);                       // plant in the first plot
  await key('w', 'KeyW');                      // watering can
  await click(112, 378);                       // water it
  await page.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 180, y: 360 });
  const g0 = (await read()).totalGrowth;
  await sleep(3000);
  const after = await read();
  console.log('live after 3s:', JSON.stringify(after));
  if (after.state !== 'playing') fail(`live play state is ${after.state}`);
  if (!(after.totalGrowth > g0)) fail(`totalGrowth did not grow (${g0} -> ${after.totalGrowth})`);
  const r = await page.s('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  writeFileSync(join(tmpdir(), 'petalpatch-live.jpg'), Buffer.from(r.data, 'base64'));
  if (page.errors.length) fail(`live play console errors: ${page.errors.join(' | ')}`);
  else console.log('live play: no console errors; totalGrowth', g0.toFixed(4), '->', after.totalGrowth.toFixed(4));
  await page.close();
}

ws.close();
cleanup();
if (failed) {
  console.error('screenshots.mjs: FAILED');
  process.exit(1);
}
console.log('screenshots.mjs: all checks passed');
process.exit(0);
