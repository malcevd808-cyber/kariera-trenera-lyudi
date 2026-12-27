// opt {"size":[1280,800]}
// Проба Л0 в матче: телекамера, крупно те же люди, потом соседи и судьи
const L = [
  [2, 2, 3, 4, 0, null, { g: 'Sports_Male_02', ec: 3 }],
  [9, 8, 0, 1, 1, null, { g: 'Male_Adult_12' }],
  [3, 15, 8, 1, 0, null, { g: 'Police_Male_07', rc: 2.2, ec: 1 }],
];
const nx = () => { while (!userFx()) endDay(); };
nx();
SET.intro = 0; SET.spd = 1; home();
const f0 = userFx(), sq = uc().sq.map(P).filter(p => !inj(p) && p.pos[0] !== 'GK').sort((a, b) => b.o - a.o).slice(0, 3);
sq.forEach((p, i) => ((CDB.ob = CDB.ob || {})[pkey(p)] = L[i]));
lab.clk();
RS = 5; SET.m3 = 1; SET.p3 = 1; SET.cam = 'tv'; POLE3.err = POLE3.slow = POLE3.q = 0; MV.done = 0; MV.ov = 0;
MV.start(f0);
Object.defineProperty(MV.m, 'need', { get: () => null, set() {} });
lab.log('готово', await __ready(), POLE3.why || '');
const W = ms => new Promise(r => __rs(r, ms));
await __run(5000);
await lab.shot('tv');
const S = POLE3.S;
lab.log('кадр', S.r.info.render.calls, S.r.info.render.triangles, 'фигур', S.figs.length);
{ const V_ = S.figs.filter(f => f.me.visible), T_ = n => Math.round(S.figs.reduce((a, f) => a + f.m.L[n][1] / 3, 0) / S.figs.length); lab.log('на экране', V_.length, 'вблизи', V_.filter(f => f.ld === 0).length, 'теней', S.shA, 'в среднем вблизи/вдали/тень', T_(0), T_(1), T_(2)); }
const V = S.c.position.constructor, el = S.r.domElement, sh = document.createElement('canvas');
const ids = sq.map(p => p.id), F = S.figs.slice().sort((a, b) => (ids.includes(b.pid) ? 1 : 0) - (ids.includes(a.pid) ? 1 : 0)).slice(0, 16);
sh.width = 4 * 420; sh.height = 4 * 420;
const x = sh.getContext('2d'), cam = S.c.clone(), w0 = el.width, h0 = el.height;
S.r.setPixelRatio(1);
S.r.setSize(840, 840, false);
const HB = S.K.bones.indexOf('Bip01_Head');
for (const [i, f] of F.entries()) {
  for (const g of S.figs) g.show(g === f);
  f.lod(0);
  const h = new V(f.wp[HB * 3], f.wp[HB * 3 + 1] + 0.05, f.wp[HB * 3 + 2]), a = f.yaw + (i % 2 ? 0.5 : -0.4);
  cam.fov = 30; cam.aspect = 1; cam.near = 0.1; cam.updateProjectionMatrix();
  cam.position.set(h.x + Math.sin(a) * 1.5, h.y + 0.05, h.z + Math.cos(a) * 1.5);
  cam.lookAt(h);
  cam.updateMatrixWorld(true);
  S.r.render(S.s, cam);
  x.drawImage(el, (i % 4) * 420, ((i / 4) | 0) * 420, 420, 420);
}
await lab.save('krupno', sh, 0.9);
// тот же план, что крупная телекамера: пояс, 6 метров
for (const [i, f] of F.slice(0, 3).entries()) {
  for (const g of S.figs) g.show(true);
  const h = new V(f.wp[HB * 3], f.wp[HB * 3 + 1] - 0.35, f.wp[HB * 3 + 2]), a = f.yaw + 0.5;
  S.r.setSize(1280, 800, false);
  cam.fov = 18; cam.aspect = 1.6; cam.updateProjectionMatrix();
  cam.position.set(h.x + Math.sin(a) * 6, h.y + 0.4, h.z + Math.cos(a) * 6);
  cam.lookAt(h);
  cam.updateMatrixWorld(true);
  S.r.render(S.s, cam);
  await lab.save('plan' + i, el, 0.9);
}
