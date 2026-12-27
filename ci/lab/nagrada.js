// opt {"size":[1280,800]}
// Награждение: сцена целиком и крупно каждый человек в её свете
const W0 = ms => new Promise(r => setTimeout(r, ms));
{ const o = CSS && document.createElement('style'); o.textContent = ''; }
window.__cl = eval('(' + LAB_CLOCK + ')'); __cl();
G.cer = ['UCL']; G.cy = G.y; NAV = [{ s: 'cer', a: {} }]; render();
for (let i = 0; i < 600 && !(CER.S && CER.cap && CER.cm); i++) await W0(200);
CER.q = 0.75; CER.fit();
for (let i = 0; i < 14; i++) await __step(40);
for (let i = 0; i < 90; i++) await __step(50);
await lab.shot('scena');
const S = CER.S, el = S.r.domElement, sh = document.createElement('canvas'), M = S.men.filter(m => m.g.visible).slice(0, 12), V = S.c.position.constructor;
sh.width = 4 * 420; sh.height = 3 * 420;
const x = sh.getContext('2d'), cam = S.c.clone();
S.r.setPixelRatio(1); S.r.setSize(840, 840, false);
lab.log('людей', S.men.length, 'вспышка', S.flash, 'свет', S.key.intensity, S.kf.intensity);
for (const [i, m] of M.entries()) {
  const g = m.g; for (const o of S.men) o.g.visible = o === m;
  const hb = m.bones ? m.bones.find(b => /Head$/.test(b.name)) : null, h = new V();
  let b = hb; if (!b) g.traverse(o => { if (o.isBone && /Head$/.test(o.name)) b = o; });
  b.getWorldPosition(h); const a = g.rotation.y + (i % 2 ? 0.5 : -0.4);
  cam.fov = 32; cam.aspect = 1; cam.near = 0.1; cam.updateProjectionMatrix();
  cam.position.set(h.x + Math.sin(a) * 1.6, h.y, h.z + Math.cos(a) * 1.6); cam.lookAt(h.x, h.y - 0.1, h.z); cam.updateMatrixWorld(true);
  S.r.render(S.s, cam); x.drawImage(el, (i % 4) * 420, ((i / 4) | 0) * 420, 420, 420);
}
await lab.save('krupno', sh, 0.9);
