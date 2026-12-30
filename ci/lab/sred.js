// opt {"size":[1280,800]}
// Восемь портретов «карточка» среднего размера: так их видит игрок
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const c = uc(), F = c.sq.map(P).filter(p => !PH[pkey(p)] && p.pos[0] !== 'GK'), W = 330, bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = W * 4; bg.height = W * 2; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
for (const [i, n] of [0, 1, 3, 5, 6, 11, 15, 17].entries()) {
  const p = F[n], o = { no: p.no || 7, nm: sn(p) };
  if (OBH.make) await OBH.need(p, 'h', 90000, c, o); else await OBH.draw(OBH.id(p, 'm'), obModel(p, obOf(p)), 'm');
  x.drawImage(buDraw(p, c, 'h', { ...o, w: W }), (i % 4) * W, ((i / 4) | 0) * W, W, W);
}
await lab.save('sred', bg, 0.92);
