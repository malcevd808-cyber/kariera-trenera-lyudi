// Настоящие кадры игры. Видеокарта не нужна. Браузер берётся из системы или из tools/chromium; свой путь: CHROME=/путь перед командой.
//   node tools/kadry.mjs match            матч с начала, 8 кадров подряд
//   node tools/kadry.mjs gol              последние секунды перед голом, гол и всё, что после него, 16 кадров
//   node tools/kadry.mjs sostav           экран состава и профиль
//   node tools/kadry.mjs js сцена.js 6 700    свой код на странице игры, 6 кадров через 700 мс
// Размер: SIZE=780x360 перед командой. Клуб: KLUB="Real Madrid". Итог: kadry/01.jpg… и общий лист kadry/list.jpg
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// ищет headless shell или Chrome: переменная CHROME, tools/chromium, playwright, система
function brauzer() {
  const L = [process.env.CHROME, path.join(path.dirname(fileURLToPath(import.meta.url)), 'chromium', 'chrome-headless-shell')];
  for (const d of [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(os.homedir(), '.cache', 'ms-playwright'), '/opt/pw-browsers', '/ms-playwright'])
    if (d && fs.existsSync(d))
      for (const v of fs.readdirSync(d).sort().reverse())
        for (const q of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell', 'chrome-linux64/chrome', 'chrome-linux/chrome']) L.push(path.join(d, v, q));
  for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) L.push((spawnSync('which', [n], { encoding: 'utf8' }).stdout || '').trim());
  const b = L.find(x => x && fs.existsSync(x));
  if (!b) throw new Error('Браузер не найден. Поставьте: npx playwright install --with-deps chromium-headless-shell. Не вышло: попросите у владельца brauzer.zip и распакуйте его в корень проекта.');
  console.log('браузер:', b);
  return b;
}

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))),
  WWW = path.join(ROOT, 'game', 'dist'),
  OUT = path.join(ROOT, 'kadry'),
  BIN = brauzer(),
  [W, H] = (process.env.SIZE || '1138x712').split('x').map(Number),
  [mode = 'match', ...rest] = process.argv.slice(2),
  sl = ms => new Promise(r => setTimeout(r, ms));
if (!fs.existsSync(path.join(WWW, 'index.html'))) throw new Error('Сначала соберите игру: npm run web');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ---------- сервер ----------
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, a) => {
  const f = path.normalize(path.join(WWW, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return a.writeHead(404).end();
  a.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(a);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${srv.address().port}/index.html`;

// ---------- браузер: библиотеки из tools/libs берутся, только если их нет в системе ----------
try {
  fs.chmodSync(BIN, 0o755);
} catch (e) {}
const env = { ...process.env },
  no = spawnSync('ldd', [BIN], { encoding: 'utf8' }).stdout || '',
  miss = [...no.matchAll(/(\S+) => not found/g)].map(m => m[1]);
if (miss.length) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'libs-')),
    have = n => fs.existsSync(path.join(ROOT, 'tools', 'libs', n));
  for (let n = 0, L = miss; L.length && n < 8; n++) {
    for (const x of L) if (have(x)) fs.copyFileSync(path.join(ROOT, 'tools', 'libs', x), path.join(d, x));
    env.LD_LIBRARY_PATH = d + (process.env.LD_LIBRARY_PATH ? ':' + process.env.LD_LIBRARY_PATH : '');
    const o = spawnSync('ldd', [BIN], { encoding: 'utf8', env }).stdout || '';
    L = [...o.matchAll(/(\S+) => not found/g)].map(m => m[1]).filter(x => have(x) && !fs.existsSync(path.join(d, x)));
  }
  console.log('добавлены библиотеки:', miss.join(' '));
}
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'prof-')),
  ch = spawn(BIN, ['--headless', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-pipe', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--no-first-run', '--user-data-dir=' + prof, 'about:blank'], { env, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let log = '';
ch.stderr.on('data', d => (log += d));
ch.on('exit', c => {
  if (!done) {
    console.error('Браузер закрылся, код', c, '\n' + log.slice(-1500));
    process.exit(1);
  }
});
let done = false,
  id = 0,
  buf = Buffer.alloc(0),
  sid;
const wait = new Map(),
  err = new Set();
ch.stdio[4].on('data', d => {
  buf = Buffer.concat([buf, d]);
  for (let i; (i = buf.indexOf(0)) >= 0; ) {
    const m = JSON.parse(buf.subarray(0, i).toString('utf8'));
    buf = buf.subarray(i + 1);
    if (m.id && wait.has(m.id)) {
      const [ok, no] = wait.get(m.id);
      wait.delete(m.id);
      m.error ? no(new Error(m.error.message)) : ok(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      const e = m.params.exceptionDetails;
      err.add((e.exception?.description || e.text).slice(0, 500));
    } else if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type))
      err.add('console: ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
  }
});
const cdp = (method, params = {}, s = sid) =>
  new Promise((ok, no) => {
    wait.set(++id, [ok, no]);
    ch.stdio[3].write(JSON.stringify({ id, method, params, sessionId: s }) + '\0');
  });
const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' }, undefined);
sid = (await cdp('Target.attachToTarget', { targetId, flatten: true }, undefined)).sessionId;
await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const ev = async js => {
  const r = await cdp('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const till = async (js, s = 60) => {
  for (let i = 0; i < s * 5; i++) {
    if (await ev(`!!(${js})`)) return;
    await sl(200);
  }
  throw new Error('не дождались: ' + js);
};
const L = [];
async function shot(note = '') {
  const n = String(L.length + 1).padStart(2, '0'),
    d = (await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data;
  fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(d, 'base64'));
  L.push([d, `${n}  ${note}`]);
}

// ---------- игра ----------
await cdp('Page.navigate', { url: URL_ });
await till("document.querySelector('.mm')");
await sl(500);
await ev(`(()=>{SET.snd=0;SET.look='Male_Adult_08';NC.club=DB.clubs.findIndex(x=>x[0]===${JSON.stringify(process.env.KLUB || 'Arsenal')});NC.nm='Тест';ACT.startC()})()`);
await till("document.querySelector('.cen,.u-cen')");
const pre = `(()=>{const nx=()=>{while(!userFx())endDay()};nx();for(let i=0;i<40;i++){const f=userFx();if(f)simAuto(f);endDay()}nx();SET.intro=0;SET.spd=1;home()})()`;
const st = () => ev("MV.m?`${MV.m.clock()}′ ${MV.m.s.join(':')} ${MV.m.b.m}${MV.m.cel>0?' радость':''}`:cur().s");
// Ручные часы: время в игре идёт только по команде, поэтому медленный компьютер не портит движение. Анимации CSS живут по обычному времени.
const clock = () =>
  ev(`(()=>{let t=performance.now(),Q=[],T=[],id=1e6;window.requestAnimationFrame=f=>{Q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{Q=Q.filter(x=>x[0]!==i)};
const rs=window.setTimeout;window.setTimeout=(f,ms,...a)=>{T.push([++id,t+(ms||0),()=>f(...a)]);return id};window.clearTimeout=i=>{T=T.filter(x=>x[0]!==i)};performance.now=()=>t;
window.__step=async ms=>{t+=ms;const d=T.filter(x=>x[1]<=t);T=T.filter(x=>x[1]>t);d.forEach(x=>x[2]());const q=Q;Q=[];q.forEach(x=>x[1](t));await new Promise(r=>rs(r,0))}})()`);
const run = ms => ev(`(async()=>{for(let k=0;k<${Math.round(ms / 40)};k++)await __step(40)})()`);
if (mode === 'match') {
  await ev(pre);
  await ev('ACT.play()');
  await sl(9000); // время загрузить модели
  await clock();
  for (let i = 0; i < 8; i++) {
    await run(1200);
    await shot(await st());
  }
} else if (mode === 'gol') {
  await ev(pre);
  // сначала считаем этот же матч вслепую, чтобы узнать, когда будет гол
  const n = await ev(`(()=>{const r=RS;ACT.play();MV.paused=true;const m=MV.m;m.onGoal=null;let k=0;while(m.s[0]+m.s[1]===0&&!m.over&&k<4e5){if(m.brk)m.next();m.step(1/40);k++}MV.m=null;MV.freeV&&MV.freeV();RS=r;home();return k})()`);
  await ev(`(()=>{ACT.play();MV.paused=true})()`);
  await sl(9000);
  await clock();
  await ev(`(()=>{const m=MV.m;for(let k=0;k<${n}-200&&!m.over;k++){if(m.brk)m.next();m.step(1/40)}MV.paused=false;MV.last=performance.now()})()`);
  for (let i = 0; i < 16; i++) {
    await run(1000);
    await shot(await st());
  }
} else if (mode === 'sostav') {
  await ev("go('squad')");
  await sl(1500);
  await shot('состав');
  await ev("go('pl',{id:uc().sq.map(P).sort((a,b)=>b.o-a.o)[0].id})");
  await sl(1500);
  await shot('профиль');
} else if (mode === 'js') {
  const r = await ev(`(async()=>{${fs.readFileSync(rest[0], 'utf8')}\n})()`);
  if (r !== undefined) console.log('вернул:', JSON.stringify(r).slice(0, 2000));
  for (let i = 0; i < +(rest[1] || 1); i++) {
    await sl(+(rest[2] || 500));
    await shot(String(i + 1));
  }
} else throw new Error('Не знаю режим ' + mode);

// ---------- общий лист рисует сам браузер ----------
const cols = L.length > 4 ? 4 : 2,
  w = 640,
  h = Math.round((w * H) / W);
await cdp('Page.navigate', { url: 'about:blank' });
await sl(200);
await ev(`(()=>{window.c=document.createElement('canvas');c.width=${cols * w};c.height=${Math.ceil(L.length / cols) * (h + 26)};window.x=c.getContext('2d');x.fillStyle='#111';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='15px sans-serif'})()`);
for (let i = 0; i < L.length; i++)
  await ev(`new Promise(r=>{const i=new Image();i.onload=()=>{x.drawImage(i,${(i % cols) * w},${((i / cols) | 0) * (h + 26)},${w},${h});x.fillText(${JSON.stringify(L[i][1])},${(i % cols) * w + 6},${((i / cols) | 0) * (h + 26) + h + 18});r()};i.src='data:image/jpeg;base64,${L[i][0]}'})`);
fs.writeFileSync(path.join(OUT, 'list.jpg'), Buffer.from((await ev("c.toDataURL('image/jpeg',.86)")).split(',')[1], 'base64'));
console.log('кадров:', L.length, '→ kadry/list.jpg');
console.log(err.size ? 'ошибки страницы:\n  ' + [...err].slice(0, 12).join('\n  ') : 'ошибок страницы нет');
done = true;
ch.kill('SIGKILL');
srv.close();
await sl(300);
try {
  fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 });
} catch (e) {}
process.exit(err.size && [...err].some(e => !e.startsWith('console')) ? 1 : 0);
