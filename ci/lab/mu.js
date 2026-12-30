// opt {"size":[1280,800]}
// Состав крупно. ARG: пусто весь состав в карточке; l:Имя,Имя лица вплотную; h:Имя карточка; f:Имя в рост; c:Имя прямо в камеру
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
const [M, NM] = LAB_ARG.includes(':') ? LAB_ARG.split(':') : ['h', ''], A = NM ? NM.split(',') : null;
let L = uc().sq.map(P);
// Имя~es=9~.ln=0.5: проба черт, с точкой общие приметы, с плюсом мимика, без знака тонкие черты
const PR = [];
if (A) L = A.map(a => { const [n, ...v] = a.split('~'), q = L.find(p => p.n.includes(n.replace(/_/g, ' '))); if (q) PR.push(v); return q; }).filter(Boolean);
const S = await OBH.studio(), K = await OB.kit(); await kitBase();
const V = M === 'c' ? { x: -0.15, t: 1.83, w: 0.3, h: 0.357 } : M === 'l' ? { x: -0.165, t: 1.86, w: 0.33, h: 0.36 } : M === 'f' ? { ...BUV.f } : { ...BUV.h }, H = M === 'f' ? 900 : M === 'c' ? 600 : A ? 660 : 400, w = Math.round((H * V.w) / V.h), C = Math.min(L.length, M === 'f' ? 10 : A ? 4 : 8);
// подбородок чуть вверх, как на клубных снимках
const tilt = (m, a) => () => { const h = m.bone.Bip01_Head, V3 = h.position.constructor, Q = h.quaternion.constructor, q = new Q(); h.parent.getWorldQuaternion(q); const r = new Q().setFromAxisAngle(new V3(1, 0, 0), -a); h.quaternion.premultiply(q.clone().invert().multiply(r).multiply(q)); };
const bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = w * C; bg.height = H * Math.ceil(L.length / C); x.fillStyle = '#23262c'; x.fillRect(0, 0, bg.width, bg.height); x.font = '15px sans-serif';
for (const [i, p] of L.entries()) {
  const b = obModel(p, obOf(p));
  for (const t of PR[i] || []) { const [k, v] = t.split('='); if (k[0] === '+') b.md = { zub: 1, ...b.md, [k.slice(1)]: +v }; else if (k[0] === '.') b[k.slice(1)] = isNaN(+v) ? v : +v; else b.e = { ...b.e, [k]: +v }; }
  const gk = p.pos[0] === 'GK', k = obKitOf(uc(), { gk }), ge = obGear(b, { cap: 0 }), o = { key: 'mu' + i + (gk ? 'g' : ''), cv: () => obSheet(b.sk, k, { no: p.no, nm: '', z: 2, ge }) };
  await obReady([p]);
  await S.bust(K, b, o, { ...V, z: 1024 }, 64, 64);
  const cv = M === 'c' ? S.frame((await S.rig).m, V, w, H, 0, 0, tilt((await S.rig).m, 0.09)) : await S.bust(K, b, o, { ...V, z: 1024 }, w, H);
  x.drawImage(cv, (i % C) * w, ((i / C) | 0) * H, w, H);
  x.fillStyle = '#fff'; x.fillText((PR[i] || []).join(' ') || p.n + ' ' + b.ht, (i % C) * w + 6, ((i / C) | 0) * H + 18);
}
await lab.save('mu', bg, 0.93);
