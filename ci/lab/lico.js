// opt {"size":[1280,800]}
// Лица крупно: шесть людей. ARG: sweat, wet, выражение
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const S = await OBH.studio(), K = await OB.kit(); await kitBase();
const c = uc(), F = c.sq.map(P).filter(p => p.pos[0] !== 'GK' && !PH[pkey(p)]), A = LAB_ARG.split(','), W = 640, H = 640, bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = W * 3; bg.height = H * 2; x.fillStyle = '#24406e'; x.fillRect(0, 0, bg.width, bg.height);
const N = (A[1] || '0,3,5,11,14,17').split(/[;,]/).map(Number), I = A.length > 6 ? A.slice(1, 7).map(Number) : N;
for (const [i, n] of [...I, 0, 3, 5, 11, 14, 17].slice(0, 6).entries()) {
  const p = F[n % F.length], b = obModel(p, obOf(p)), k = obKitOf(c, { gk: false });
  if (/^(joy|rage|sad|tired|calm)$/.test(A[0])) b.em = A[0];
  await S.bust(K, b, { key: 'lico', cv: () => kitSheet(obArm(b.sk), k, { no: 7, nm: '', z: 2 }) }, { ...BUV.h, z: 1024 }, 64, 64);
  const R = await S.rig, U = R.x.material.userData.U;
  U.uSw.value = A[0] === 'pot' ? 1 : 0; if (R.s.material.userData.U.uWet) R.s.material.userData.U.uWet.value = A[0] === 'mokr' ? 1 : 0;
  const cv = await S.bust(K, b, { key: 'lico', cv: () => null }, { x: -0.155, t: 1.84, w: 0.31, h: 0.31, z: 1024 }, W, H);
  x.drawImage(cv, (i % 3) * W, ((i / 3) | 0) * H, W, H); x.fillStyle = '#fff'; x.fillText(sn(p), (i % 3) * W + 8, ((i / 3) | 0) * H + 16);
}
await lab.save('lico-' + (A[0] || 'x'), bg, 0.92);
