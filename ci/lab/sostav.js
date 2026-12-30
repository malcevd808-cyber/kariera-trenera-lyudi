// opt {"size":[1280,800]}
// Весь состав: ARG lico (крупно) или rost (в рост), клуб по умолчанию свой
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const S = await OBH.studio(), K = await OB.kit();
await kitBase();
const c = uc(), L = c.sq.map(P), f = LAB_ARG !== 'lico', C1 = f ? 10 : 6, W = f ? 190 : 320, H = f ? 420 : 320;
const bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = W * C1; bg.height = Math.ceil(L.length / C1) * H; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
for (const [i, p] of L.entries()) {
  const b = obModel(p, obOf(p)), gk = p.pos[0] === 'GK', k = obKitOf(c, { gk }), ge = obGear(b, { cap: 0 });
  const cv = () => obSheet(b.sk, k, { no: p.no, nm: '', z: 1, ge });
  const s = (b.ht || 181) / 200;
  await S.bust(K, b, { key: 'so' + i, cv }, f ? { ...BUV.f, z: 1024 } : { ...BUV.b, z: 1024 }, 64, 64);
  const R = await S.rig;
  const V = f ? { x: -0.45, t: 2.0, w: 0.9, h: 0.9 * H / W } : null;
  const im = f ? S.frame(R.m, V, W, H, 0.3, 0) : await S.bust(K, b, { key: 'so' + i, cv }, { ...BUV.b, z: 1024 }, W, H);
  if (f) x.drawImage(im, 0, 0, im.width, im.height, (i % C1) * W + (W - W * s) / 2, ((i / C1) | 0) * H + H * (1 - s), W * s, H * s);
  else x.drawImage(im, (i % C1) * W, ((i / C1) | 0) * H, W, H);
  x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(p.n, (i % C1) * W + 6, ((i / C1) | 0) * H + 16);
}
await lab.save('sostav-' + (f ? 'rost' : 'lico'), bg, 0.92);
