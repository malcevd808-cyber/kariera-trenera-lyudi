// opt {"size":[1280,800]}
// Портреты для листов «было/стало»: одни и те же игроки, работает на старой и новой игре. ARG: lico | vidy | sostav | spisok
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const c = uc(), L = c.sq.map(P).filter(p => !PH[pkey(p)]), G0 = L.find(p => p.pos[0] === 'GK'), F = L.filter(p => p.pos[0] !== 'GK');
const get = async (p, z, w, cl = c) => {
  const o = { gk: p.pos[0] === 'GK', no: p.no || 7, nm: sn(p) };
  if (OBH.make) await OBH.need(p, z, 90000, cl, o);
  else if (!BUI[OBH.id(p, z === 's' ? 's' : 'm')]) await OBH.draw(OBH.id(p, z === 's' ? 's' : 'm'), obModel(p, obOf(p)), z === 's' ? 's' : 'm');
  return buDraw(p, cl, z, { ...o, w });
};
const bg = document.createElement('canvas'), x = bg.getContext('2d');
if (LAB_ARG === 'lico') {
  const I = [1, 3, 5, 6, 11, 17], W = 440;
  bg.width = W * 3; bg.height = W * 2; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
  for (const [i, n] of I.entries()) {
    const v = await get(F[n], 'h', 1300), k = v.width / 0.6, s = 0.29 * k;
    x.drawImage(v, (0.3 - 0.145) * k, 0.05 * k, s, s, (i % 3) * W, ((i / 3) | 0) * W, W, W);
  }
} else if (LAB_ARG === 'vidy') {
  const J = [['h', F[0]], ['h', F[11]], ['m', F[5]], ['m', G0], ['f', F[2]], ['f', F[9]], ['f', F[12]], ['b', F[4]]], H = 460;
  bg.width = 1840; bg.height = H * 2; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
  let X = 0, Y = 0;
  for (const [z, p] of J) { const w = Math.round((H * BUV[z].w) / BUV[z].h); if (X + w > bg.width) { X = 0; Y += H; } x.drawImage(await get(p, z, w * 1.5), X, Y, w, H); X += w; }
} else if (LAB_ARG === 'sostav') {
  const H = 420, W = 190;
  bg.width = W * 10; bg.height = H * 3; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
  for (const [i, p] of L.slice(0, 30).entries()) {
    const w = Math.round((H * BUV.f.w) / BUV.f.h), k = clamp((p.ht || 181) / 200, 0.8, 1);
    x.drawImage(await get(p, 'f', w * 1.5), (i % 10) * W + (W - w * k) / 2, ((i / 10) | 0) * H + H * (1 - k), w * k, H * k);
    x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(p.n, (i % 10) * W + 6, ((i / 10) | 0) * H + 16);
  }
} else {
  const A = G.clubs.flatMap(c => c.sq).map(P).filter(p => !c.sq.includes(p.id)).sort((a, b) => b.o - a.o), W = 150, N = 48;
  bg.width = W * 12; bg.height = W * 4; x.fillStyle = '#16222a'; x.fillRect(0, 0, bg.width, bg.height);
  const U = [...L.slice(0, 24), ...Array.from({ length: 24 }, (_, i) => A[(i * 97) % A.length])];
  for (let i = 0; i < N; i++) if (U[i]) x.drawImage(await get(U[i], 's', W, C(U[i].c)), (i % 12) * W, ((i / 12) | 0) * W, W, W);
}
await lab.save(LAB_ARG, bg, 0.92);
