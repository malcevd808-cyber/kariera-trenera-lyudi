// opt {"size":[1280,800]}
// Женщины и сотрудники: лист голов из OBLU
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
OBH.stop();
const K = await OB.kit(), cv = document.createElement('canvas'), S = new TRX.ObStudio(cv, 'img/press/m/');
await S.init('img/press/env.webp', 'img/press/clips.bin');
const L = Object.keys(OBLU), bg = document.createElement('canvas');
bg.width = 8 * 300; bg.height = Math.ceil(L.length / 8) * 300;
const x = bg.getContext('2d');
x.fillStyle = '#2b3140'; x.fillRect(0, 0, bg.width, bg.height); x.font = '15px sans-serif';
for (const [i, id] of L.entries()) {
  const m = await S.head(K, obLyud(id), 1024);
  x.drawImage(S.frame(m, { x: -0.18, t: 1.885, w: 0.36, h: 0.36 }, 600, 600, 0.45), (i % 8) * 300, ((i / 8) | 0) * 300, 300, 300);
  x.fillStyle = '#fff'; x.fillText(id, (i % 8) * 300 + 6, ((i / 8) | 0) * 300 + 18);
}
await lab.save('lyudi', bg, 0.9);
