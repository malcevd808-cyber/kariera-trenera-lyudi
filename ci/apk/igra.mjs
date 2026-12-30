// Играет в APK на эмуляторе: старт карьеры, портреты, 3D-матч, кнопка «Назад», сохранение после закрытия
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const O = process.argv[2], PK = 'kariera.trenera.proba', W = ms => new Promise(r => setTimeout(r, ms)), sh = c => execSync('adb ' + c, { maxBuffer: 1 << 26 });
let bad = 0;
const T0 = Date.now(), need = (ok, t) => { console.log(ok ? 'есть   ' : 'НЕТ    ', Math.round((Date.now() - T0) / 1000) + ' с', t); if (!ok) bad = 1; };
const shot = n => fs.writeFileSync(`${O}/${n}.png`, sh('exec-out screencap -p'));
async function open() {
  sh(`shell am start -W -n ${PK}/.Main`);
  for (let i = 0; i < 60; i++) {
    await W(2000);
    try {
      const pid = sh(`shell pidof ${PK}`).toString().trim();
      sh(`forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
      const L = await (await fetch('http://127.0.0.1:9222/json')).json(), p = L.find(x => x.type === 'page');
      if (p) return await link(p.webSocketDebuggerUrl);
    } catch (e) {}
  }
  throw new Error('окно игры не открылось');
}
async function link(u) {
  const s = new WebSocket(u), M = new Map(), err = [];
  let id = 0;
  await new Promise((r, j) => { s.onopen = r; s.onerror = () => j(new Error('ws')); });
  s.onmessage = m => {
    const d = JSON.parse(m.data);
    if (M.has(d.id)) { M.get(d.id)(d); M.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') err.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300));
  };
  const go = (method, params = {}) => new Promise((r, j) => { const n = ++id, t = setTimeout(() => j(new Error('нет ответа 240 с: ' + (params.expression || method).slice(0, 80))), 240000); M.set(n, d => { clearTimeout(t); r(d); }); s.send(JSON.stringify({ id, method, params })); });
  await go('Runtime.enable');
  const ev = async x => { const r = await go('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const until = async (x, n = 90) => { for (let i = 0; i < n; i++) { if (await ev(`!!(${x})`)) return true; await W(1000); } return false; };
  const gc = () => go('HeapProfiler.collectGarbage').catch(() => 0);
  return { ev, until, err, gc, close: () => s.close() };
}
let g = await open();
need(await g.until("document.querySelector('.mm')", 120), 'игра открылась');
await W(3000); shot('1-menyu');
console.log('браузер', await g.ev('navigator.userAgent'), 'окно', await g.ev('innerWidth+"x"+innerHeight+" x"+devicePixelRatio'), 'память', await g.ev('navigator.deviceMemory'));
await g.ev("SET.snd=0;SET.hn=0;SET.look='Male_Adult_08';NC.club=DB.clubs.findIndex(x=>x[0]==='Manchester United');NC.nm='Тест';void ACT.startC()");
need(await g.until("document.querySelector('.cen,.u-cen')", 120), 'карьера началась');
await W(12000); shot('2-centr');
if (!process.env.MATCH) {
await g.ev("void go('squad')"); await W(25000); shot('3-sostav');
await g.ev("(()=>{const p=uc().sq.map(P).sort((a,b)=>b.o-a.o)[2];go('pl',{id:p.id})})()").catch(e => console.log('карточка', e.message)); await W(20000); shot('4-igrok');
need(await g.ev("Object.keys(BUI).length>5"), 'портреты нарисованы ' + (await g.ev('Object.keys(BUI).length')));
}
await g.ev(fs.readFileSync(new URL('./zamer.js', import.meta.url), 'utf8') + ';0');
await g.ev('ZAMER().then(()=>1)');
await g.ev("(async()=>{home();while(!userFx())endDay();SET.intro=0;SET.m3=SET.p3=1;SET.cam='tv';SET.spd=1;POLE3.err=POLE3.slow=POLE3.q=0;MV.done=MV.ov=0;MV.start(userFx())})()");
// перерыв не нужен: ждём, пока медленный эмулятор дорисует 3D. ZAMER ставит секундомер и не даёт игре уйти в плоский вид, пока 3D грузится
await g.ev("Object.defineProperty(MV.m,'need',{get:()=>null,set(){}})").catch(e => console.log('need', e.message));
// правила игры настоящие: если 3D не успеет, она сама уйдёт в плоский вид, и проверка это покажет
let m3 = false, z1 = 0, vy = 0;
for (let i = 0; i < 90 && !m3; i++) {
  await W(3000);
  const x = await g.ev("JSON.stringify({готово:POLE3.ready,шагов:POLE3.dn,ошибка:POLE3.err||0,медленно:POLE3.slow||0,почему:POLE3.why||'',кадр:POLE3.S&&POLE3.S.r?POLE3.S.r.info.render.frame:-1,вид:MV.v&&MV.v.constructor.name,заставка:document.querySelector('.p3-load')?1:0,выход:POLE3.lu?+POLE3.lu.T.toFixed(1):-1,минута:MV.m&&MV.m.t})").catch(e => e.message);
  if (i % 4 === 0) console.log(Math.round((Date.now() - T0) / 1000) + ' с', x);
  if (/"вид":"Flat"/.test(x)) { console.log('ушла в плоский вид', x); shot('5-ploskiy'); break; }
  if (/"готово":0/.test(x) && +(/"шагов":(\d+)/.exec(x) || [])[1] > 9 && !z1++) shot('4-zastavka');
  if (+(/"выход":([\d.]+)/.exec(x) || [])[1] > 0.6 && vy < 4) shot('5-vyhod-' + ++vy);
  m3 = /"кадр":(\d+)/.test(x) && +RegExp.$1 > 12 && (vy >= 3 || !/"выход":\d/.test(x));
}
need(vy, 'выход команд показан в 3D');
need(m3, '3D-матч идёт');
await W(20000); shot('6-match'); await W(20000); shot('7-match');
await g.gc();
if (m3) console.log('загрузка 3D-матча, мс', await g.ev('Math.round(window.__rd-window.__t0)'), 'память JS, МБ', await g.ev('Math.round(performance.memory.usedJSHeapSize/1e6)'), 'картинок и сеток', await g.ev('JSON.stringify(POLE3.S.r.info.memory)'));
if (m3) console.log('программ', await g.ev('window.__pr'), 'по шагам, мс', await g.ev('Object.entries(window.__A1).sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>k+" "+Math.round(v[0])+"×"+v[1]).join(" | ")'));
if (m3) console.log(String(sh(`shell dumpsys meminfo ${PK}`) || '').split('\n').filter(x => /TOTAL PSS|Graphics:|GL mtrack|Native Heap:/.test(x)).join(' | '), '|', String(sh('shell dumpsys meminfo') || '').split('\n').filter(x => /webview.*(sandbox|Sandbox)|kariera/.test(x)).slice(0, 4).join(' | '));
if (m3) console.log('кадр', await g.ev('POLE3.S?JSON.stringify([POLE3.S.r.info.render.calls,POLE3.S.r.info.render.triangles,POLE3.S.figs.length]):"плоский вид"'));
await g.ev('MV.done=1;home();void saveGame()').catch(e => console.log(e.message)); await W(4000);
sh('shell input keyevent 4'); await W(2500); shot('8-nazad');
need(await g.ev("!!document.querySelector('#app')"), 'кнопка «Назад» не роняет игру');
need(!g.err.length, 'ошибок скриптов нет ' + g.err.slice(0, 4).join('\n')); g.close();
sh(`shell am force-stop ${PK}`); await W(2000);
g = await open(); need(await g.until("document.querySelector('.mm')", 120), 'после закрытия игра открылась снова');
await W(3000); need(await g.ev("!!document.querySelector('[data-a^=\"load:\"]')"), 'карьера сохранилась'); shot('9-snova'); g.close();
process.exit(bad);
