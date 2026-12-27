// opt {"size":[1280,800]}
// Лист кадров одной сцены: ARG award, press, sign, office или gala
const T0 = window.setTimeout.bind(window), W = ms => new Promise(r => T0(r, ms));
window.__cl = eval('(' + LAB_CLOCK + ')');
__cl();
const X = {
  award: [() => { G.cer = ['UCL']; G.cy = G.y; NAV = [{ s: 'cer', a: {} }]; render(); }, () => CER.S && CER.cap && CER.cm, () => CER, 23],
  press: [() => { prS(); ACT.prNew(); }, () => PRS.S && PRS.me && PRS.intro, () => PRS, 24, () => { if (PRS.ans) ACT.prA(0); else if (PRS.nx) ACT.prN(); }],
  sign: [() => { const c = uc(); c.tb = 3e8; const p = G.pl.filter(p => p && p.c != null && p.c !== c.i && !p.loan && p.o >= 86)[1], w = wantOf(p); finishBuy({ p: p.id, deal: { fee: 7e7 }, log: [] }, { w: w.w, y: w.y, role: w.role, b: 2e5 }); dlNow(); }, () => SGN.S && SGN.d && SGN.S.t > 0, () => SGN, 17],
  office: [() => { G.pr = null; const p = uc().sq.map(P).filter(p => !p.loan).sort((a, b) => b.o - a.o)[1]; G.offers = [{ id: ++G.mid, p: p.id, f: G.clubs.find(c => c.n === 'Chelsea').i, fee: 95e6, mx: 1.3e8, t: 'buy', d: G.d, x: G.d + 7, pt: 2 }]; kbS().q = [{ k: 'bid', o: G.mid, p: p.id }]; kbGo(); }, () => KAB.S && KAB.cm && KAB.intro, () => KAB, 26, () => { if (KAB.ans) ACT.kbA(1); else if (KAB.nx) ACT.kbN(); }],
  gala: [async () => { while (G.d < D(G.y + 1, 7, 3) && !G.u.sacked && G.gal == null) { const f = userFx(); if (f) simAuto(f); endDay(); G.cer = null; } lab.log('вечер', G.gal); GAL.on = () => true; home(); stopWhy(); }, () => GAL.S && GAL.S.men && GAL.S.men.length > 3, () => GAL, 40],
}[LAB_ARG];
await X[0]();
let ok = 0;
for (let i = 0; i < 500 && !ok; i++) { await __step(5); ok = X[1](); await W(60); }
lab.log(LAB_ARG, ok ? 'готово' : 'не дождались');
if (!ok) return;
const O = X[2]();
O.fit = () => {};
const S = O.S, w = 480, h = 300, n = 16, sh = document.createElement('canvas'), x = sh.getContext('2d');
S.size(960, 600); sh.width = w * 4; sh.height = h * (n / 4);
for (let i = 0; i < 14; i++) await __step(40);
const draw = S.r.render.bind(S.r); let on = 0, tri = 0;
S.r.render = (a, b) => { if (on) { draw(a, b); tri = Math.max(tri, S.r.info.render.triangles); } };
const m = Math.floor(X[3] * 10), st = Math.floor(m / n);
for (let i = 0, k = 0; i < m && k < n && O.S; i++) {
  await __step(50); on = i % st === st >> 1; await __step(50);
  if (X[4] && i % 10 === 9) X[4]();
  if (on) { if (O.S) x.drawImage(S.r.domElement, (k % 4) * w, ((k / 4) | 0) * h, w, h); k++; on = 0; }
}
lab.log('людей', (S.men || S.L || []).length, 'треугольников', tri);
await lab.save(LAB_ARG, sh, 0.9);
