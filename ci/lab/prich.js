// opt {"size":[1280,800]}
// Листы «было» и «стало» одним кодом: +vol причёски, +bor бороды, +lic лица, +mim выражения
await trxLib();
while (OBH.run || OBH.q.length) await lab.W(50);
OBH.stop();
const K = await OB.kit(), cv = document.createElement('canvas'), S = new TRX.ObStudio(cv, 'img/press/m/');
await S.init('img/press/env.webp', 'img/press/clips.bin');
const p = uc().sq.map(P).find(p => p.n.includes('Fletcher')), A = [], G1 = 'Sports_Male_02', G9 = 'Male_Adult_12';
const af = [8, 10, 11, 12, 16, 20, 22, 23, 24, 25, 28, 29, 33], col = [2, 4, 1, 5, 3, 4, 1, 2, 0, 2, 0, 0, 0, 3, 4, 1, 0, 3, 4, 1, 0, 3, 0, 0, 0, 0, 2, 1, 0, 1, 1, 3, 2, 0];
if (LAB_ARG === 'vol') for (let i = 0; i < OBN.hs.length; i++) A.push([i, [af.includes(i) ? 8 : 3, i, col[i], 0, 0, null, { g: af.includes(i) ? G9 : G1 }], 0.55]);
if (LAB_ARG === 'bor') for (let i = 0; i < OBN.bd.length; i++) for (const [sk, g, hc] of [[2, G1, 3], [9, G9, 0]]) A.push([i, [sk, 2, hc, i, 0, null, { g }], 0.35]);
if (LAB_ARG === 'lic') for (const [i, g] of ['Sports_Male_02', 'Sports_Male_04', 'Business_Male_03', 'Business_Male_06', 'Business_Male_01', 'Male_Adult_02', 'Male_Adult_06', 'Male_Adult_08', 'Male_Adult_20', 'Police_Male_06', 'Male_Adult_12', 'Sports_Male_03', 'Male_Adult_09', 'Male_Adult_10', 'Business_Male_04', 'Police_Male_07'].entries()) A.push([i + 1, [i > 9 && i < 14 ? 7 : 2 + (i % 3), i > 13 ? 15 : 1, i > 13 ? 6 : 1 + (i % 3), 0, 0, null, { g }], i % 2 ? 0.6 : 0.1]);
const N = 8, Z = 250, bg = document.createElement('canvas'), x = bg.getContext('2d'), E = ['calm', 'half', 'joy', 'rage', 'tired', 'sad'], EN = ['спокойный', 'полуулыбка', 'радость', 'злость', 'усталость', 'грусть'];
if (LAB_ARG === 'shr') for (let i = 1; i < 5; i++) for (const [sk, g] of [[2, G1], [8, G9]]) A.push(['шрам ' + i, [sk, 2, 1, 0, 0, null, { g }], i % 2 ? 0.3 : -0.3, i]);
if (LAB_ARG === 'mim') for (const [sk, g, hs, hc, bd] of [[2, G1, 5, 3, 0], [8, G9, 19, 0, 1]]) E.forEach((e, i) => A.push([EN[i], [sk, hs, hc, bd, 0, null, { g }], 0.25, e]));
const C = LAB_ARG === 'mim' ? 6 : N;
bg.width = C * Z; bg.height = Math.ceil(A.length / C) * Z;
x.fillStyle = '#2b3140'; x.fillRect(0, 0, bg.width, bg.height); x.font = '14px sans-serif';
for (const [i, [n, row, yaw, em]] of A.entries()) {
  (CDB.ob = CDB.ob || {})[pkey(p)] = row;
  const b = obModel(p, obOf(p)); if (LAB_ARG === 'shr') b.sc = em; else if (em) b.em = em;
  let m; try { m = await S.head(K, b, 1024); } catch (e) { lab.log(n, 'нет такого лица'); continue; }
  x.drawImage(S.frame(m, { x: -0.165, t: 1.88, w: 0.33, h: 0.33 }, 500, 500, yaw), (i % C) * Z, ((i / C) | 0) * Z, Z, Z);
  x.fillStyle = '#fff'; x.fillText(String(n), (i % C) * Z + 6, ((i / C) | 0) * Z + 16);
}
await lab.save(LAB_ARG, bg, 0.92);
