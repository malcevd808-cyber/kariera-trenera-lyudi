// opt {"size":[1280,800]}
// Проба Л0 в раздевалке и рядом: те же три человека крупно, потом сотрудники
const L = [
  [2, 2, 3, 4, 0, null, { g: 'Sports_Male_02', ec: 3 }],
  [9, 8, 0, 1, 1, null, { g: 'Male_Adult_12' }],
  [3, 15, 8, 1, 0, null, { g: 'Police_Male_07', rc: 2.2, ec: 1 }],
];
const sq = uc().sq.map(P).filter(p => !inj(p) && p.pos[0] !== 'GK').sort((a, b) => b.o - a.o).slice(0, 3);
sq.forEach((p, i) => ((CDB.ob = CDB.ob || {})[pkey(p)] = L[i]));
SET.bzh = 1;
go('bz');
for (let i = 0; i < 600 && !(BZ.S && document.querySelector('#pr3 canvas')); i++) await lab.W(200);
await lab.W(2500);
await lab.shot('komnata');
const S = BZ.S;
cancelAnimationFrame(BZ.raf);
const V = S.c.position.constructor, el = S.r.domElement, sh = document.createElement('canvas');
const M = S.men;
sh.width = 4 * 420; sh.height = Math.ceil(M.length / 4) * 420;
const x = sh.getContext('2d'), cam = S.c.clone();
S.r.setPixelRatio(1);
S.r.setSize(840, 840, false);
for (const [i, m] of M.entries()) {
  const h = new V(), q = m.bone.Bip01_Head.quaternion.clone(), f = new V();
  m.g.visible = true;
  m.g.updateMatrixWorld(true);
  m.bone.Bip01_Head.getWorldPosition(h);
  m.bone.Bip01_Head.getWorldQuaternion(q);
  f.set(0, 1, 0).applyQuaternion(q);
  f.y = 0; f.normalize();
  const s = i % 2 ? 0.5 : -0.35, a = new V(f.x * Math.cos(s) + f.z * Math.sin(s), 0, f.z * Math.cos(s) - f.x * Math.sin(s));
  h.y += 0.03;
  cam.fov = 26; cam.aspect = 1; cam.near = 0.05; cam.updateProjectionMatrix();
  cam.position.copy(h).addScaledVector(a, 1.15);
  cam.position.y += 0.03;
  cam.lookAt(h);
  cam.updateMatrixWorld(true);
  S.r.render(S.s, cam);
  x.drawImage(el, (i % 4) * 420, ((i / 4) | 0) * 420, 420, 420);
}
lab.log('людей', M.length, 'вызовов', S.r.info.render.calls, 'треугольников', S.r.info.render.triangles);
await lab.save('krupno', sh, 0.9);
