// opt {"size":[1280,800]}
// Где время при заполнении списка: каждый шаг отдельно
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const A = G.clubs.flatMap(c => c.sq).map(P).filter(p => !uc().sq.includes(p.id) && !BUI[OBH.id(p, 's')]).sort((a, b) => b.o - a.o).slice(20, 32);
{ const p = P(uc().sq[0]); for (const hs of [1, 8]) await OBH.draw('obs:proba', obModel(p, { ...obOf(p), hs }), 's'); }
const R = {}, wrap = (o, k, n) => { const f = o[k]; o[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), e = () => { const q = (R[n] = R[n] || [0, 0]); q[0] += performance.now() - t; q[1]++; }; if (r && r.then) return r.then(x => (e(), x)); e(); return r; }; };
const S = await OBH.studio();
wrap(S, 'head', 'S.head'); wrap(S, 'frame', 'S.frame'); wrap(OBH, 'one', 'one'); wrap(OBH, 'disk', 'disk');
const tb = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (f, ...a) { const t = performance.now(); return tb.call(this, b => { const q = (R.toBlob = R.toBlob || [0, 0]); q[0] += performance.now() - t; q[1]++; f(b); }, ...a); };
const di = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (...a) { const t = performance.now(), r = di.apply(this, a), q = (R.drawImage = R.drawImage || [0, 0]); q[0] += performance.now() - t; q[1]++; return r; };
const gi = CanvasRenderingContext2D.prototype.getImageData; CanvasRenderingContext2D.prototype.getImageData = function (...a) { const t = performance.now(), r = gi.apply(this, a), q = (R.getImageData = R.getImageData || [0, 0]); q[0] += performance.now() - t; q[1]++; return r; };
const d = document.createElement('div');
d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#16222a';
d.innerHTML = A.map(p => `<img style="width:104px;height:104px" ${bustLazy(p, 's', { c: C(p.c), w: 76 })}>`).join('');
document.body.append(d);
const t = performance.now(); mountKl();
const I = [...d.children];
while (performance.now() - t < 40000 && !I.every(e => /^blob:/.test(e.src))) await lab.W(5);
lab.log('12 портретов', Math.round(performance.now() - t));
for (const k in R) lab.log(k, 'раз', R[k][1], 'мс', Math.round(R[k][0]));
await lab.shot('spisok');
