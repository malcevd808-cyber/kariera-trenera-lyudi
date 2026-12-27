// opt {"size":[1280,800]}
// Проба Л0: три придуманных человека. Крупно в студии и в карточке
const L = [
  ['svetlyy', { x: [2, 2, 3, 4, 0, null, { g: 'Sports_Male_02', ec: 3 }] }],
  ['temnyy', { x: [9, 8, 0, 1, 1, null, { g: 'Male_Adult_12' }] }],
  ['lyseyushchiy', { x: [3, 15, 8, 1, 0, null, { g: 'Police_Male_07', rc: 2.2, ec: 1 }] }],
];
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const sq = uc().sq.map(P).filter(p => p.pos[0] !== 'GK').sort((a, b) => b.o - a.o).slice(0, 3);
for (let i = 0; i < 3; i++) (CDB.ob = CDB.ob || {})[pkey(sq[i])] = L[i][1].x;
OBH.stop();
const K = await OB.kit(), cv = document.createElement('canvas'), S = new TRX.ObStudio(cv, 'img/press/m/');
await S.init('img/press/env.webp', 'img/press/clips.bin');
const bg = document.createElement('canvas');
bg.width = 1500; bg.height = 1500;
const x = bg.getContext('2d');
x.fillStyle = '#2b3140'; x.fillRect(0, 0, 1500, 1500);
for (let i = 0; i < 3; i++) {
  const b = obModel(sq[i], obOf(sq[i]));
  const t = performance.now(), m = await S.head(K, b, 1024);
  for (const [j, yaw] of [0.14, 0.75, 1.45].entries()) x.drawImage(S.frame(m, { x: -0.18, t: 1.875, w: 0.36, h: 0.36 }, 800, 800, yaw), j * 500, i * 500, 500, 500);
  lab.log(L[i][0], 'мс', Math.round(performance.now() - t), S.r.info.render.triangles, S.r.info.render.calls);
}
await lab.save('krupno', bg, 0.93);
S.free();
for (let i = 0; i < 3; i++) {
  go('pl', { id: sq[i].id });
  await lab.W(4500);
  await lab.shot('kartochka-' + L[i][0]);
}
