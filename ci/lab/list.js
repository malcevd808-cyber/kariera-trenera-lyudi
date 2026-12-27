// opt {"size":[1280,800]}
// Листы: все причёски, бороды, лица, тона, выражения
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const p = uc().sq.map(P)[3];
OBH.stop();
const K = await OB.kit(), cv = document.createElement('canvas'), S = new TRX.ObStudio(cv, 'img/press/m/');
await S.init('img/press/env.webp', 'img/press/clips.bin');
const sheet = async (n, L, cols, W, F, yaw, q = 0.9) => {
  const bg = document.createElement('canvas'), rows = Math.ceil(L.length / cols);
  bg.width = cols * W; bg.height = rows * W;
  const x = bg.getContext('2d');
  x.fillStyle = '#2b3140'; x.fillRect(0, 0, bg.width, bg.height);
  x.font = '15px sans-serif';
  let t = performance.now(), tr = 0;
  for (const [i, [name, row, yw]] of L.entries()) {
    (CDB.ob = CDB.ob || {})[pkey(p)] = row;
    const b = Object.assign(obModel(p, obOf(p)), { seed: 1000 + i * 37 });
    const m = await S.head(K, b, 1024);
    x.drawImage(S.frame(m, F, 2 * W, 2 * W, yw ?? yaw), (i % cols) * W, ((i / cols) | 0) * W, W, W);
    tr += S.r.info.render.triangles;
    x.fillStyle = '#fff'; x.fillText(name, (i % cols) * W + 6, ((i / cols) | 0) * W + 18);
  }
  lab.log(n, L.length, 'мс на голову', Math.round((performance.now() - t) / L.length), 'треугольников', Math.round(tr / L.length));
  await lab.save(n, bg, q);
};
const H = { x: -0.18, t: 1.885, w: 0.36, h: 0.36 };
const G = ['Sports_Male_02', 'Male_Adult_12', 'Police_Male_07', 'Male_Adult_04', 'Male_Adult_08', 'Male_Adult_16'];
const run = (typeof LAB_ARG === 'string' && LAB_ARG) || 'all', on = k => run === 'all' || run.includes(k);
if (on('vol')) {
  const R = [];
  for (let h = 0; h < 23; h++) { const d = [8, 10, 11, 12, 16, 20, 22].includes(h); for (const y of [0.45, 2.5]) R.push([h + (y > 1 ? ' сзади' : ''), [d ? 8 : 2, h, d ? 0 : [2, 3, 4, 1][h % 4], 0, 0, null, { g: G[d ? 1 : h % 2 ? 0 : 3] }], y]); }
  await sheet('volosy', R, 8, 300, H, 0.45);
}
if (on('bor')) {
  const R = [];
  for (let b = 0; b < 8; b++) for (const [s, c, g] of [[2, 3, 0], [4, 1, 3], [9, 0, 1]]) R.push([b, [s, 2, c, b, 0, null, { g: G[g] }], b % 2 ? 0.1 : 0.6]);
  await sheet('borody', R, 8, 300, { x: -0.13, t: 1.78, w: 0.26, h: 0.26 }, 0.3);
}
if (on('lic')) {
  const R = ['Sports_Male_02','Sports_Male_04','Business_Male_03','Business_Male_06','Male_Adult_01','Male_Adult_02','Male_Adult_06','Male_Adult_08','Male_Adult_11','Male_Adult_20','Police_Male_06','Sports_Male_01','Police_Male_07','Male_Adult_16','Business_Male_01','Male_Adult_07','Business_Male_05','Male_Adult_04','Male_Adult_12','Sports_Male_03','Male_Adult_13','Medical_Male_01','Business_Male_02','Male_Adult_09','Male_Adult_10','Business_Male_04'].map((g, i) => [g, [[2, 3, 4, 7, 9, 3, 2][i % 7], 1, 1, 0, 0, null, { g, f: Array(20).fill(0) }]]);
  await sheet('lica', R, 7, 340, H, 0.5);
  await sheet('lica-pryamo', R, 7, 340, H, 0.0);
}
S.free();
