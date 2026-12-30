// Осмотр стадиона: снаружи, с поля и с трибуны, облёт после стройки. Та же арена, что в матче, плюс фасады и город вокруг.
import * as T from 'three';
import { Pole3, rr, CROWD_VS, CROWD_FS } from './pole3.entry.js';
import { Arena } from './pole3.arena.js';
import { Skin, SKIN_VS, SKIN_FS, SEC, at, pt } from './stad.plan.js';
import { sunOf, Sun, shaded, sky, groundMat, trees, movers, hills, glow } from './stad.world.js';

const V3 = T.Vector3,
  lerp = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = t => t * t * (3 - 2 * t),
  seedR = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
  SITE = [-300, -215]; // участок новой арены рядом со старым стадионом
const cvs = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};

export class Stadion extends Pole3 {
  constructor(cv, base) {
    super(cv, base, '');
    this.c.near = 1;
    this.c.far = 2600;
    this.v = { yaw: 0.7, pit: 0.36, r: 260 };
    this.m = 'out';
    this.t0 = 0;
    this.idle = 9;
    this.look2 = { yaw: 0, pit: 0 };
  }
  // o: клуб, погода wx, вид std. o.live: перед матчем, люди на трибунах, щиты у поля, погода
  async init(o) {
    this.o = o;
    const F = k => this.base + k,
      [cr, crm] = await Promise.all([this.tex(F('crowd.webp'), 1, { an: 2, up: 1 }), this.tex(F('crowdm.webp'), 0, { an: 2, up: 1 })]);
    this.look(o.wx);
    const X = (this.X = sunOf(o.wx, this.L));
    if (X.sh) this.sun = new Sun(this, X);
    // небо с облаками вместо простого
    this.kill(this.s.children[this.s.children.length - 1]);
    this.sky = sky(X, o.wx);
    this.s.add(this.sky);
    this.field();
    const g = this.s.children[this.s.children.length - 1],
      wide = this.dor(o.std);
    g.geometry.dispose();
    g.geometry = new T.PlaneGeometry(wide ? 190 : 134, wide ? 142 : 98);
    if (X.sh) {
      this.gU.uDay.value = 0;
      Object.assign(g.material.uniforms, this.sun.U);
      g.material.fragmentShader = shaded(g.material.fragmentShader, 'vec3(p.x,.05,p.y)');
      g.material.needsUpdate = true;
    }
    if (o.wx.t === 'dusk') this.gU.uNight.value = 0;
    this.goals();
    if (o.ads) this.leds(o.ads);
    this.cr = [cr, crm];
    this.make(o.std, o.live);
    this.yard();
    if (o.live) this.weather();
    if (this.rU) this.rU.uP.value = 0.0035;
    this.bake();
  }
  dor(q) {
    return /^(track|nap|rom|flo|ber2)$/.test(q.t);
  }
  // тени считаются заново только после перестройки
  bake() {
    if (this.sun) this.sun.bake([...this.arena.all, ...(this.site ? this.site.all : []), ...(this.yd || [])].filter(q => q.material.isShaderMaterial && !q.material.transparent && q !== this.crowd));
  }
  // перестроить только стадион: для просмотра будущего вида
  make(std, crowd) {
    if (this.arena) this.arena.drop();
    if (this.site) this.site.drop();
    this.site = null;
    for (const s of this.sg || []) this.kill(s);
    this.sg = [];
    const o = this.o;
    o.std = std;
    o.cap = std.cap;
    o.ext = 1;
    o.empty = !crowd;
    o.bare = !crowd;
    delete o.off;
    this.arena = new Arena(this, rr, this.cr[0], this.cr[1], CROWD_VS, CROWD_FS);
    const P = this.arena.P;
    if (std.w && std.w.nw) {
      this.o = { ...o, off: SITE, bare: 1, empty: 1, std: { t: std.w.t, cap: std.w.cap, v: std.w.v ?? std.v, p: std.w.p, rise: 1 } };
      this.site = new Arena(this, rr, this.cr[0], this.cr[1], CROWD_VS, CROWD_FS);
      this.o = o;
    }
    this.signs(P);
    this.screens(P);
    if (this.yd) this.bake();
  }
  kill(q) {
    this.s.remove(q);
    q.geometry.dispose();
    if (q.material.map) q.material.map.dispose();
    q.material.dispose();
  }
  mesh(g, m, ord = -7) {
    const q = new T.Mesh(g, m);
    q.renderOrder = ord;
    q.frustumCulled = false;
    this.s.add(q);
    return q;
  }
  // буквы на фасаде
  sign(txt, c, w, h, rot, fg, bg) {
    const t = new T.CanvasTexture(
      cvs(1024, Math.round((1024 * h) / w), (x, W, H) => {
        if (bg) {
          x.fillStyle = bg;
          x.fillRect(0, 0, W, H);
        }
        x.fillStyle = fg;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = `900 ${Math.round(H * 0.8)}px "Flex Wide",sans-serif`;
        x.fillText(txt, W / 2, H * 0.54, W * 0.97);
      })
    );
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const L = this.L,
      k = L.n === 4 ? 1.1 : 1,
      q = this.mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, color: new T.Color(k, k, k), polygonOffset: true, polygonOffsetFactor: -2 }), -5);
    q.position.set(...c);
    q.rotation.y = rot;
    this.sg.push(q);
  }
  lum(h) {
    const q = new T.Color(h);
    return Math.sqrt(q.r * 0.3 + q.g * 0.59 + q.b * 0.11);
  }
  // два табло под крышей: кто играет
  screens(P) {
    const o = this.o,
      L = [['W', 0.16], ['E', 0.16]].filter(([k]) => P.s[k] && P.s[k].r && !(this.arena.busy || {})[k]);
    if (!L.length || P.small) return;
    const t = new T.CanvasTexture(
      cvs(512, 256, (x, w, h) => {
        x.fillStyle = '#0a0e15';
        x.fillRect(0, 0, w, h);
        x.fillStyle = o.c1;
        x.fillRect(0, 0, w, 58);
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = '900 34px "Flex Wide",sans-serif';
        x.fillStyle = o.ink || '#fff';
        x.fillText((o.cup || o.name).toUpperCase(), w / 2, 31, w * 0.92);
        x.fillStyle = '#fff';
        x.font = '900 60px "Flex Wide",sans-serif';
        if (o.away) {
          x.fillText(o.name.toUpperCase(), w / 2, 112, w * 0.9);
          x.fillText(o.away.toUpperCase(), w / 2, 200, w * 0.9);
          x.fillStyle = '#8fa0b4';
          x.fillRect(w * 0.3, 153, w * 0.4, 4);
        } else x.fillText(o.name.toUpperCase(), w / 2, 156, w * 0.9);
      })
    );
    t.colorSpace = T.SRGBColorSpace;
    for (const [k] of L) {
      const pf = P.s[k],
        p = this.arena.lift(P.ring[k], pf),
        c = pt(p[p.length >> 1], pf.r.f + 1.2, pf.r.yf - 3.6),
        q = this.mesh(new T.PlaneGeometry(13, 6.5), new T.MeshBasicMaterial({ map: t }), -5);
      q.position.set(...c);
      q.rotation.y = k === 'W' ? Math.PI / 2 : -Math.PI / 2;
      this.sg.push(q);
    }
  }
  signs(P) {
    const o = this.o,
      cur = this.arena.cur || P.s,
      // надпись стоит посередине стороны, поэтому подъём и выпуклость крыши учитываем
      g = (k, d, y) => {
        const p = this.arena.lift ? this.arena.lift(P.ring[k], cur[k] || P.s[k]) : P.ring[k];
        return pt(p[p.length >> 1], d, y);
      },
      put = (k, txt, w, h, e, rot, fg = '#fff', row = 0) => {
        const pf = cur[k];
        if (!pf || !pf.ex.length) return;
        const X = pf.ex[row];
        this.sign(txt, g(k, Math.max(X[0], X[2]) + e, (X[1] + X[3]) / 2 - (row ? 0 : 0.2)), w, h, rot, fg);
      },
      nm = o.name.toUpperCase(),
      st = (o.sign || o.name).toUpperCase();
    if (P.ot) {
      put('E', nm, 62, 5.6, 0.3, Math.PI / 2);
      put('N', st, 56, 5.4, 0.3, Math.PI, o.c1);
      put('W', nm, 48, 4.6, 0.3, -Math.PI / 2, o.c1);
      const S = cur.S || P.s.S;
      put('S', st, 58, 3.7, 0.3, 0, S.H > 20 ? o.c1 : '#fff');
      return;
    }
    if (P.tent) {
      const X = P.s.E.ex[0];
      for (const [k, r] of [['E', Math.PI / 2], ['S', 0], ['W', -Math.PI / 2]]) this.sign(k === 'S' ? st : nm, g(k, X[2] + 0.6, X[3]), k === 'S' ? 78 : 56, 7, r, '#fff');
      return;
    }
    if (P.fam) {
      // буквы лежат на самой ровной полосе фасада, а на решётках и колоннах стоят над входом
      for (const [k, r, t] of [['E', Math.PI / 2, nm], ['S', 0, st], ['N', Math.PI, nm], ['W', -Math.PI / 2, st]]) {
        const q = cur[k];
        if (!q || !q.ex.length || ['c', 'k'].includes(k)) continue;
        const X = q.ex.find(e => [0, 3].includes(e[5]) && e[1] - e[3] >= 1.3 && Math.abs(e[0] - e[2]) < 5 && e[1] > 5.4) || q.ex[0],
          H = Math.min(3.6, Math.max(1.6, (X[1] - X[3]) * 0.9)),
          y = Math.max(X[3], X[1] - H * 1.1) + H * 0.55 - (X[1] - X[3] > H * 1.5 ? 1.2 : 0),
          lum = this.lum(X[4] === 'c1' ? o.c1 : X[4] === 'c2' ? o.c2 : X[4]);
        this.sign(t, g(k, Math.max(X[0], X[2]) + 0.45, y), Math.min(k === 'E' || k === 'W' ? 40 : 62, H * 13), H * 0.92, r, lum > 0.42 ? (this.lum(o.c1) < 0.35 ? o.c1 : '#15181c') : '#fff');
      }
      return;
    }
    const h = q => q && q.ex.length && q.ex[0][1] - q.ex[0][3];
    for (const [k, r, t] of [['E', Math.PI / 2, nm], ['S', 0, st], ['N', Math.PI, nm]])
      if (h(cur[k]) >= 2) {
        const X = cur[k].ex[0],
          H = Math.min(4.4, X[1] - X[3]);
        this.sign(t, g(k, Math.max(X[0], X[2]) + 0.35, X[1] - H / 2 - 0.1), Math.min(k === 'E' ? 44 : 66, H * 13), H * 0.9, r, X[5] === 0 ? o.ink : '#fff');
      }
  }
  // ---------- город вокруг ----------
  yard() {
    const o = this.o,
      P = this.arena.P,
      X = this.X,
      ot = o.std.t === 'ot',
      rz = ot ? 104 : o.old === 'ot' ? 318 : 0,
      R = seedR(11 + (o.seed || 1)),
      SZ = 1100,
      N = 2048,
      k = N / SZ,
      nw = !!(o.std.w && o.std.w.nw) || o.lot,
      far = P.t === 'vol' ? 34 : (P.form ? P.form.b * 0.8 : 0) + (P.col ? 14 : 0) + (P.ramp ? 9 : 0) + (P.tent ? 56 : 0),
      big = Math.max(...Object.values(P.s).map(s => s.D)) + 20 + far,
      hx = P.R[0] + big,
      hz = P.R[1] + big,
      small = o.std.t === 'mal',
      sea = P.water || [],
      WET = sea.map(q => (q === 'N' ? [-SZ / 2, -hz - 150, SZ / 2, -hz - 16] : q === 'S' ? [-SZ / 2, hz + 16, SZ / 2, hz + 150] : q === 'W' ? [-hx - 170, -SZ / 2, -hx - 18, SZ / 2] : [hx + 18, -SZ / 2, hx + 170, SZ / 2])),
      wet = (x, z, e = 0) => WET.some(w => x > w[0] - e && x < w[2] + e && z > w[1] - e && z < w[3] + e),
      inLot = (x, z) => nw && Math.abs(x - SITE[0]) < 215 && Math.abs(z - SITE[1]) < 185,
      GR = [-470, -330, -195, 195, 330, 470],
      hor = GR.filter(g => !(ot && g === 195) && !(rz > 300 && g === 330)),
      cars = [],
      lamps = [],
      land = cvs(N, N, (x, w) => {
        const X_ = v => (v + SZ / 2) * k,
          rect = (a, b, c, d, f) => {
            x.fillStyle = f;
            x.fillRect(X_(a), X_(b), (c - a) * k, (d - b) * k);
          };
        rect(-SZ / 2, -SZ / 2, SZ / 2, SZ / 2, small ? '#5f7d41' : '#7b8766');
        // кварталы: дворы, газоны, дорожки
        for (let i = 0; i < 300; i++) {
          x.fillStyle = `rgba(${small ? '82,120,52' : R() < 0.6 ? '88,118,62' : '150,146,132'},${0.18 + R() * 0.4})`;
          x.fillRect(R() * w, R() * w, 20 + R() * 120, 14 + R() * 90);
        }
        const park = (a, b, c, d) => {
          rect(a, b, c, d, '#567a38');
          x.strokeStyle = '#b8b09a';
          x.lineWidth = 2.4 * k;
          x.beginPath();
          x.moveTo(X_(a), X_(b));
          x.quadraticCurveTo(X_((a + c) / 2 + 20), X_(b + 8), X_(c), X_(d));
          x.moveTo(X_(c), X_(b));
          x.quadraticCurveTo(X_((a + c) / 2 - 24), X_((b + d) / 2), X_(a), X_(d));
          x.stroke();
        };
        this.parks = [];
        for (let i = 0; i < 6; i++) {
          const a = (R() - 0.5) * 900,
            b = (R() - 0.5) * 900,
            q = [a, b, a + 70 + R() * 90, b + 60 + R() * 70];
          this.parks.push(q);
          park(...q);
        }
        const road = (a, b, c, d) => {
          const go = (st, l, dash = []) => {
            x.strokeStyle = st;
            x.lineWidth = l * k;
            x.setLineDash(dash.map(v => v * k));
            x.beginPath();
            x.moveTo(X_(a), X_(b));
            x.lineTo(X_(c), X_(d));
            x.stroke();
          };
          go('#a9a79e', 16.5);
          go('#474b4f', 11.5);
          go('#cfcfc6', 0.4, [4, 5]);
          x.setLineDash([]);
        };
        for (const g of GR) road(g, -SZ / 2, g, SZ / 2);
        for (const g of hor) road(-SZ / 2, g, SZ / 2, g);
        // перекрёстки: зебры
        x.fillStyle = '#d9d9d2';
        for (const g of GR) for (const h of hor) for (const e of [-8, 8]) for (let i = -5; i < 5; i += 1.2) (x.fillRect(X_(g + i), X_(h + e - 1.2), 0.6 * k, 2.4 * k), x.fillRect(X_(g + e - 1.2), X_(h + i), 2.4 * k, 0.6 * k));
        // площадь вокруг стадиона
        x.fillStyle = small ? '#93948c' : '#aeada4';
        x.beginPath();
        x.roundRect(X_(-hx - 6), X_(-hz - 6), (hx * 2 + 12) * k, (hz * 2 + 12) * k, 40 * k);
        x.fill();
        // широкие дорожки от улиц
        if (!small) {
          for (const e of [-1, 1]) {
            rect(e > 0 ? hx - 4 : -195, -9, e > 0 ? 195 : -hx + 4, 9, '#aeada4');
            rect(-9, e > 0 ? hz - 4 : -195, 9, e > 0 ? (ot ? 104 : 195) : -hz + 4, '#aeada4');
          }
        }
        // тёмные полосы мощения лучами
        x.save();
        x.beginPath();
        x.roundRect(X_(-hx - 6), X_(-hz - 6), (hx * 2 + 12) * k, (hz * 2 + 12) * k, 40 * k);
        x.clip();
        x.strokeStyle = 'rgba(92,90,86,.5)';
        x.lineWidth = 1.1 * k;
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * 6.2832;
          x.beginPath();
          x.moveTo(X_(Math.cos(a) * hx * 0.5), X_(Math.sin(a) * hz * 0.5));
          x.lineTo(X_(Math.cos(a) * hx * 1.5), X_(Math.sin(a) * hz * 1.5));
          x.stroke();
        }
        x.restore();
        // клумбы и газоны по краю площади
        for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          x.fillStyle = '#cfcdc4';
          x.beginPath();
          x.roundRect(X_(i * (hx - 16) - 15), X_(j * (hz - 14) - 11), 30 * k, 22 * k, 10 * k);
          x.fill();
          x.fillStyle = '#5a8038';
          x.beginPath();
          x.roundRect(X_(i * (hx - 16) - 14), X_(j * (hz - 14) - 10), 28 * k, 20 * k, 9 * k);
          x.fill();
        }
        // стоянки
        const lot = (a, b, c, d) => {
          if (c - a < 16 || d - b < 14 || wet((a + c) / 2, (b + d) / 2, 6)) return;
          rect(a - 1, b - 1, c + 1, d + 1, '#b0aea5');
          rect(a, b, c, d, '#55595d');
          x.strokeStyle = 'rgba(235,235,225,.7)';
          x.lineWidth = 0.25 * k;
          for (let z = b + 5; z < d - 4; z += 15)
            for (let q = a + 3; q < c - 3; q += 2.8) {
              x.beginPath();
              x.moveTo(X_(q), X_(z));
              x.lineTo(X_(q), X_(z + 5));
              x.stroke();
              if (R() < 0.72) cars.push([q + 1.4, z + 2.5]);
            }
        };
        if (!small) {
          lot(hx + 14, -120, 186, -12);
          if (!nw) lot(-186, -100, -hx - 14, -12);
          lot(12, -188, 100, -hz - 16);
          if (!ot) lot(-90, hz + 16, -12, 188);
        } else lot(hx + 6, -40, hx + 46, 30);
        if (rz) {
          // железная дорога за южной трибуной
          rect(-SZ / 2, rz, SZ / 2, rz + 20, '#7a7164');
          for (const z of [5, 9.6, 14]) for (const e of [-0.8, 0.8]) rect(-SZ / 2, rz + z + e - 0.12, SZ / 2, rz + z + e + 0.12, '#34302c');
        }
        if (ot) {
          // платформа и канал на востоке
          rect(-20, 98, 90, 104, '#b9b6ab');
          for (const [c, l] of [['#a5a193', 24], ['#2f5666', 20]]) {
            x.strokeStyle = c;
            x.lineWidth = l * k;
            x.beginPath();
            x.moveTo(X_(236), X_(-SZ / 2));
            x.lineTo(X_(236), X_(60));
            x.quadraticCurveTo(X_(236), X_(96), X_(300), X_(96));
            x.lineTo(X_(SZ / 2), X_(96));
            x.stroke();
          }
        }
        // вода у стадиона и мосты
        for (const w of WET) {
          rect(w[0] - 3, w[1] - 3, w[2] + 3, w[3] + 3, '#b3afa3');
          rect(...w, '#2f5666');
        }
        if (WET.length) for (const g of [-330, 330]) (road(g, -SZ / 2, g, SZ / 2), sea.some(q => q === 'E' || q === 'W') && road(-SZ / 2, g, SZ / 2, g));
        if (o.std.w && o.std.w.nw) rect(SITE[0] - 200, SITE[1] - 172, SITE[0] + 200, SITE[1] + 172, '#8f7a5c');
        if (o.oldPitch) {
          // на месте прежнего стадиона осталось поле
          rect(SITE[0] * -1 - 62, SITE[1] * -1 - 44, SITE[0] * -1 + 62, SITE[1] * -1 + 44, '#4c8a3c');
          x.strokeStyle = '#fff';
          x.lineWidth = 0.5 * k;
          x.strokeRect(X_(-SITE[0] - 52.5), X_(-SITE[1] - 34), 105 * k, 68 * k);
          x.beginPath();
          x.arc(X_(-SITE[0]), X_(-SITE[1]), 9.15 * k, 0, 7);
          x.stroke();
        }
        // под стадионом темно, у стен мягкая тень
        const m = X.sh ? 0.55 : 1,
          g = x.createRadialGradient(X_(0), X_(0), 40 * k, X_(0), X_(0), (hx + 22) * k);
        g.addColorStop(0, `rgba(0,0,0,${0.62 * m})`);
        g.addColorStop(0.66, `rgba(0,0,0,${0.4 * m})`);
        g.addColorStop(0.84, `rgba(0,0,0,${0.1 * m})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.save();
        x.translate(X_(0), X_(0));
        x.scale(1, hz / hx);
        x.translate(-X_(0), -X_(0));
        x.fillRect(X_(-hx - 30), X_(-hx - 30), (hx + 30) * 2 * k, (hx + 30) * 2 * k);
        x.restore();
      }),
      t = new T.CanvasTexture(land);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const LU = this.arena.LU,
      snow = this.snow;
    const pg = new T.PlaneGeometry(7000, 7000),
      U = pg.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, 0.5 + ((U.getX(i) - 0.5) * 7000) / SZ, 0.5 + ((U.getY(i) - 0.5) * 7000) / SZ);
    pg.rotateX(-Math.PI / 2);
    pg.translate(0, -0.12, 0);
    this.mesh(pg, groundMat(LU, t, X, { hx, hz, snow, wet: this.wet }), -9);
    this.s.add(hills(LU, X, R() * 6));
    // дома
    const sk = new Skin(),
      free = (x, z, e = 0) =>
        !(Math.abs(x) < hx + 18 + e && Math.abs(z) < hz + 18 + e) && !(Math.abs(x) < 14 + e && Math.abs(z) < 200) && !(Math.abs(z) < 14 + e && Math.abs(x) < 200) && !wet(x, z, 4 + e) && !inLot(x, z) && !(rz && z > rz - 12 - e && z < rz + 30 + e) && !(ot && Math.abs(x - 236) < 14 + e && z < 100) && !(o.oldPitch && Math.abs(x + SITE[0]) < 80 && Math.abs(z + SITE[1]) < 62) && !this.parks.some(q => x > q[0] - e && x < q[2] + e && z > q[1] - e && z < q[3] + e && e > 0),
      road = v => GR.some(g => Math.abs(v - g) < 15),
      BR = ['#8d5342', '#9a6450', '#7b4a3c', '#a8765d'],
      LG = ['#c4bfb4', '#a4aab0', '#d3ccbd', '#8d959c', '#b8a68e'],
      brit = ot || small || /^(eng|anf|stj|avi|stb|cra|ell|sol|vic|eve|cel|ibr)$/.test(o.std.t);
    if (brit)
      // ряды кирпичных домов с двускатными крышами
      for (let z = ot ? 150 : hz + 60; z < 320; z += 26)
        for (let x = -300; x < 300; x += 8.4) {
          if (road(x) || road(z) || !free(x, z, 4) || Math.floor((x + 300) / 100) % 3 === 2) continue;
          const c = BR[Math.floor(z / 26) & 3],
            y = 6.2,
            d = 4.6;
          sk.box(x, 0, z, 8.4, y, 9.2, c, 4);
          sk.quad([x - 4.2, y, z + d], [x + 4.2, y, z + d], [x + 4.2, y + 3.2, z], [x - 4.2, y + 3.2, z], '#5a4f4c', 7);
          sk.quad([x + 4.2, y, z - d], [x - 4.2, y, z - d], [x - 4.2, y + 3.2, z], [x + 4.2, y + 3.2, z], '#5a4f4c', 7);
          if (R() < 0.6) sk.box(x + 2.6, y + 2, z + 0.8, 0.8, 2.6, 1.1, '#7b4a3c');
        }
    for (let i = 0; i < (small ? 110 : 430); i++) {
      const e = i > (small ? 60 : 250) ? 2100 : 1100,
        x = (R() - 0.5) * e,
        z = (R() - 0.5) * e,
        d = Math.hypot(x, z),
        w = 16 + R() * 28,
        g = 14 + R() * 24,
        h = small ? 6 + R() * 6 : d > 300 ? 9 + R() * R() * R() * 76 : 8 + R() * 12;
      if (road(x) || road(z) || !free(x, z, 22) || (brit && z > hz + 40 && z < 334 && Math.abs(x) < 314)) continue;
      if (cars.some(c => Math.abs(c[0] - x) < w / 2 + 6 && Math.abs(c[1] - z) < g / 2 + 6)) continue;
      const q = R(),
        c = q < 0.4 ? BR[(R() * 4) | 0] : LG[(R() * 5) | 0];
      sk.box(x, 0, z, w, h, g, c, q < 0.62 ? 4 : q < 0.82 ? 2 : 1, 0, ['#6d6f70', '#7d7a72', '#5b5f63'][i % 3]);
      if (d < 620) {
        // бортик и надстройка на крыше
        sk.box(x, h, z, w - 1.4, 0.5, g - 1.4, '#8c8d8a', 0, 0, ['#5d6062', '#6f6c66', '#777a7b'][i % 3]);
        if (h > 8) sk.box(x + (R() - 0.5) * w * 0.4, h + 0.5, z + (R() - 0.5) * g * 0.4, 5, 2.4, 4, '#9a9c9c', 1);
        if (h > 24) sk.box(x, h + 0.5, z, w * 0.5, 4, g * 0.5, c, 1);
      }
    }
    const CC = ['#d8dadb', '#25282c', '#8f959b', '#9c2b2b', '#2d4d78', '#e9e9e6', '#4b4f54'];
    for (const [x, z] of cars.slice(0, 420)) {
      const c = CC[(R() * 7) | 0];
      sk.box(x, 0.25, z, 1.8, 0.75, 4.2, c);
      sk.box(x, 1, z - 0.2, 1.5, 0.55, 2.1, '#1d2328', 0, 0, c);
    }
    if (ot) {
      for (let i = 0; i < 4; i++) {
        sk.box(-34 + i * 24, 0.9, 109, 23, 3, 2.9, '#d9d432', 0, 0, '#c9ccd0');
        sk.box(-34 + i * 24, 2, 109, 21.5, 1.1, 3, '#20262b', 0);
      }
      // три бронзовые фигуры на постаменте перед восточной трибуной
      sk.box(63 + 48, 0, 0, 4, 2.6, 7, '#6d6a66', 1);
      for (const z of [-1.8, 0, 1.8]) {
        sk.tube(63 + 48, z, 0.55, 2.6, 5, 8, '#5b4630', 0, 0.42);
        sk.tube(63 + 48, z, 0.3, 5, 5.7, 8, '#5b4630', 0);
      }
    }
    // фонари и флаги по краю площади, палатки
    const rim = (f, e) => {
      // точка на скруглённом прямоугольнике площади
      const a = f * 6.2832,
        c = Math.cos(a),
        s = Math.sin(a),
        m = Math.max(Math.abs(c) / (hx + e), Math.abs(s) / (hz + e)),
        r = 1 / m,
        d = Math.hypot(c * r, s * r) > Math.hypot(hx, hz) * 0.9 ? 0.9 : 1;
      return [c * r * d, s * r * d];
    };
    for (let i = 0; i < (small ? 10 : 34); i++) {
      const [x, z] = rim((i + 0.5) / (small ? 10 : 34), 2);
      if (wet(x, z, 1) || (rz && z > rz - 4)) continue;
      sk.beam([x, 0, z], [x, 8.6, z], 0.2, '#4d5358');
      sk.box(x, 8.5, z, 1.5, 0.25, 0.6, '#ffe2a8', 16);
      lamps.push([x, z]);
    }
    if (!small)
      for (let i = 0; i < 12; i++) {
        const s = i < 6 ? 1 : -1,
          z = ((i % 6) - 2.5) * 7,
          x = s * (hx + 3),
          c = i % 3 === 0 ? o.c2 : i % 3 === 1 ? o.c1 : '#f2f3f4';
        if (wet(x, z, 1)) continue;
        sk.beam([x, 0, z], [x, 13, z], 0.18, '#dfe3e6');
        for (let j = 0; j < 3; j++) {
          const w = v => 0.35 * Math.sin(v * 2.1 + i);
          sk.two([x + 0.1 + j * 1.3, 10.4 - j * 0.12, z + w(j)], [x + 1.4 + j * 1.3, 10.28 - j * 0.12, z + w(j + 1)], [x + 1.4 + j * 1.3, 12.7 - j * 0.12, z + w(j + 1)], [x + 0.1 + j * 1.3, 12.8 - j * 0.12, z + w(j)], c, 0);
        }
      }
    for (let i = 0; i < (small ? 3 : 14); i++) {
      const [x, z] = rim(R(), -7);
      if (wet(x, z, 2) || (rz && z > rz - 6)) continue;
      sk.box(x, 0, z, 3.4, 2.3, 3.4, '#eceae4', 0);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sk.quad([x + a * 2.1 - b * 2.1, 2.3, z + b * 2.1 + a * 2.1], [x + a * 2.1 + b * 2.1, 2.3, z + b * 2.1 - a * 2.1], [x, 4, z], [x, 4, z], i % 2 ? o.c1 : '#f4f4f1', 0);
    }
    const city = this.mesh(sk.done(), new T.ShaderMaterial({ vertexShader: SKIN_VS, fragmentShader: SKIN_FS, defines: X.sh ? { EXT: 1, SH: 1 } : { EXT: 1 }, uniforms: { ...this.arena.U, ...LU } }), -7);
    // деревья: вдоль улиц, в парках и просто так
    const TR = [],
      tree = (x, z, h) => free(x, z, -6) && !cars.some(c => Math.abs(c[0] - x) < 5 && Math.abs(c[1] - z) < 6) && TR.push([x, z, h || 7 + R() * 5, R() * 6.3, R(), R()]);
    for (const g of GR.slice(1, 5)) for (let i = -330; i < 330; i += small ? 26 : 17) for (const e of [-10.5, 10.5]) (!road(i) && tree(g + e, i + R() * 3, 6.5 + R() * 2.5), hor.includes(g) && !road(i) && tree(i + R() * 3, g + e, 6.5 + R() * 2.5));
    for (const q of this.parks) for (let i = 0; i < 16; i++) ((x, z) => !road(x) && !road(z) && tree(x, z))(lerp(q[0], q[2], R()), lerp(q[1], q[3], R()));
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let n = 0; n < 5; n++) ((x, z) => !wet(x, z, 1) && !(rz && z > rz - 6) && !(nw && inLot(x, z)) && TR.push([x, z, 6 + R() * 2.5, R() * 6, R(), 0.2]))(i * (hx - 16) + (n - 2) * 5.4, j * (hz - 14) + (n % 2 ? 5 : -5));
    for (let i = 0, n = 0; i < (small ? 240 : 150) && n < 3000; n++) {
      const x = (R() - 0.5) * 820,
        z = (R() - 0.5) * 820;
      if (!road(x) && !road(z) && tree(x, z)) i++;
    }
    const woods = trees(LU, X, TR.slice(0, 520), { snow });
    this.s.add(woods);
    this.yd = [city, woods];
    this.walk(R, { hx, hz, small, GR, hor, wet, rz, ot, inLot });
    if (X.nt > 0.4) this.s.add(glow(X, P.s.N ? P.s.N.Y * 0.8 : 20, hx));
  }
  // болельщики идут ко входам, по улицам едут машины и автобусы
  walk(R, { hx, hz, small, GR, hor, wet, rz, ot, inLot }) {
    const o = this.o,
      X = this.X,
      LU = this.arena.LU,
      col = h => {
        const c = new T.Color(h);
        return [c.r, c.g, c.b];
      },
      C = [o.c1, o.c1, o.c1, o.c2, '#20242b', '#3a3f48', '#6a6f78', '#28364e', '#8b8478'].map(col),
      G = this.arena.gates || [],
      ok = (x, z) => !wet(x, z, 1) && !(rz && z > rz - 3) && !inLot(x, z),
      M = [];
    for (let i = 0; i < (small ? 90 : 620) && G.length; i++) {
      const [gx, gz, nx, nz] = G[(R() * G.length) | 0],
        a = Math.atan2(nz, nx) + (R() - 0.5) * 1.9,
        l = 7 + R() * R() * 46,
        x = gx + nx * 2 + Math.cos(a) * l,
        z = gz + nz * 2 + Math.sin(a) * l,
        d = Math.hypot(gx + nx * 1.5 - x, gz + nz * 1.5 - z);
      if (!ok(x, z)) continue;
      // часть людей стоит у входа и ждёт
      const st = R() < 0.28;
      M.push([st ? x : x, z, (gx + nx * 1.5 - x) / d, (gz + nz * 1.5 - z) / d, Math.max(3, d), R() * d, st ? 0 : 0.9 + R() * 0.7, st ? 0 : 0.05, ...C[(R() * 9) | 0]]);
    }
    // по дорожкам от улиц
    if (!small)
      for (let i = 0; i < 180; i++) {
        const s = R() < 0.5 ? 1 : -1,
          v = R() < 0.6,
          e = (R() - 0.5) * 15,
          b = v ? hx - 6 : hz - 6,
          l = 188 - b,
          p = v ? [s * 188, e] : [e, s * 188];
        if (l < 10 || !ok(...p) || (ot && !v && s > 0)) continue;
        M.push([...p, v ? -s : 0, v ? 0 : -s, l, R() * l, 1 + R() * 0.6, 0.05, ...C[(R() * 9) | 0]]);
      }
    this.mv = [];
    if (M.length) this.mv.push(movers(LU, X, 'man', M));
    const V = [],
      B = [],
      K = ['#d8dadb', '#25282c', '#8f959b', '#9c2b2b', '#2d4d78', '#e9e9e6'].map(col);
    for (const g of GR)
      for (const e of [-3, 3])
        for (let i = 0; i < (small ? 2 : 6); i++) {
          const w = e > 0 ? 1 : -1;

          if (!wet(g, 0) && !inLot(g, SITE[1])) (R() < 0.12 ? B : V).push([g + e, w * 540, 0, -w, 1080, R() * 1080, 9 + R() * 5, 0, ...K[(R() * 6) | 0]]);
          if (hor.includes(g) && !wet(0, g) && !inLot(SITE[0], g)) (R() < 0.12 ? B : V).push([-w * 540, g + e, w, 0, 1080, R() * 1080, 9 + R() * 5, 0, ...K[(R() * 6) | 0]]);
        }
    // автобусы команд и болельщиков у стадиона
    if (!small) for (let i = 0; i < 5; i++) ((x, z) => ok(x, z) && B.push([x, z, 1, 0, 3, 1.5, 0, 0, ...(i ? K[5] : col(o.c1))]))(-hx + 24 + i * 15, -hz + 2);
    if (V.length) this.mv.push(movers(LU, X, 'car', V));
    if (B.length) this.mv.push(movers(LU, X, 'bus', B));
    this.s.add(...this.mv);
  }
  // ---------- камера ----------
  mode(m) {
    this.m = m;
    this.t0 = this.time;
    this.look2 = m === 'tri' ? { yaw: 0.18, pit: -0.16 } : { yaw: 0, pit: 0.14 };
  }
  drag(dx, dy) {
    this.idle = 0;
    if (this.m === 'fly' || this.m === 'pro') return;
    if (this.m === 'out') {
      this.v.yaw -= dx * 3.2;
      this.v.pit = cl(this.v.pit + dy * 1.6, 0.05, 1.25);
    } else {
      this.look2.yaw += dx * 2.2;
      this.look2.pit = cl(this.look2.pit + dy * 1.3, -0.7, 0.8);
    }
  }
  zoom(k) {
    this.idle = 0;
    if (this.m === 'out') this.v.r = cl(this.v.r * k, 120, this.arena.P.tent ? 520 : 430);
  }
  eye(dt) {
    const c = this.c,
      P = this.arena.P,
      N = P.s.N || P.s.W,
      far = P.tent ? 1.5 : P.track ? 1.2 : P.small ? 0.62 : 1;
    this.idle += dt;
    if (this.m === 'out') {
      if (this.idle > 4) this.v.yaw += dt * 0.055;
      const v = this.v,
        r = v.r * far,
        a = this.pin || [0, 0];
      this.fov(38);
      c.position.set(a[0] + Math.sin(v.yaw) * Math.cos(v.pit) * r, 6 + Math.sin(v.pit) * r, a[1] + Math.cos(v.yaw) * Math.cos(v.pit) * r);
      c.lookAt(a[0], P.tent ? 34 : 12, a[1]);
    } else if (this.m === 'fly' || this.m === 'pro') {
      const t = this.time - this.t0,
        K = this.m === 'pro' ? pro(P, N, this.pv || 0) : fly(P, N),
        n = K.length - 1,
        f = (this.m === 'pro' ? soft(cl(t / this.flyT, 0, 0.9999)) : cl(t / this.flyT, 0, 0.9999)) * n,
        i = Math.floor(f),
        q = f - i,
        g = j => K[cl(j, 0, n)],
        cr = k => {
          const [a, b, d, e] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]];
          return 0.5 * (2 * b + (d - a) * q + (2 * a - 5 * b + 4 * d - e) * q * q + (3 * b - a - 3 * d + e) * q * q * q);
        };
      this.fov(cr(6));
      c.position.set(cr(0), cr(1), cr(2));
      c.lookAt(cr(3), cr(4), cr(5));
      if (t > this.flyT) this.flown = 1;
    } else {
      // с поля и с трибуны: стоим и осматриваемся
      const s = this.look2;
      let x = 0,
        y = 1.75,
        z = 6,
        a = Math.PI;
      if (this.m === 'tri') {
        const pf = P.s.W || P.s.N,
          t = pf.t[pf.t.length > 1 ? 1 : 0],
          w = !!P.s.W,
          e = Math.round(t.n * 0.45),
          d = t.d + e * t.dd,
          g = at(P.ring[w ? 'W' : 'N'][w ? 3 : 5], d, t.y + e * t.dy + 1.25);
        [x, y, z] = g;
        a = w ? Math.PI / 2 : 0;
      }
      this.fov(this.m === 'tri' ? 62 : 66);
      c.position.set(x, y, z);
      const Y = a + s.yaw;
      c.lookAt(x + Math.sin(Y) * Math.cos(s.pit), y + Math.sin(s.pit), z + Math.cos(Y) * Math.cos(s.pit));
    }
  }
  free() {
    if (this.sun) this.sun.drop();
    super.free();
  }
  warm() {
    this.eye(0);
    this.r.compile(this.s, this.c);
  }
  render(dt) {
    this.time += dt;
    this.eye(dt);
    this.arena.step(this.time, dt, this.joy || 0, 30);
    if (this.site) this.site.turn(this.time);
    for (const q of this.mv || []) q.material.uniforms.uT.value = this.time;
    this.sky.material.uniforms.uT.value = this.time;
    this.sky.position.copy(this.c.position);
    if (this.lU) this.lU.uT.value = this.time;
    if (this.rU) {
      this.rU.uT.value = this.time;
      this.c.getWorldDirection(this.rU.uF.value);
      this.rU.uC.value.copy(this.c.position).addScaledVector(this.rU.uF.value, 9);
    }
    // изнутри близко, снаружи далеко: иначе дальние плоскости мерцают
    const n = this.m === 'out' ? 8 : 0.6;
    if (this.c.near !== n) {
      this.c.near = n;
      this.c.updateProjectionMatrix();
    }
    this.r.render(this.s, this.c);
  }
}
// мягкий старт и остановка
const soft = t => t - (Math.sin(t * 6.2832) / 6.2832) * 0.55;
// перед матчем: стадион виден сверху, путь короткий. Три варианта, чтобы не приедалось
const pro = (P, N, v) => {
  const k = P.tent ? 1.6 : P.small ? 0.66 : cl((P.R[0] + N.D + (P.form ? P.form.b * 0.5 : 0)) / 100, 0.8, 1.4),
    y = N.Y + (P.tent ? 60 : 0);
  return [
    // сверху по спирали вниз
    [
      [70 * k, 300 * k + y, 120 * k, 0, 0, -6, 40],
      [165 * k, 200 * k + y, 150 * k, 0, 4, 0, 40],
      [205 * k, 116 * k + y, 30 * k, 0, 4, 0, 42],
      [130 * k, 96 * k + y, -105 * k, 0, 2, 0, 45],
      [4, 100 * k + y, -100 * k, 0, 0, 0, 46],
    ],
    // от города над улицей к стадиону, затем вверх над полем
    [
      [330 * k, 70 * k + y, 215 * k, 0, 18, 0, 38],
      [240 * k, 76 * k + y, 165 * k, 0, 12, 0, 39],
      [145 * k, 100 * k + y, 125 * k, 0, 4, 0, 42],
      [54 * k, 124 * k + y, 80 * k, 0, 0, 0, 45],
      [6, 140 * k + y, 34 * k, 0, 0, -2, 44],
    ],
    // полукруг вокруг и подъём
    [
      [-215 * k, 108 * k + y, 140 * k, 0, 8, 0, 40],
      [-66 * k, 106 * k + y, 215 * k, 0, 6, 0, 41],
      [118 * k, 112 * k + y, 160 * k, 0, 3, 0, 42],
      [136 * k, 122 * k + y, 30 * k, 0, 0, 0, 44],
      [60 * k, 130 * k + y, 20 * k, 0, 0, 0, 45],
    ],
  ][v % 3];
};
// облёт: издали, вдоль фасада, над крышей, внутрь, к центру поля
const fly = (P, N) => {
  const k = P.tent ? 1.75 : P.track ? 1.25 : 1,
    y = N.Y,
    D = N.D;
  return [
    [250 * k, 120 * k, 250 * k, 0, 10, 0, 40],
    [235 * k, 52 * k, 95 * k, 0, 18, -5, 42],
    [170 * k, 15 * k, -70 * k, 40, 14, -20, 48],
    [40 * k, 26 + y * 0.3, -165 * k, -10, y * 0.6, -40, 50],
    [-120 * k, y + 34, -120 * k, 10, 8, 0, 48],
    [-92, y + (P.tent ? 7 : 16), -4, 40, 0, 6, 52],
    [-46, y * 0.62 + 4, 12, 45, y * 0.3, -18, 56],
    [-6, 9, 22, 20, y * 0.42, -45, 58],
    [8, 3.2, 14, -6, y * 0.38, -45 - D * 0.3, 58],
  ];
};
export { SITE as STSITE };
