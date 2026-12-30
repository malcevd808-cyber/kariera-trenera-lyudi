// opt {"size":[1280,800]}
// 21 игрок в матче крупно: ARG 1, 2 состав
const N = { 1: 'Lammens,Dalot,Ligt,Lisandro,Shaw,Mainoo,Bruno,Mbeumo,Cunha,Amad,Šeško', 2: 'Lammens,Dorgu,Maguire,Yoro,Heaven,Mount,Andrey,Tielemans,Baleba,Zirkzee,Lacey' }[LAB_ARG || 1].split(',');
const nx = () => { while (!userFx()) endDay(); };
nx(); SET.intro = 0; SET.spd = 1; home();
const f0 = userFx(), sq = uc().sq.map(P), ids = N.map(n => { const p = sq.find(q => q.n.includes(n)); if (!p) lab.log('нет', n); p.inj = 0; p.f = p.fit = 100; return p.id; });
const t0 = tacOf; tacOf = ci => ci === G.u.club ? { ...G.u.tac, xi: ids.slice() } : t0(ci);
const KP = {}, mn = POLE3.man; POLE3.man = function (S, k, p, ...a) { KP[k] = p.id; return mn.call(this, S, k, p, ...a); };
lab.clk();
RS = 5; SET.m3 = 1; SET.p3 = 1; SET.cam = 'tv'; POLE3.err = POLE3.slow = POLE3.q = 0; MV.done = 0; MV.ov = 0;
MV.start(f0); Object.defineProperty(MV.m, 'need', { get: () => null, set() {} });
lab.log('готово', await __ready(), POLE3.why || '', JSON.stringify(MV.m.T.map(t => t.xi.length)));
await __run(5000); await lab.shot('tv' + LAB_ARG);
const S = POLE3.S; lab.log('кадр', S.r.info.render.calls, S.r.info.render.triangles);
const V = S.c.position.constructor, el = S.r.domElement, sh = document.createElement('canvas'), Z = 480;
const sd = f0.h === G.u.club ? 0 : 1, F = ids.map((id, i) => S.figs.find(f => KP[f.k] === id)).filter(Boolean); lab.log('на поле', F.length, '');
sh.width = 4 * Z; sh.height = Math.ceil(F.length / 4) * Z; const x = sh.getContext('2d'), cam = S.c.clone(); S.r.setPixelRatio(1); S.r.setSize(960, 960, false);
const HB = S.K.bones.indexOf('Bip01_Head');
for (const [i, f] of F.entries()) {
  for (const g of S.figs) g.show(g === f);
  f.lod(0);
  const h = new V(f.wp[HB * 3], f.wp[HB * 3 + 1] + 0.05, f.wp[HB * 3 + 2]), a = f.yaw + (i % 2 ? 0.45 : -0.35);
  cam.fov = 26; cam.aspect = 1; cam.near = 0.1; cam.updateProjectionMatrix();
  cam.position.set(h.x + Math.sin(a) * 1.5, h.y + 0.02, h.z + Math.cos(a) * 1.5); cam.lookAt(h); cam.updateMatrixWorld(true);
  S.r.render(S.s, cam);
  x.drawImage(el, (i % 4) * Z, ((i / 4) | 0) * Z, Z, Z);
  x.fillStyle = '#fff'; x.font = '20px sans-serif'; x.fillText(P(KP[f.k]).n, (i % 4) * Z + 8, ((i / 4) | 0) * Z + 24);
}
await lab.save('kr' + LAB_ARG, sh, 0.9);
