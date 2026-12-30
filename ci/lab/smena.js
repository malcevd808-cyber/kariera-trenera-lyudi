// opt {"size":[1280,800]}
// смена лёгкой головы на подробную на пороге: слева лёгкая, справа подробная, тот же кадр
const nx = () => { while (!userFx()) endDay(); }; nx(); SET.intro = 0; SET.spd = 1; home(); const f0 = userFx();
const KP = {}, mn = POLE3.man; POLE3.man = function (S, k, p, ...a) { KP[k] = p.id; return mn.call(this, S, k, p, ...a); };
const sq = uc().sq.map(P), ids = 'Lammens,Dorgu,Dalot,Yoro,Heaven,Ligt,Bruno,Rashford,Baleba,Zirkzee,Mbeumo'.split(',').map(n => { const p = sq.find(q => q.n.includes(n)); p.inj = 0; p.f = p.fit = 100; return p.id; });
const t0 = tacOf; tacOf = ci => ci === G.u.club ? { ...G.u.tac, xi: ids.slice() } : t0(ci);
RS = 5; SET.m3 = 1; SET.p3 = 1; SET.cam = 'tv'; POLE3.err = POLE3.slow = POLE3.q = 0; MV.done = 0; MV.ov = 0; lab.clk(); MV.start(f0); await __ready(); await __run(3000);
const S = POLE3.S, V = S.c.position.constructor, HB = S.K.bones.indexOf('Bip01_Head'), F = ids.slice(1).map(id => S.figs.find(f => KP[f.k] === id)).filter(Boolean);
const Z = 300, sh = document.createElement('canvas'); sh.width = Z * 6; sh.height = Z * 4; const x = sh.getContext('2d'); S.r.setPixelRatio(1); S.size(1280, 720);
for (const [i, f] of F.entries()) { await f.hd.K.big(S, f, f.hd); for (const g of S.figs) g.on = g === f;
  const c = S.c, foc = 1 / Math.tan((30 * Math.PI) / 360), d = (1.8 * foc / 2 * 720) / 382; c.fov = 30; c.aspect = 16 / 9; c.near = 0.3; c.position.set(f.x + Math.sin(f.yaw + 0.3) * d, 1.5, f.z + Math.cos(f.yaw + 0.3) * d); c.lookAt(f.x, 1.2, f.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  S.render(0.01); S.render(0.01); const on = f.hd.on; f.hd.go = 0; S.render(0.001);
  const h = new V(f.wp[HB * 3], f.wp[HB * 3 + 1] + 0.05, f.wp[HB * 3 + 2]).project(c), X = (h.x + 1) / 2 * 1280 - 50, Y = (1 - h.y) / 2 * 720 - 50, q = i % 3 * 2 * Z, w = ((i / 3) | 0) * Z; x.imageSmoothingEnabled = false;
  x.drawImage(S.r.domElement, X, Y, 100, 100, q, w, Z, Z); f.hd.go = 1; S.render(0.001); x.drawImage(S.r.domElement, X, Y, 100, 100, q + Z, w, Z, Z); if (!on) lab.log('не включилась', i); for (const g of S.figs) g.on = true; }
await lab.save('skach', sh, 0.95);
