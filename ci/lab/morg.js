// opt {"size":[1280,800]}
// моргание и взгляд на крупном плане: кадры подряд
const nx = () => { while (!userFx()) endDay(); }; nx(); SET.intro = 0; SET.spd = 1; home(); const f0 = userFx();
const KP = {}, mn = POLE3.man; POLE3.man = function (S, k, p, ...a) { KP[k] = p.id; return mn.call(this, S, k, p, ...a); };
RS = 5; SET.m3 = 1; SET.p3 = 1; SET.cam = 'tv'; POLE3.err = POLE3.slow = POLE3.q = 0; MV.done = 0; MV.ov = 0; lab.clk(); MV.start(f0); await __ready(); await __run(3000);
const S = POLE3.S, V = S.c.position.constructor, HB = S.K.bones.indexOf('Bip01_Head'), L = ['Bruno', 'Yoro', 'Baleba', 'Ligt'].map(n => S.figs.find(f => f.on && KP[f.k] && P(KP[f.k]) && P(KP[f.k]).n.includes(n))).filter(Boolean);
const F = (L.length > 1 ? L : S.figs.filter(f => f.on && f.hd)).slice(0, 3), Z = 330, C = 6, sh = document.createElement('canvas'); sh.width = Z * C; sh.height = Z * F.length; const x = sh.getContext('2d'); S.r.setPixelRatio(1); S.size(660, 660);
for (const [i, f] of F.entries()) { await f.hd.K.big(S, f, f.hd); for (const g of S.figs) g.on = g === f;
  const h = new V(f.wp[HB * 3], f.wp[HB * 3 + 1] + 0.06, f.wp[HB * 3 + 2]), c = S.c; c.fov = 16; c.aspect = 1; c.near = 0.1; c.position.set(h.x + Math.sin(f.yaw) * 1.5, h.y, h.z + Math.cos(f.yaw) * 1.5); c.lookAt(h); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  S.render(0.01); S.render(0.01); const e = f.hd.e; 
  for (let j = 0; j < C; j++) { const b = [0, 0.045, 0.085, 0.13, 0, 0][j]; if (j < 4) e.b = S.time - b + (j ? 0 : 9); else { e.b = S.time + 9; e.s = S.time + 9; e.x = j === 4 ? 0.14 : -0.14; e.y = 0; for (let q = 0; q < 14; q++) S.render(0.001); } S.render(0.001); x.drawImage(S.r.domElement, j * Z, i * Z, Z, Z); }
  for (const g of S.figs) g.on = true; }
await lab.save('morg', sh, 0.92);
