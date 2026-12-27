// opt {"size":[1280,800]}
// Маленькие портреты всего состава, как в списках: 256 точек, рядом вдвое крупнее
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const L = uc().sq.map(P).slice(0, 24), bg = document.createElement('canvas');
bg.width = 8 * 256; bg.height = 3 * 256;
const x = bg.getContext('2d');
x.fillStyle = '#2b3140'; x.fillRect(0, 0, bg.width, bg.height);
const t = performance.now();
for (const [i, p] of L.entries()) {
  const u = await obBust(p, 's', { c: uc(), w: 200 }), im = new Image();
  im.src = u; await im.decode();
  x.drawImage(im, (i % 8) * 256, ((i / 8) | 0) * 256, 256, 256);
  x.fillStyle = '#fff'; x.fillText(sn(p), (i % 8) * 256 + 4, ((i / 8) | 0) * 256 + 12);
}
lab.log('24 портрета', Math.round(performance.now() - t));
await lab.save('melkie', bg, 0.92);
