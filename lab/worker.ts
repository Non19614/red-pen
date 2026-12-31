// The lab: a locked computer that runs one student's project and uses it like a person.
// It holds no keys, no connectors and no other student's work. It only answers the desk.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { chromium, type Browser, type Locator, type Page } from 'playwright';

export type Step = { do: 'click' | 'type' | 'press' | 'burst' | 'select' | 'check' | 'wait' | 'reload' | 'goto' | 'answer'; css?: string; text?: string; n?: number; value?: string; keys?: string[]; ms?: number; path?: string };
const WORK = process.env.LAB_WORK ?? '/tmp/lab-work'; const PORT = Number(process.env.PORT ?? 8080); const SITE = PORT + 1;
const PROJECT = path.join(WORK, 'project'); const CLIPS = path.join(WORK, 'clips'); let root = PROJECT; let nested = false; let browser: Browser | undefined;
const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', json: 'application/json', webp: 'image/webp' };

function sh(cmd: string, seconds: number, env: Record<string, string> = {}): Promise<{ code: number; out: string }> {
  return new Promise((done) => {
    const p = spawn('bash', ['-c', cmd], { cwd: PROJECT, detached: true, env: { ...process.env, CI: 'false', PUBLIC_URL: '.', npm_config_audit: 'false', npm_config_fund: 'false', ...env } }); let out = '';
    const add = (b: Buffer) => { out = (out + b.toString()).slice(-3000); }; p.stdout.on('data', add); p.stderr.on('data', add);
    const kill = () => { try { process.kill(-p.pid!, 'SIGKILL'); } catch { /* already gone */ } }; const t = setTimeout(() => { out += '\n[stopped: took too long]'; kill(); }, seconds * 1000);
    p.on('close', (code) => { clearTimeout(t); kill(); done({ code: code ?? 1, out }); });
  });
}

/** Unpacks a zip into the project folder. If everything sits in one folder, that folder is the project. */
function unzip(b: Buffer): void {
  let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--; if (end < 0) throw new Error('not a zip file');
  const files: { name: string; data: () => Buffer }[] = []; let at = b.readUInt32LE(end + 16); let left = 80_000_000;
  for (let n = b.readUInt16LE(end + 10); n > 0; n--) {
    const [how, size, long, from] = [b.readUInt16LE(at + 10), b.readUInt32LE(at + 20), b.readUInt16LE(at + 28), b.readUInt32LE(at + 42)]; const name = b.toString('utf8', at + 46, at + 46 + long).replace(/\\/g, '/');
    at += 46 + long + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32); if (name.endsWith('/') || /(^|\/)(node_modules|__MACOSX|\.git)\//.test(name) || name.endsWith('.DS_Store')) continue;
    files.push({ name, data: () => { const start = from + 30 + b.readUInt16LE(from + 26) + b.readUInt16LE(from + 28); const raw = b.subarray(start, start + size); const out = how === 0 ? raw : inflateRawSync(raw, { maxOutputLength: left }); left -= out.length; if (left < 0) throw new Error('too large'); return out; } });
  }
  const top = files[0]?.name.split('/')[0]; const one = files.length > 0 && files.every((f) => f.name.startsWith(`${top}/`));
  for (const f of files) { const to = path.resolve(PROJECT, one ? f.name.slice(top.length + 1) : f.name); if (!to.startsWith(PROJECT + path.sep)) continue; mkdirSync(path.dirname(to), { recursive: true }); writeFileSync(to, f.data()); }
}

/** One rule for every project. Nobody prepares anything by hand. */
async function prepare(): Promise<{ ok: boolean; how: string; log: string; start?: string }> {
  root = PROJECT; nested = false; let how = 'plain files'; let log = ''; const pj = path.join(PROJECT, 'package.json');
  if (existsSync(pj)) {
    const p = JSON.parse(readFileSync(pj, 'utf8')) as { scripts?: Record<string, string>; dependencies?: object; devDependencies?: object }; const deps = { ...p.dependencies, ...p.devDependencies } as Record<string, string>;
    const build = 'vite' in deps ? 'npm run build -- --base=/' : p.scripts?.build ? 'npm run build' : 'webpack' in deps ? 'npx webpack' : '';
    if (build) {
      how = '';
      for (const [name, install, run, env] of [['normal', 'npm install', build, {}], ['loose', 'npm install --legacy-peer-deps', build, {}], ['older build tools', 'npm install --legacy-peer-deps', build, { NODE_OPTIONS: '--openssl-legacy-provider' }]] as [string, string, string, Record<string, string>][]) {
        rmSync(path.join(PROJECT, 'node_modules'), { recursive: true, force: true }); const a = await sh(install, 240); const b = a.code === 0 ? await sh(run, 180, env) : a; log = b.out; if (b.code === 0) { how = `built (${name})`; break; }
      }
      if (!how) how = 'could not be built';
      root = ['dist', 'build'].map((d) => path.join(PROJECT, d)).find((d) => existsSync(path.join(d, 'index.html'))) ?? PROJECT;
    }
  }
  if (!existsSync(path.join(root, 'index.html'))) { const found = walk(PROJECT).filter((f) => f.endsWith('index.html')).sort((a, b) => a.length - b.length)[0]; if (found) { root = path.dirname(path.join(PROJECT, found)); nested = how === 'plain files'; } }
  return { ok: existsSync(path.join(root, 'index.html')) && how !== 'could not be built', how, log, start: nested ? path.relative(PROJECT, path.join(root, 'index.html')) : undefined };
}
function walk(dir: string, rel = ''): string[] {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((e) => { const r = path.join(rel, e.name); if (['node_modules', '.git'].includes(e.name) || e.isSymbolicLink()) return []; return e.isDirectory() ? walk(dir, r) : [r]; });
}
function sources(): { path: string; text: string }[] {
  let left = 140_000; const ok = /\.(jsx?|tsx?|mjs|vue|svelte|html|css)$/; const skip = /(^|\/)(dist|build|coverage)\/|\.min\.|\.config\.|normalize|reset\.css|reportWebVitals|\.test\.|\.spec\./;
  const all = walk(PROJECT).filter((f) => ok.test(f)); const own = all.filter((f) => !skip.test(f)); const rank = (f: string) => (f.endsWith('.css') ? 2 : f.endsWith('.html') ? 0 : 1);
  return (own.length ? own : all).sort((a, b) => rank(a) - rank(b)).flatMap((f) => { const text = readFileSync(path.join(PROJECT, f), 'utf8'); if (text.length > left || text.length > 60_000) return []; left -= text.length; return [{ path: f, text }]; });
}
http.createServer((q, s) => {
  const at = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname);
  let p = path.join(root, at); if (!p.startsWith(root)) { s.writeHead(403).end(); return; }
  // Many pages in many folders, and no first page above them: the others are found by their full path, as it is written in the code.
  if (nested && !existsSync(p)) { const other = path.join(PROJECT, at); if (other.startsWith(PROJECT + path.sep) && existsSync(other)) p = other; }
  if (at !== '/' && !at.endsWith('/') && existsSync(p) && statSync(p).isDirectory()) { s.writeHead(302, { location: `${encodeURI(at)}/` }).end(); return; } // as every web server does, or its scripts are not found
  if (existsSync(p) && statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!existsSync(p)) { if (path.extname(p)) { s.writeHead(404).end(); return; } p = path.join(root, 'index.html'); if (!existsSync(p)) { s.writeHead(404).end(); return; } }
  s.writeHead(200, { 'content-type': TYPES[path.extname(p).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); createReadStream(p).pipe(s);
}).listen(SITE, '127.0.0.1');

/** Writes what is happening at the bottom of the clip. Kept in a closed shadow root so it never changes what the page says. */
const TOAST = `window.__rp=(k,t)=>{let h=document.getElementById('__redpen');if(!h){h=document.createElement('div');h.id='__redpen';h.setAttribute('popover','manual');h.style.cssText='position:fixed;inset:auto 0 0 0;width:100%;margin:0;padding:0;border:0;background:none;pointer-events:none';h.__s=h.attachShadow({mode:'closed'});document.documentElement.appendChild(h)}const d=document.createElement('div');const end=k==='Problem'||k==='Fixed';d.textContent=end?t:k+': '+t;const c={'Pop-up':'#1d4ed8',Error:'#b00020','Hidden message':'#374151',Did:'#0f172a',Problem:'#b00020',Fixed:'#15803d'};d.style.cssText=(end?'':'width:fit-content;max-width:100%;border-radius:0 6px 6px 0;')+'font:'+(end?'bold 18px':'15px')+' sans-serif;padding:7px 14px;margin-top:2px;color:#fff;background:'+c[k];h.__s.appendChild(d);while(h.__s.children.length>(window.__rpMax||4))h.__s.firstChild.remove();try{h.hidePopover()}catch{}try{h.showPopover()}catch{}}`;
/** Same "random" numbers on every try, so what was seen once can be seen again and filmed. */
const DICE = (seed: number) => `{let a=${seed}>>>0;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}`;
const GREY = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="100%" height="100%" fill="#cbd5e1"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" fill="#475569">sample picture</text></svg>';
const MAX_POPUPS = 40; const KEEP = 12;
export type Fake = { url: string; body: unknown }; type Film = { title: string; show?: { css?: string; text?: string; n?: number }; console?: boolean; zoom?: number; good?: boolean };
const fits = (pattern: string, url: string) => new RegExp(`^${pattern.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(url);

type Result = { ok: boolean; failed?: string; trail: string[]; text: string; elements: string[]; popups: string[]; popupCount: number; cancelled: number; hidden: string[]; errors: string[]; blocked: string[]; asked: string[]; faked: string[]; shot: string; clip: string; seconds: number };
async function use(steps: Step[], id: string, seed = 1, fakes: Fake[] = [], film?: Film): Promise<Result> {
  if (!browser?.isConnected()) browser = await chromium.launch({ executablePath: process.env.LAB_BROWSER || undefined, args: ['--autoplay-policy=no-user-gesture-required'] }); const t0 = Date.now(); mkdirSync(CLIPS, { recursive: true });
  const size = { width: 1120, height: 760 }; const ctx = await browser.newContext({ viewport: size, ignoreHTTPSErrors: true, recordVideo: { dir: CLIPS, size } }); const page = await ctx.newPage(); await page.addInitScript(TOAST); await page.addInitScript(DICE(seed)); if (film) await page.addInitScript('window.__rpMax=6');
  const r: Result = { ok: true, trail: [], text: '', elements: [], popups: [], popupCount: 0, cancelled: 0, hidden: [], errors: [], blocked: [], asked: [], faked: [], shot: '', clip: `${id}.webm`, seconds: 0 }; const T = { timeout: 3000 };
  const answers: (string | false)[] = []; let i0 = 0; while (steps[i0]?.do === 'answer') { answers.push(steps[i0].value ?? false); i0++; } let flood = false;
  const tell = (k: string, t: string) => page.evaluate(([a, b]) => (window as never as { __rp?: (a: string, b: string) => void }).__rp?.(a, b), [k, t.slice(0, 170)] as const).catch(() => 0);
  const quiet = (t: string) => /React DevTools|Failed to load resource/.test(t) || (film && !film.console);
  page.on('dialog', (d) => {
    const n = ++r.popupCount; const prompt = d.type() === 'prompt'; const has = d.type() !== 'alert' && answers.length > 0; const a = has ? answers.shift()! : false; if (d.type() !== 'alert' && !has) r.cancelled++;
    if (n > MAX_POPUPS) { if (!flood) { flood = true; page.close().catch(() => 0); } return; }
    const did = d.type() === 'alert' ? 'pressed OK' : a === false ? 'pressed Cancel' : prompt ? `typed "${a}"` : 'pressed OK'; const line = `${d.message().slice(0, 160)} -> ${did}${d.type() !== 'alert' && !has ? ' (nothing planned)' : ''}`; if (r.popups.length < KEEP) r.popups.push(line);
    (a === false && d.type() !== 'alert' ? d.dismiss() : d.accept(prompt ? String(a) : undefined)).then(() => tell('Pop-up', line), () => 0);
  });
  page.on('console', (m) => { const t = m.text().slice(0, 200); r.hidden.push(t); if (r.hidden.length > 30) r.hidden.shift(); if (!quiet(t)) void tell('Hidden message', t); });
  page.on('pageerror', (e) => { if (r.errors.length < KEEP) r.errors.push(String(e).slice(0, 300)); void tell('Error', String(e)); });
  await ctx.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http'), async (route) => {
    const q = route.request(); const u = q.url(); const kind = q.resourceType(); const api = kind === 'fetch' || kind === 'xhr'; const f = fakes.find((x) => x.url === u) ?? fakes.find((x) => fits(x.url, u));
    if (f && kind !== 'image') { if (r.faked.length < KEEP && !r.faked.includes(u)) r.faked.push(u); return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'application/json', body: typeof f.body === 'string' ? f.body : JSON.stringify(f.body) }).catch(() => 0); }
    if (kind === 'image') return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: GREY }).catch(() => 0);
    if (api && r.asked.length < 20 && !r.asked.includes(`${q.method()} ${u}`)) r.asked.push(`${q.method()} ${u}`); return route.continue().catch(() => 0);
  });
  page.on('requestfailed', (q) => { try { const h = new URL(q.url()).host; if (!h.startsWith('localhost') && !r.blocked.includes(h)) r.blocked.push(h); } catch { /* odd address */ } });
  const base = `http://localhost:${SITE}`; const find = (s: { css?: string; text?: string; n?: number }): Locator => (s.css ? page.locator(s.css) : page.getByText(s.text ?? '', { exact: true })).nth(s.n ?? 0);
  const name = async (s: Step) => { const l = find(s); const t = await l.evaluate((e) => ((e as HTMLElement).innerText || (/^(button|submit|reset)$/.test((e as HTMLInputElement).type ?? '') && e.tagName === 'INPUT' ? (e as HTMLInputElement).value : '') || (e as HTMLInputElement).placeholder || e.getAttribute('aria-label') || (e as HTMLInputElement).name || e.id || e.tagName.toLowerCase()).trim().replace(/\s+/g, ' ').slice(0, 40), undefined, { timeout: 1500 }).catch(() => ''); return t || s.text || s.css || ''; };
  let at = i0 - 1;
  try {
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 15_000 }); await page.waitForTimeout(700);
    for (at = i0; at < Math.min(steps.length, 40); at++) {
      const s = steps[at]; let did = '';
      if (['click', 'type', 'select', 'check'].includes(s.do)) { const n = await name(s); did = s.do === 'click' ? `clicked "${n}"` : s.do === 'type' ? `typed "${s.value ?? ''}" in "${n}"` : s.do === 'select' ? `chose "${s.value ?? ''}" in "${n}"` : `ticked "${n}"`; }
      if (s.do === 'click') await find(s).click(T); else if (s.do === 'type') await find(s).fill(s.value ?? '', T); else if (s.do === 'press') { await page.keyboard.press(s.value ?? 'Enter'); did = `pressed ${s.value ?? 'Enter'}`; }
      else if (s.do === 'burst') { did = `pressed ${(s.keys ?? []).join(', ')} quickly`; await page.evaluate((k) => { for (const key of k) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); }, s.keys ?? []); }
      else if (s.do === 'select') await find(s).selectOption(s.value ?? '', T); else if (s.do === 'check') await find(s).check(T); else if (s.do === 'wait') await page.waitForTimeout(Math.min(s.ms ?? 500, 6000));
      else if (s.do === 'reload') { await page.reload({ waitUntil: 'domcontentloaded' }); did = 'refreshed the page'; } else if (s.do === 'goto') { await page.goto(new URL(s.path ?? '/', base).href.replace(/^https?:\/\/[^/]+/, base), { waitUntil: 'domcontentloaded' }); did = `went to ${s.path ?? '/'}`; } else if (s.do === 'answer') answers.push(s.value ?? false);
      if (did) void tell('Did', did);
      await page.waitForTimeout(280); r.trail.push(`${JSON.stringify(s)} -> ${(await page.locator('body').innerText(T).catch(() => '')).replace(/\s+/g, ' ').slice(0, 260)}`);
    }
  } catch (e) { r.ok = false; r.failed = flood ? `the page kept opening pop-ups; stopped after ${MAX_POPUPS}` : `${at < i0 ? 'opening the page' : JSON.stringify(steps[at])}: ${String((e as Error).message).split('\n')[0].slice(0, 200)}`; }
  if (!page.isClosed()) {
    await page.waitForTimeout(900);
    if (film) { await page.evaluate(() => { document.documentElement.style.paddingBottom = '240px'; }).catch(() => 0); if (film.zoom && film.zoom >= 0.25 && film.zoom < 1) await page.evaluate((z) => { document.body.style.zoom = String(z); }, film.zoom).catch(() => 0); if (film.show?.css || film.show?.text) await find(film.show).evaluate((e, colour) => { e.scrollIntoView({ block: 'center' }); (e as HTMLElement).style.outline = `4px solid ${colour}`; (e as HTMLElement).style.outlineOffset = '3px'; }, film.good ? '#15803d' : '#b00020', T).catch(() => 0); await tell(film.good ? 'Fixed' : 'Problem', film.title); await page.waitForTimeout(400); }
    r.text = (await page.locator('body').innerText(T).catch(() => '')).slice(0, 3000);
    r.elements = await page.evaluate(() => [...document.querySelectorAll('a,button,input,select,textarea,label,[onclick],[role],li,td,canvas,[class],[id]')].filter((e) => { const b = (e as HTMLElement).getBoundingClientRect(); return b.width > 0 && b.height > 0 && e.id !== '__redpen'; }).slice(0, 90).map((e) => `<${e.tagName.toLowerCase()}${e.id ? ` id="${e.id}"` : ''}${typeof e.className === 'string' && e.className ? ` class="${e.className.slice(0, 60)}"` : ''}${e.getAttribute('type') ? ` type="${e.getAttribute('type')}"` : ''}${e.getAttribute('placeholder') ? ` placeholder="${e.getAttribute('placeholder')}"` : ''}> ${((e as HTMLInputElement).value || (e.children.length ? '' : e.textContent) || '').trim().slice(0, 40)}`)).catch(() => []);
    r.shot = (await page.screenshot({ type: 'jpeg', quality: 60, timeout: 5000 }).catch(() => Buffer.alloc(0))).toString('base64'); if (film) await page.waitForTimeout(2500);
  }
  const v = page.video(); await ctx.close(); if (v) renameSync(await v.path(), path.join(CLIPS, r.clip));
  if (film) { const c = await sh(`${ffmpeg.path} -loglevel error -y -i ${CLIPS}/${id}.webm -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -vf 'scale=trunc(iw/2)*2:trunc(ih/2)*2' -movflags +faststart ${CLIPS}/${id}.mp4`, 60); if (c.code === 0) r.clip = `${id}.mp4`; } r.seconds = (Date.now() - t0) / 1000; return r;
}

let busy: Promise<unknown> = Promise.resolve(); const alone = <T>(f: () => Promise<T>) => { const p = busy.then(f, f); busy = p.catch(() => 0); return p; };
const body = (q: http.IncomingMessage, max: number) => new Promise<Buffer>((ok, no) => { const c: Buffer[] = []; let n = 0; q.on('data', (b: Buffer) => { n += b.length; if (n > max) { no(new Error('too large')); q.destroy(); } else c.push(b); }).on('end', () => ok(Buffer.concat(c))).on('error', no); });
http.createServer(async (q, s) => {
  let beat: NodeJS.Timeout | undefined; // slow builds: send a space every few seconds so nothing in between gives up
  const slow = () => { s.writeHead(200, { 'content-type': 'application/json' }); s.write(' '); beat = setInterval(() => s.write(' '), 8000); };
  const json = (v: unknown, code = 200) => { clearInterval(beat); if (!s.headersSent) s.writeHead(code, { 'content-type': 'application/json' }); s.end(JSON.stringify(v)); };
  try {
    if (q.method === 'GET' && q.url === '/health') return json({ ok: true, node: process.version });
    if (q.method === 'POST' && q.url === '/project') {
      const tar = await body(q, 40_000_000); slow(); return json(await alone(async () => { rmSync(WORK, { recursive: true, force: true }); mkdirSync(PROJECT, { recursive: true }); const f = path.join(WORK, 'p.tgz'); writeFileSync(f, tar); let x = { code: 0, out: '' }; if (tar.subarray(0, 2).toString() === 'PK') try { unzip(tar); } catch (e) { x = { code: 1, out: (e as Error).message }; } else x = await sh(`tar xzf ${JSON.stringify(f)} --strip-components=1 --no-same-owner`, 60); if (x.code) return { ok: false, how: 'could not be opened', log: x.out, files: [] }; rmSync(path.join(PROJECT, 'node_modules'), { recursive: true, force: true }); const t = Date.now(); const files = sources(); const p = await prepare(); return { ...p, seconds: (Date.now() - t) / 1000, files }; }));
    }
    if (q.method === 'POST' && q.url === '/use') { const { steps, id, seed, fakes, film } = JSON.parse((await body(q, 2_000_000)).toString()) as { steps: Step[]; id: string; seed?: number; fakes?: Fake[]; film?: Film }; if (!/^[\w-]{1,60}$/.test(id)) return json({ error: 'bad id' }, 400); slow(); return json(await alone(() => use(steps, id, seed, fakes, film))); }
    const clip = q.method === 'GET' && q.url?.match(/^\/clip\/([\w-]{1,60}\.(?:webm|mp4))$/)?.[1]; if (clip && existsSync(path.join(CLIPS, clip))) { s.writeHead(200, { 'content-type': clip.endsWith('.mp4') ? 'video/mp4' : 'video/webm' }); createReadStream(path.join(CLIPS, clip)).pipe(s); return; }
    json({ error: 'not found' }, 404);
  } catch (e) { json({ error: String((e as Error).message).slice(0, 300) }, 500); }
}).listen(PORT, () => console.log(`lab ready on ${PORT}`));
