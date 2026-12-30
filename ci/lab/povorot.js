// opt {"size":[1280,800]}
// Один игрок со всех сторон. ARG: Имя~.hs=20~es=5 как в mu.js, через запятую
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const A = LAB_ARG.split(','), Y = [0, 0.75, 1.57, 3.14], S = await OBH.studio(), K = await OB.kit(); await kitBase();
const V = { x: -0.17, t: 1.84, w: 0.34, h: 0.404 }, w = 504, H = 600, bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = w * 4; bg.height = H * A.length; x.fillStyle = '#23262c'; x.fillRect(0, 0, bg.width, bg.height); x.font = '15px sans-serif';
for (const [i, a] of A.entries()) {
  const [n, ...v] = a.split('~'), p = uc().sq.map(P).find(p => p.n.includes(n.replace(/_/g, ' '))), b = obModel(p, obOf(p)), gk = p.pos[0] === 'GK';
  for (const t of v) { const [k, z] = t.split('='); if (k[0] === '.') b[k.slice(1)] = +z; else b.e = { ...b.e, [k]: +z }; }
  await obReady([p]);
  await S.bust(K, b, { key: 'po' + i, cv: () => obSheet(b.sk, obKitOf(uc(), { gk }), { no: p.no, nm: '', z: 2, ge: obGear(b, {}) }) }, { ...V, z: 1024 }, 64, 64);
  await S.head(K, b, 1024);
  for (const [j, y] of Y.entries()) x.drawImage(S.frame((await S.rig).m, V, w, H, y, 0), j * w, i * H, w, H);
  x.fillStyle = '#fff'; x.fillText(v.join(' ') || p.n, 6, i * H + 18);
}
await lab.save('pov', bg, 0.93);
