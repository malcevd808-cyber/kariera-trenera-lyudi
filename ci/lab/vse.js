// opt {"size":[1280,800]}
// Случайные игроки разных клубов прямо в камеру. ARG: зерно,сколько,с какого
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const [z0 = 1, N = 12, I0 = 0] = LAB_ARG.split(',').map(Number);
let s = z0 * 7919 + 13;
const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const CL = G.clubs.filter(c => c.i !== G.u.club && c.sq && c.sq.length > 10).map(c => [rnd(), c]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
const L = CL.map(c => [c, P(c.sq[Math.floor(rnd() * c.sq.length)])]).slice(I0, I0 + N);
const S = await OBH.studio(), K = await OB.kit(); await kitBase();
const V = { x: -0.15, t: 1.83, w: 0.3, h: 0.357 }, H = 600, w = 504, C = 4;
const bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = w * C; bg.height = H * Math.ceil(L.length / C); x.font = '15px sans-serif'; x.fillStyle = '#23262c'; x.fillRect(0, 0, bg.width, bg.height);
for (const [i, [c, p]] of L.entries()) {
  const b = obModel(p, obOf(p)), gk = p.pos[0] === 'GK', k = obKitOf(c, { gk }), ge = obGear(b, { cap: 0 });
  await obReady([p]);
  await S.bust(K, b, { key: 'v' + i, cv: () => obSheet(b.sk, k, { no: p.no, nm: '', z: 2, ge }) }, { ...V, z: 1024 }, 64, 64);
  x.drawImage(S.frame((await S.rig).m, V, w, H, 0, 0), (i % C) * w, ((i / C) | 0) * H, w, H);
  x.fillStyle = '#fff'; x.fillText(p.n + ' · ' + (c.n || c.nm || '') + ' h' + b.hs + ' b' + b.bd + ' s' + b.sk, (i % C) * w + 6, ((i / C) | 0) * H + 18);
}
await lab.save('vse', bg, 0.93);
