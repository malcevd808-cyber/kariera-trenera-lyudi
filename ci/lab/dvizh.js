// opt {"size":[1280,800]}
// Одно движение раскадровкой: ARG имя,скорость перед ним,сторона камеры (s сбоку, f спереди),кадров
const [CL, V0 = '0', SD = 's', NF = '16'] = LAB_ARG.split(',');
while (!userFx()) endDay();
SET.intro = 0; SET.spd = 1; home();
lab.clk();
RS = 5; SET.m3 = 1; SET.p3 = 1; SET.cam = 'tv'; POLE3.err = POLE3.slow = POLE3.q = 0; MV.done = 0; MV.ov = 0;
MV.start(userFx());
Object.defineProperty(MV.m, 'need', { get: () => null, set() {} });
await __ready();
await __run(1500);
const S = POLE3.S, V = S.c.position.constructor, el = S.r.domElement, K = S.K, c = K.c[CL];
if (!c) { lab.log('нет', CL, Object.keys(K.c).join(' ')); return; }
const f = S.figs.find(g => (/dive|leap|scoop|catch/.test(CL) ? g.gk : !g.gk) && g.k < 100), v0 = +V0, n = +NF, dt = 1 / 60, w = 300, h = 210, C = 4;
const sh = document.createElement('canvas'), x = sh.getContext('2d'), cam = S.c.clone();
sh.width = C * w; sh.height = Math.ceil(n / C) * h;
S.r.setPixelRatio(1); S.r.setSize(w * 2, h * 2, false);
for (const g of S.figs) g.show(g === f);
if (S.ballM) S.ballM.visible = false;
let t = 100, px = -v0 * 0.7;
f.drv = (o, T) => { o.x = 0; o.z = 20 + v0 * (T - 100 - 0.7); o.vx = 0; o.vz = v0; o.jump = 0; return true; };
f.lp = null; f.on = false; f.act = null; S.dt = dt; S.quick = 0;
const ball = { x: 0, z: 60, y: 0.1, own: -1 }, B0 = S.ball, te = 100.7 - c.t, i0 = Math.round(0.6 / dt), T1 = 0.7 - c.t * 0 + c.d + 0.35, m = Math.round((T1 - 0.6) / dt / (n - 1));
f.step(0, t, S.tape, ball); f.snap(0, 20 - v0 * 0.7, 0); f.vz = v0; f.v = v0;
const cx = [];
let k = 0, low = 9, J = [];
for (let i = 0; k < n && i < 900; i++) {
  t = 100 + i * dt;
  if (i === Math.round(0.7 / dt)) f.start({ c: CL, te, id: f.k, yaw: 0, ...(/slide|dive|fall|leap/.test(CL) ? { free: 1, drag: /slide/.test(CL) ? 1.35 : 9 } : {}) }, t);
  f.step(dt, t, S.tape, ball); f.pose(t);
  let mn = 9; for (let b = 1; b < 23; b++) mn = Math.min(mn, f.wp[b * 3 + 1]); low = Math.min(low, mn);
  J.push([f.wp[3], f.wp[4], f.wp[5]]);
  if (i >= i0 && (i - i0) % m === 0) {
    const hx = f.wp[3], hz = f.wp[5];
    cam.fov = 26; cam.aspect = w / h; cam.near = 0.1; cam.updateProjectionMatrix();
    if (SD === 's') cam.position.set(hx + 6.3, 1.3, hz + 0.01); else cam.position.set(hx + 0.01, 1.3, hz + 6.3);
    cam.lookAt(hx, 0.85, hz); cam.updateMatrixWorld(true);
    S.r.render(S.s, cam);
    x.drawImage(el, (k % C) * w, ((k / C) | 0) * h, w, h);
    x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(((i * dt - 0.7 + c.t)).toFixed(2), (k % C) * w + 6, ((k / C) | 0) * h + 16);
    k++;
  }
}
// рывки: наибольшее изменение скорости таза за кадр
let a = 0; for (let i = 44; i < J.length; i++) a = Math.max(a, Math.hypot(...[0, 1, 2].map(q => J[i][q] - 2 * J[i - 1][q] + J[i - 2][q])) / dt / dt);
lab.log(CL, 'кадров', c.o[1], 'длится', c.d.toFixed(2), 'самая низкая кость', low.toFixed(3), 'рывок м/с2', a.toFixed(0));
await lab.save('dv-' + CL, sh, 0.92);
