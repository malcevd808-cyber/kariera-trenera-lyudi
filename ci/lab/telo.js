// opt {"size":[1280,800]}
// Тело крупно: сложения, стороны, позы
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const S = await OBH.studio(), K = await OB.kit(); await kitBase();
const c = uc(), F = c.sq.map(P).filter(p => p.pos[0] !== 'GK'), G0 = c.sq.map(P).find(p => p.pos[0] === 'GK');
const A = (LAB_ARG || 'stoit').split(',');
const PZ = { stoit: ['m_idle_neutral_01', 0], beg: ['run', 0.3], udar: ['kick', 0.4], ruki: ['m_cheer', 0.5] };
if (A[0] === 'klipy') { lab.log(Object.keys(S.clips.c).join(' ')); return; }
const V = { h: [-0.42, 1.92, 0.84, 0.72], t: [-0.46, 1.62, 0.92, 0.9], n: [-0.36, 0.62, 0.72, 0.66], f: [-0.62, 1.96, 1.24, 2.02] }[A[1] || 'f'], yaw = [0, 0.8, 1.571, 3.14159, -0.8], W = +(A[2] || 420), H = Math.round((W * V[3]) / V[2]);
const bg = document.createElement('canvas'), x = bg.getContext('2d'), L = [[F[0], -2], [F[3], 0], [F[9], 1], [F[5], 2], [G0, 3]].slice(0, +(A[3] || 2));
bg.width = W * 5; bg.height = H * L.length; x.fillStyle = '#4a5a6e'; x.fillRect(0, 0, bg.width, bg.height);
for (const [r, [p, bl]] of L.entries()) {
  const b = { ...obModel(p, obOf(p)), bl }, gk = p.pos[0] === 'GK', k = obKitOf(c, { gk }), ge = obGear(b, { cap: 0 });
  const kit = { key: 'telo' + r, cv: () => kitSheet(obArm(b.sk), k, { no: 7, nm: '', z: 2, ge: ge || undefined }) };
  await S.bust(K, b, kit, { ...BUV.f, z: 1024 }, 64, 64);
  const R = await S.rig, m = R.m, q = PZ[A[0]] || [A[0], +(A[4] || 0.4)];
  m.play(q[0], { fade: 0 }); m.t = 0; for (let i = 0; i < 3; i++) m.pose(q[1] / 3);
  Object.assign(S.key.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1 }); S.key.shadow.camera.updateProjectionMatrix();
  for (const [i, y] of yaw.entries()) x.drawImage(S.frame(m, { x: V[0], t: V[1], w: V[2], h: V[3] }, W, H, y, 0), i * W, r * H, W, H);
}
await lab.save('telo-' + A.slice(0, 2).join('-'), bg, 0.92);
