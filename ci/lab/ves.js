// opt {"size":[1280,800]}
// Вес сцен: пресс-конференция и награждение, треугольники и время кадра
const st0 = window.setTimeout.bind(window), W0 = ms => new Promise(r => st0(r, ms));
const now = performance.now.bind(performance);
window.__cl = eval('(' + LAB_CLOCK + ')'); __cl();
const meas = (n, S) => {
  const g = S.r.getContext(), b = new Uint8Array(4); let t = 0;
  for (let i = 0; i < 4; i++) { if (i === 1) t = Date.now(); S.render(0.03); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); }
  lab.log(n, 'треугольников', S.r.info.render.triangles, 'вызовов', S.r.info.render.calls, 'кадр мс', Math.round((Date.now() - t) / 3), 'людей', S.men.length);
};
prS(); ACT.prNew();
for (let i = 0; i < 600 && !(PRS.S && PRS.me && PRS.intro); i++) await W0(200);
for (let i = 0; i < 20; i++) await __step(40);
meas('пресс-зал', PRS.S); await lab.shot('press');
