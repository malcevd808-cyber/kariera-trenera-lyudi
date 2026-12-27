// node ci/lab.mjs сцена.js папка: открывает игру и выполняет код сцены. В коде есть:
//   lab.save(имя, холст|dataURL), lab.shot(имя) снимок страницы, lab.log(текст). PAGE: ?raw=1 пустая страница с библиотекой
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const [file, OUT, ARG = ''] = process.argv.slice(2),
  WWW = path.resolve('game/dist'),
  src = fs.readFileSync(file, 'utf8'),
  opt = JSON.parse((src.match(/^\/\/ opt (.*)$/m) || [])[1] || '{}'),
  [W, H] = opt.size || [1280, 800],
  sl = ms => new Promise(r => setTimeout(r, ms)),
  T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => {
  const f = path.normalize(path.join(WWW, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return a.writeHead(404).end();
  a.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(a);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'prof-')),
  ch = spawn('google-chrome', ['--headless', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-pipe', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--no-first-run', '--user-data-dir=' + prof, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let id = 0,
  buf = [],
  sid,
  fail = 0,
  n = 0;
const wait = new Map(),
  err = new Set();
const onmsg = async m => {
  if (m.id && wait.has(m.id)) {
    const [ok, no] = wait.get(m.id);
    wait.delete(m.id);
    m.error ? no(new Error(m.error.message)) : ok(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    const e = m.params.exceptionDetails;
    err.add((e.exception?.description || e.text).slice(0, 700));
  } else if (m.method === 'Runtime.consoleAPICalled') {
    const s = m.params.args.map(a => a.value ?? a.description).join(' ');
    if (/error|warning/.test(m.params.type)) err.add('console: ' + s.slice(0, 600));
    else console.log('  ' + s.slice(0, 1500));
  } else if (m.method === 'Runtime.bindingCalled') {
    const p = JSON.parse(m.params.payload);
    if (p.d) fs.writeFileSync(path.join(OUT, p.n), Buffer.from(p.d.split(',')[1], 'base64'));
    else {
      const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      fs.writeFileSync(path.join(OUT, p.n + '.jpg'), Buffer.from(r.data, 'base64'));
    }
    await ev(`lab.ok(${p.k})`);
  }
};
ch.stdio[4].on('data', d => {
  let i;
  while ((i = d.indexOf(0)) >= 0) {
    buf.push(d.subarray(0, i));
    const m = JSON.parse(Buffer.concat(buf).toString('utf8'));
    buf = [];
    d = d.subarray(i + 1);
    onmsg(m).catch(e => console.log('lab', e.message));
  }
  if (d.length) buf.push(d);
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
await cdp('Runtime.addBinding', { name: '__lab' });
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
try {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/index.html` });
  await till("document.querySelector('.mm')");
  await sl(300);
  if (!opt.raw) {
    await ev(`(()=>{SET.snd=0;SET.hn=0;SET.look='Male_Adult_08';NC.club=DB.clubs.findIndex(x=>x[0]===${JSON.stringify(opt.club || 'Manchester United')});NC.nm='Тест';ACT.startC()})()`);
    await till("document.querySelector('.cen,.u-cen')");
  }
  await ev(`window.lab={k:0,w:{},ok(k){this.w[k]();delete this.w[k]},go(o){return new Promise(r=>{o.k=++this.k;this.w[o.k]=r;__lab(JSON.stringify(o))})},
save(n,c,q=.9){return this.go({n:n+(/png$/.test(n)?'':'.jpg'),d:typeof c==='string'?c:c.toDataURL(/png$/.test(n)?'image/png':'image/jpeg',q)})},shot(n){return this.go({n})},log(...a){console.log(...a.map(x=>typeof x==='string'?x:JSON.stringify(x)))},W:ms=>new Promise(r=>setTimeout(r,ms))}`);
  // ручные часы те же, что в tests/pole3.py
  const clk = (fs.readFileSync('tests/pole3.py', 'utf8').match(/CLK = """([\s\S]*?)"""/) || [])[1];
  if (clk) await ev(`lab.clk=${clk}`);
  const clk0 = (fs.readFileSync('tests/lib.py', 'utf8').match(/CLOCK = """([\s\S]*?)"""/) || [])[1] || '';
  await ev(`(async()=>{const LAB_ARG=${JSON.stringify(ARG)},LAB_CLOCK=${JSON.stringify(clk0)};${src}\n})()`);
} catch (e) {
  console.log('ОШИБКА', e.message.slice(0, 1500));
  fail = 1;
}
console.log(err.size ? 'ошибки страницы:\n  ' + [...err].slice(0, 14).join('\n  ') : 'ошибок страницы нет');
ch.kill('SIGKILL');
srv.close();
process.exit(fail);
