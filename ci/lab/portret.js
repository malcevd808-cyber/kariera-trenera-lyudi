// opt {"size":[1280,800]}
// Портреты всех видов: крупно, по пояс, в рост, со спины
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const L = uc().sq.map(P).filter(p => !PH[pkey(p)]), G0 = L.find(p => p.pos[0] === 'GK'), F = L.filter(p => p.pos[0] !== 'GK');
const J = [...[0, 3, 5, 8, 11, 14, 17].map(i => ['h', F[i]]), ['h', G0], ['m', F[1]], ['m', F[6]], ['m', G0], ['f', F[2]], ['f', F[9]], ['b', F[4]], ['b', F[12]]];
const H = 560, W = J.reduce((a, [z]) => a + Math.round((H * BUV[z].w) / BUV[z].h), 0), bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = 2300; bg.height = H * 3; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height); x.font = '15px sans-serif';
let X = 0, Y = 0;
for (const [z, p] of J) {
  const w = Math.round((H * BUV[z].w) / BUV[z].h), o = { gk: p.pos[0] === 'GK', no: p.no || 7, nm: sn(p), w }, t = performance.now();
  await obReady([p]);
  const ok = await OBH.need(p, z, 90000, uc(), o);
  lab.log(z, sn(p), ok, Math.round(performance.now() - t));
  if (X + w > bg.width) { X = 0; Y += H; }
  if (ok) x.drawImage(buDraw(p, uc(), z, { ...o, w: 900 }), X, Y, w, H);
  x.fillStyle = '#fff'; x.fillText(z + ' ' + sn(p), X + 6, Y + 18); X += w;
}
await lab.save('portrety', bg, 0.92);
