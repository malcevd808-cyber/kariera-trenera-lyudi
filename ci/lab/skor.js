// opt {"size":[1280,800]}
// Из чего складывается время маленького портрета
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
OBH.stop();
const T0 = performance.now(), K = await OB.kit();
lab.log('kit', Math.round(performance.now() - T0));
let t = performance.now();
const S = new TRX.ObStudio(document.createElement('canvas'), 'img/press/m/');
await S.init('img/press/env.webp', 'img/press/clips.bin');
lab.log('студия', Math.round(performance.now() - t));
const L = uc().sq.map(P).slice(0, 14), gl = S.r.getContext(), px = new Uint8Array(4);
const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
{ const q = L[5], b = obModel(q, obOf(q)); t = performance.now(); const m = await S.head(K, b, 512), R = await S.rig; lab.log('первая голова', Math.round(performance.now() - t));
  const G = (n, f) => { t = performance.now(); f(); S.frame(m, BUH, 320, 320, 0.14); sync(); lab.log(n, Math.round(performance.now() - t)); };
  S.r.shadowMap.enabled = false;
  G('первый кадр: кожа', () => (R.s.visible = false)); G('ещё раз', () => {}); G('волосы', () => (R.s.visible = true)); G('ещё раз', () => {});
  S.r.shadowMap.enabled = true; R.x.material.needsUpdate = R.s.material.needsUpdate = true; G('с тенями', () => {}); G('ещё раз', () => {}); }
for (const p of L) {
  const b = obModel(p, obOf(p));
  t = performance.now();
  const m = await S.head(K, b, 512), a = performance.now();
  S.frame(m, BUH, 320, 320, 0.14); const r = performance.now(); sync();
  const e = performance.now();
  lab.log(sn(p), 'hs' + b.hs, 'bd' + b.bd, 'голова', Math.round(a - t), 'рисую', Math.round(r - a), 'готово', Math.round(e - r), 'тр', S.r.info.render.triangles);
}
const p = L[3], b = obModel(p, obOf(p)), m = await S.head(K, b, 512);
const T = (n, f) => { f(); sync(); const q = performance.now(); for (let i = 0; i < 4; i++) { f(); sync(); } lab.log(n, Math.round((performance.now() - q) / 4)); };
const F = () => S.frame(m, BUH, 320, 320, 0.14), rig = await S.rig;
T('кадр 320', F);
T('кадр 256', () => S.frame(m, BUH, 256, 256, 0.14)); T('кадр 320', F);
rig.s.visible = false; T('без волос', F); rig.s.visible = true;
rig.x.visible = false; T('без головы', F); rig.x.visible = true;
S.r.shadowMap.enabled = false; rig.x.material.needsUpdate = rig.s.material.needsUpdate = true; T('без теней', F);
S.r.shadowMap.enabled = true; rig.x.material.needsUpdate = rig.s.material.needsUpdate = true; T('с тенями', F);
S.key.shadow.autoUpdate = false; T('тень не обновляется', F);

const env = S.s.environment, I = env && S.s.environmentIntensity;
S.s.environment = null; rig.x.material.needsUpdate = rig.s.material.needsUpdate = true; T('без отражений', F);
S.s.environment = env; rig.x.material.needsUpdate = rig.s.material.needsUpdate = true; T('обычный', F);
rig.s.material.alphaToCoverage = false; rig.s.material.needsUpdate = true; T('без сглаживания прядей', F);
rig.s.material.alphaToCoverage = true; rig.s.material.needsUpdate = true;
rig.x.visible = false; const D0 = rig.s.geometry.index.count; T('только волосы', F); rig.s.geometry.setDrawRange(0, D0 / 2); T('половина волос', F);
