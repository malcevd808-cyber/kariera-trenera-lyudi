// opt {"size":[1280,800]}
// Тоннель: кадры всего прохода
await trxLib(); for (let n = 0; !userFx() && n < 60; n++) { endDay(); G.cer = null; }
TUN.on = () => true;
await TUN.pre(userFx());
const S = TUN.S, W = 640, H = 400, bg = document.createElement('canvas'), x = bg.getContext('2d');
bg.width = W * 3; bg.height = H * 2;
if (!S) { lab.log('нет сцены'); return; }
S.size(1280, 800); S.t = 0;
let tri = 0;
for (let i = 0; i < 6; i++) {
  const to = S.len * (0.1 + 0.15 * i);
  while (S.t < to) { S.t += 0.05; const r = S.r.render; if (S.t < to) S.r.render = () => {}; S.render(0.05); S.r.render = r; }
  tri = Math.max(tri, S.r.info.render.triangles);
  x.drawImage(S.r.domElement, (i % 3) * W, ((i / 3) | 0) * H, W, H);
}
lab.log('людей', S.L.length, 'треугольников', tri, 'длина', S.len);
await lab.save('tonnel', bg, 0.92);
