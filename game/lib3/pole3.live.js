// Живой матч: судьи, скамейки, тренеры, врачи и короткие сцены. Всё здесь только показ: движок об этом не знает.
// Время сцены это время показа S.now. Люди у поля живут в S.figs с номерами от 100, их ведёт Crew, а не лента матча.
import * as T from 'three';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  },
  sin = Math.sin,
  cos = Math.cos,
  rnd = (a, b) => a + Math.random() * (b - a),
  pick = L => L[(Math.random() * L.length) | 0],
  to = (f, g) => Math.atan2(g.x - f.x, g.z - f.z);

// номера людей у поля
export const REF = 100,
  AR = [101, 102],
  FOUR = 103,
  COACH = [104, 105],
  MED = [106, 107],
  SUB = 110; // дальше 110..119 хозяева, 120..129 гости
const BZ = -37.35, // скамейка
  LZ = -35.1; // бровка
export const seatX = (i, j) => (i ? 1 : -1) * (5.6 + j * 0.92);

export class Crew {
  constructor(S) {
    this.S = S;
    this.sc = [];
    this.last = -1;
    this.mood = [0, 0];
    this.nx = [0, 0];
    this.camT = 0;
  }
  // ---------- предметы ----------
  props(o) {
    const S = this.S,
      A = S.L.amb.map(v => v * (0.55 + S.L.st * 0.6)),
      col = (h, k = 1) => {
        const c = new T.Color(h);
        return [c.r * A[0] * k, c.g * A[1] * k, c.b * A[2] * k];
      },
      P = [],
      C = [],
      I = [],
      box = (x0, y0, z0, x1, y1, z1, h) => {
        // шесть граней со своей яркостью: без света, но объём виден
        const c = [x0, x1],
          d = [y0, y1],
          e = [z0, z1];
        for (const [ax, s, k] of [
          [0, 0, 0.6],
          [0, 1, 0.6],
          [1, 0, 0.3],
          [1, 1, 1],
          [2, 0, 0.5],
          [2, 1, 0.8],
        ]) {
          const b = P.length / 3,
            q = col(h, k);
          for (const [u, v] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ]) {
            const p = ax === 0 ? [c[s], d[u], e[v]] : ax === 1 ? [c[u], d[s], e[v]] : [c[u], d[v], e[s]];
            P.push(...p);
            C.push(...q);
          }
          I.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      },
      gl = [];
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        a = Math.min(s * 5, s * 13.2),
        b = Math.max(s * 5, s * 13.2),
        c = '#' + new T.Color(o.col[i]).multiplyScalar(0.55).getHexString();
      box(a, 0, -38.35, b, 0.025, -36.6, '#2A2F36');
      for (let j = 0; j < 9; j++) {
        const x = s * (5.6 + j * 0.92);
        box(x - 0.24, 0.36, -37.75, x + 0.24, 0.46, -37.22, c);
        box(x - 0.24, 0.46, -37.86, x + 0.24, 1.22, -37.74, c);
        box(x - 0.05, 0.02, -37.55, x + 0.05, 0.36, -37.45, '#3A4048');
      }
      box(a, 2.1, -38.4, b, 2.18, -36.75, '#C9CED3');
      for (const x of [a, b - 0.06]) box(x, 0.1, -38.4, x + 0.06, 2.1, -38.3, '#C9CED3');
      gl.push(a, 0.12, -38.32, b, 0.12, -38.32, b, 2.1, -38.32, a, 2.1, -38.32);
      for (const x of [a, b]) gl.push(x, 0.12, -38.32, x, 0.12, -36.9, x, 2.1, -36.9, x, 2.1, -38.32);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const add = (geo, mat, ord) => {
      const m = new T.Mesh(geo, mat);
      m.renderOrder = ord;
      m.frustumCulled = false;
      S.s.add(m);
      return m;
    };
    this.bench = add(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 3);
    const q = new T.BufferGeometry(),
      qi = [];
    for (let k = 0; k < gl.length / 12; k++) qi.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    q.setAttribute('position', new T.Float32BufferAttribute(gl, 3));
    q.setIndex(qi);
    add(q, new T.MeshBasicMaterial({ color: '#BFD6E6', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }), 5);
    // флажки помощников: древко и полотно в клетку
    const fg = (() => {
      const p = [],
        c = [],
        ix = [],
        quad = (a, b, w, k) => {
          const n = p.length / 3;
          p.push(...a, ...b, ...w, ...k);
          return n;
        },
        put = (n, h) => {
          const z = col(h, 1.2);
          for (let i = 0; i < 4; i++) c.push(...z);
          ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
        };
      for (const [dx, dz] of [
        [0.011, 0],
        [0, 0.011],
      ])
        put(quad([-dx, 0, -dz], [dx, 0, dz], [dx, 0.56, dz], [-dx, 0.56, -dz]), '#E9E9E4');
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const x = i * 0.2,
            y = 0.2 + j * 0.17;
          put(quad([x, y, 0.02 * i], [x + 0.2, y - 0.01, 0.05 * i + 0.03], [x + 0.2, y + 0.16, 0.05 * i + 0.03], [x, y + 0.17, 0.02 * i]), (i + j) % 2 ? '#F5D21A' : '#E3372B');
        }
      const q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      q.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      q.setIndex(ix);
      return q;
    })();
    const fm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    this.flags = [add(fg, fm, 4), add(fg.clone(), fm, 4)];
    this.card = add(new T.PlaneGeometry(0.1, 0.14), new T.MeshBasicMaterial({ color: '#FFD21F', side: T.DoubleSide }), 4);
    this.bc = document.createElement('canvas');
    this.bc.width = 256;
    this.bc.height = 128;
    this.bt = new T.CanvasTexture(this.bc);
    this.bt.colorSpace = T.SRGBColorSpace;
    this.board = add(new T.PlaneGeometry(0.86, 0.43), new T.MeshBasicMaterial({ map: this.bt, side: T.DoubleSide }), 4);
    for (const m of [this.card, this.board, ...this.flags]) m.visible = false;
  }
  num(a, b) {
    const x = this.bc.getContext('2d');
    x.fillStyle = '#0B0D10';
    x.fillRect(0, 0, 256, 128);
    x.strokeStyle = '#3B424B';
    x.lineWidth = 8;
    x.strokeRect(4, 4, 248, 120);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '900 86px "Flex Wide","Roboto Flex",sans-serif';
    x.fillStyle = '#FF3B30';
    x.fillText(a, 68, 70, 100);
    x.fillStyle = '#38E06A';
    x.fillText(b, 188, 70, 100);
    this.bt.needsUpdate = true;
  }
  f(k) {
    return this.S.fig(k);
  }
  // ---------- ходьба ----------
  // цель человека: x, z, v скорость, yaw куда смотреть стоя, near радиус покоя
  go(f, x, z, v = 5, yaw = null, near = 0.12) {
    if (!f) return;
    f.tg = { x, z, v, yaw, near };
    if (!f.drv) this.take(f);
  }
  take(f) {
    f.vp = { x: f.x, z: f.z, vx: f.vx || 0, vz: f.vz || 0 };
    f.drv = (o, t, dt) => {
      const p = f.vp,
        g = f.tg;
      if (g) {
        let dx = g.x - p.x,
          dz = g.z - p.z;
        const d = Math.hypot(dx, dz),
          far = f.mv ? g.near : Math.max(g.near, 0.05) * (g.near > 0.5 ? 2.2 : 1);
        f.mv = d > far;
        const sp = f.mv ? Math.min(g.v, Math.sqrt(2 * 3.4 * Math.max(0, d - g.near * 0.5))) : 0;
        dx = d > 1e-3 ? (dx / d) * sp : 0;
        dz = d > 1e-3 ? (dz / d) * sp : 0;
        const ax = dx - p.vx,
          az = dz - p.vz,
          a = Math.hypot(ax, az),
          k = Math.min(1, (7.5 * dt) / (a || 1));
        p.vx += ax * k;
        p.vz += az * k;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        f.fy = g.yaw;
      } else {
        p.vx = p.vz = 0;
        f.fy = f.py ?? null;
      }
      o.x = p.x;
      o.z = p.z;
      o.vx = p.vx;
      o.vz = p.vz;
      return !f.hid;
    };
  }
  put(f, x, z, yaw = null) {
    if (!f) return;
    if (!f.drv) this.take(f);
    f.vp = { x, z, vx: 0, vz: 0 };
    f.tg = { x, z, v: 1, yaw, near: 0.12 };
    f.fy = yaw;
    f.snap(x, z, yaw ?? f.yaw);
    f.on = true;
    f.v = 0;
  }
  free(f) {
    if (!f) return;
    if (f.k >= 100) return;
    f.drv = f.tg = f.vp = f.rg = f.eye = null;
    f.fy = null;
    f.lp = f.lp0 = null;
    f.hop = null;
    f.mv = 0;
  }
  // руки: функция ставит кисти каждый кадр, вес плавно приходит и уходит
  rig(f, fn, a, d) {
    if (f) f.rg = { fn, a, b: a + d };
  }
  // ---------- перемотка: все по местам ----------
  seek(t) {
    this.end();
    this.sc.length = 0;
    this.near = null;
    const S = this.S;
    for (const f of S.figs) {
      if (f.k < 100) {
        this.free(f);
        continue;
      }
      f.rg = f.hop = null;
      f.hid = 0;
      this.home(f, t);
    }
    this.flagT = [0, 0];
    this.ref = null;
  }
  // постоянное место
  home(f) {
    const S = this.S,
      B = S.ball;
    if (f.k === REF) {
      const p = this.refAt(B);
      this.put(f, p[0], p[1]);
    } else if (AR.includes(f.k)) {
      const s = f.k === AR[0] ? 1 : -1;
      this.put(f, this.line(s), s * 34.9, s > 0 ? Math.PI : 0);
    } else if (f.k === FOUR) {
      f.lp = 'stand';
      this.put(f, 0.4, -36.1, 0);
    } else if (COACH.includes(f.k)) {
      const s = f.k === COACH[0] ? -1 : 1;
      f.lp = 'stand';
      this.put(f, s * 7.5, -35.75, 0);
    } else if (MED.includes(f.k)) {
      f.lp = 'sit' + (1 + (f.k % 3));
      this.put(f, seatX(f.k - MED[0], 8), BZ, 0);
    } else if (f.k >= SUB) {
      const i = f.k >= SUB + 10 ? 1 : 0;
      f.lp = 'sit' + (1 + ((f.k * 7) % 3));
      this.put(f, seatX(i, (f.k - SUB) % 10), BZ, 0);
    }
  }
  refAt(B) {
    // сбоку и сзади от мяча, ближе к середине
    const s = B.x > 0 ? 1 : -1,
      q = clamp(Math.abs(B.x) / 30, 0, 1);
    return [clamp(B.x - s * lerp(3, 9, q), -41, 41), clamp(B.z * 0.72 + (B.z > 0 ? -7.5 : 7.5), -27, 27)];
  }
  // помощник держится на линии предпоследнего защитника
  line(s) {
    const L = this.S.figs.filter(f => f.on && f.k < 100).map(f => ({ x: f.x * s, t: f.team }));
    if (L.length < 12) return s * clamp(this.S.ball.x * s, 0, 52);
    // у этих ворот стоит та команда, чей вратарь здесь
    const g = this.S.figs.find(f => f.gk && f.on && f.k < 100 && f.x * s > 20),
      d = L.filter(q => g && q.t === g.team)
        .map(q => q.x)
        .sort((a, b) => b - a);
    return s * clamp(Math.max(d[1] || 0, this.S.ball.x * s), 0.3, 52);
  }
  // ---------- события ленты ----------
  fire(e, t) {
    const S = this.S;
    if (e.k === 'flag') {
      this.flagT[e.s > 0 ? 0 : 1] = e.te;
      this.flagK = e.f;
    } else if (e.k === 'pen') this.ref = { x: e.s * 38, z: 3, a: t + 0.15, b: t + 1.9, at: { x: e.s * 41.5, y: 0, z: 0 } };
    else if (e.k === 'place') this.set(e, t);
    else if (e.k === 'goal') {
      this.mood[e.home ? 0 : 1] = t + 6.5;
      this.mood[e.home ? 1 : 0] = -t - 5;
      if (e.joy && !this.hush) this.begin(this.joy(e), t);
    } else if (e.k === 'card') this.begin(this.cards(e), t);
    else if (e.k === 'med') this.begin(this.medic(e), t);
    else if (e.k === 'sub') this.begin(this.subs(e), t);
    else if (e.k === 'coach') this.begin(this.talk(e), t);
    else if (e.k === 'face') this.begin(this.face(e), t);
    else if (e.k === 'act' && e.kick) {
      // мяч выбит: стенка прыгает, толкотня кончается
      if (this.near && this.near.b > e.te + 0.9) this.near.b = e.te + 0.9;
      for (const f of S.figs)
        if (f.wall) {
          if (/^shot/.test(e.c)) f.hop = { a: e.te + 0.08 + Math.random() * 0.06, d: 0.52, h: 0.3 };
          f.rg && (f.rg.b = Math.min(f.rg.b, e.te + 0.75));
          f.wall = 0;
          // стенка стоит, пока мяч не пролетит
          f.hold = e.te + 0.6;
        } else if (f.jos) {
          f.jos = 0;
          f.sway = null;
          f.rg && (f.rg.b = Math.min(f.rg.b, e.te + 0.4));
        }
    }
  }
  // стандарт: стенка закрывается руками, на угловом толкаются парами
  set(e, t) {
    for (const f of this.S.figs) if (f.wall || f.jos) (f.wall = f.jos = 0), (f.rg = f.sway = null);
    const S = this.S,
      B = S.ball,
      g = B.x > 0 ? 52.5 : -52.5;
    this.near = null;
    if (e.wall && e.wall.length) {
      const l = Math.hypot(g - e.x, e.z) || 1,
        x = (g - e.x) / l,
        z = -e.z / l;
      this.near = { a: t, b: t + 9, c: { p: S.V(e.x - x * 8.5 + z * 2.6, 2.5, e.z - z * 8.5 - x * 2.6), t: S.V(e.x + x * 9, 1.1, e.z + z * 9), f: 36, key: 'fk' } };
    } else if (e.jos && e.jos.length > 2) {
      const L = e.jos.map(q => this.f(q[0])).filter(Boolean),
        x = L.reduce((s, f) => s + f.x, 0) / (L.length || 1),
        z = L.reduce((s, f) => s + f.z, 0) / (L.length || 1);
      this.near = { a: t, b: t + 1.5, c: { p: S.V(x * 0.8, 2.6, z + 11), t: S.V(x, 1.1, z), f: 34, key: 'ck' } };
    }
    for (const k of e.wall || []) {
      const f = this.f(k);
      if (!f) continue;
      f.wall = 1;
      this.rig(f, wallArms, t - 0.3, 60);
    }
    for (const [a, b] of e.jos || []) {
      const p = this.f(a),
        q = this.f(b);
      if (!p || !q) continue;
      const w = rnd(3, 4.6),
        h = rnd(0, 6);
      p.jos = q.jos = 1;
      p.sway = u => [sin(u * w + h) * 0.13, cos(u * w * 0.7 + h) * 0.1, sin(u * w * 0.5 + h) * 0.25];
      q.sway = u => [sin(u * w + h - 0.7) * 0.15, cos(u * w * 0.7 + h - 0.6) * 0.12, sin(u * w * 0.5 + h + 1) * 0.25];
      this.rig(p, push(q, 0), t - 0.2, 60);
      this.rig(q, push(p, 1), t - 0.2, 60);
    }
  }
  // ---------- сцены ----------
  begin(s, t) {
    if (!s) return;
    if (this.sc.length && t < this.sc[0].t0 + this.sc[0].d) {
      this.sc.push(s);
      return;
    }
    this.end();
    s.t0 = t;
    this.sc = [s].concat(this.sc.slice(1));
    s.start && s.start(t);
  }
  end() {
    const s = this.sc[0];
    if (s && s.stop) s.stop();
    this.card && (this.card.visible = this.board.visible = false);
  }
  busy() {
    return this.sc.length;
  }
  step(dt, t) {
    const S = this.S,
      B = S.ball;
    this.now = t;
    let s = this.sc[0];
    if (s && t >= s.t0 + s.d) {
      this.end();
      this.sc.shift();
      s = this.sc[0];
      if (s) {
        s.t0 = t;
        s.start && s.start(t);
      }
    }
    if (s) s.step && s.step(t - s.t0, t, dt);
    // судья
    const r = this.f(REF);
    if (r && !(s && s.ref) && !this.hush) {
      const R = this.ref;
      if (R && t < R.b) {
        this.go(r, R.x, R.z, 7);
        if (!R.on) {
          R.on = 1;
          this.rig(r, point(R.at), R.a, R.b - R.a);
        }
      } else {
        this.ref = null;
        const p = this.refAt(B),
          d = Math.hypot(p[0] - r.x, p[1] - r.z);
        this.go(r, p[0], p[1], d > 14 ? 7.2 : d > 7 ? 5 : 2.6, null, 2.2);
      }
    }
    // помощники
    AR.forEach((k, n) => {
      const f = this.f(k);
      if (!f || (s && s.ars)) return;
      const q = n ? -1 : 1,
        x = this.line(q),
        d = Math.abs(x - f.x);
      this.go(f, x, q * 34.9, d > 8 ? 7.4 : d > 3 ? 5 : 2.4, q > 0 ? Math.PI : 0, 0.7);
      const u = t - (this.flagT || [0, 0])[n];
      if (u >= 0 && u < 0.1 && (!f.rg || t > f.rg.b)) this.rig(f, this.flagK === 'up' ? flagUp(1) : flagSide(q), t, 1.7);
    });
    // тренеры
    COACH.forEach((k, i) => {
      const f = this.f(k);
      if (!f || (s && s.co === i)) return;
      const m = this.mood[i],
        sx = i ? 1 : -1;
      if (m > t && t > m - 6.5) {
        f.lp = (t * 0.3 + i) % 2 < 1 ? 'joy1' : 'joy2';
        this.go(f, sx * 7, -35.2, 3, 0);
      } else if (m < 0 && -m > t && t > -m - 5) {
        f.lp = 'angry';
      } else if (t > this.nx[i]) {
        this.nx[i] = t + rnd(4, 9);
        f.lp = pick(['stand', 'stand', 'talk', 'sure', 'talk']);
        this.go(f, clamp(sx * rnd(5, 12) * 0.8 + B.x * 0.05, sx > 0 ? 4 : -13, sx > 0 ? 13 : -4), rnd(-35.9, -35.2), 1.5, rnd(-0.3, 0.3), 0.3);
      }
    });
    // скамейка: на голе своей команды вскакивает
    for (const f of S.figs) {
      if (f.k < SUB || f.hid) continue;
      const i = f.k >= SUB + 10 ? 1 : 0,
        j = (f.k - SUB) % 10,
        u = this.mood[i] - 6.5,
        up = this.mood[i] > t && t > u + 0.25 + (j % 4) * 0.12;
      if (up && !f.st) {
        f.st = 1;
        f.lp = j % 2 ? 'joy1' : 'joy2';
        this.go(f, seatX(i, j) + rnd(-0.2, 0.2), -36.1 + (j % 3) * 0.2, 2.6, 0);
      } else if (!up && f.st && t > this.mood[i]) {
        // возвращаются спиной к скамейке
        f.st = 0;
        f.lp = 'stand';
        this.go(f, seatX(i, j), BZ + 0.35, 1.3, 0, 0.05);
        f.sit = t + 1.7;
      } else if (f.sit && t > f.sit) {
        f.sit = 0;
        f.lp = 'sit' + (1 + ((f.k * 7) % 3));
        this.go(f, seatX(i, j), BZ, 1, 0, 0.02);
      }
    }
  }
  // камера сцены или null
  shot() {
    const s = this.sc[0];
    if (s && s.cam) return s.cam(this.now - s.t0);
    // стандарт вблизи: стенка из-за спины бьющего, толкотня в штрафной
    const c = this.near;
    return c && this.now >= c.a && this.now < c.b ? c.c : null;
  }
  // место камеры, откуда людей не закрывают другие
  see(at, r, h, skip, pref) {
    let best = null,
      bs = -1e9;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        x = at.x + sin(a) * r,
        z = at.z + cos(a) * r;
      if (Math.abs(x) > 56 || Math.abs(z) > 37.5) continue;
      let v = pref !== undefined ? cos(a - pref) * 1.4 : cos(a) * 1.2;
      for (const f of this.S.figs) {
        if (!f.on || skip.includes(f)) continue;
        const u = clamp(((f.x - x) * (at.x - x) + (f.z - z) * (at.z - z)) / (r * r), 0, 0.96),
          d = Math.hypot(f.x - x - (at.x - x) * u, f.z - z - (at.z - z) * u);
        if (d < 0.9) v -= 3 * (0.9 - d);
      }
      if (v > bs) {
        bs = v;
        best = [x, z];
      }
    }
    return this.S.V(best ? best[0] : at.x, h, best ? best[1] : at.z + r);
  }
  // лицо крупно: камера на уровне глаз перед тем, кого не закрывают. L: кого можно показать, первый предпочтительнее
  mug(L) {
    const S = this.S,
      H = S.K.bones.indexOf('Bip01_Head'),
      q = new T.Quaternion(),
      v = new T.Vector3();
    let best = null,
      bs = -0.9;
    L.forEach((f, n) => {
      if (!f || !f.on) return;
      // кого нет в кадре, того поза старая: место и поворот берутся у самого человека
      const ok = f.posed && Math.hypot(f.wp[H * 3] - f.x, f.wp[H * 3 + 2] - f.z) < 0.9;
      if (ok ? f.wp[H * 3 + 1] < 1.3 : f.act) return;
      const p = ok ? [f.wp[H * 3], f.wp[H * 3 + 1] + 0.07, f.wp[H * 3 + 2]] : [f.x, 1.66 * f.sc, f.z];
      // куда смотрит лицо: сама кость головы наклонена
      v.set(0.151, 0.989, 0).applyQuaternion(q.set(f.wq[H * 4], f.wq[H * 4 + 1], f.wq[H * 4 + 2], f.wq[H * 4 + 3]));
      if (!ok) v.set(sin(f.yaw), 0, cos(f.yaw));
      const a0 = Math.atan2(v.x, v.z);
      // поднятые руки закрывают лицо сбоку: такого снимаем почти спереди
      const hi = f.up || f.rg ? 0.1 : 0.4;
      for (const da of [0.4, -0.4, 0.1, -0.1, 0.75, -0.75]) {
        const x = p[0] + sin(a0 + da) * 2.9,
          z = p[2] + cos(a0 + da) * 2.9,
          // у самых щитов камера стоит за ними на дорожке, чуть выше края щита
          far = Math.abs(x) > 56.8 || Math.abs(z) > 37.8;
        if (Math.abs(x) > 59.6 || Math.abs(z) > 40.6) continue;
        // второй вариант повыше: через головы тех, кто обступил
        for (const el of [0, 0.85, 1.2]) {
          let w = (far ? -0.1 : 0) - el * 0.35 - Math.abs(Math.abs(da) - hi) * 0.6 - n * 0.12 - (f.up ? 0.15 : 0) - Math.abs(v.y) * 0.5 - (f.hd && f.hd.go ? 0 : 0.35);
          for (const g of S.figs) {
            if (!g.on || g === f) continue;
            const top = 1.9 * g.sc,
              // поднятые руки по бокам от головы мешают меньше
              arm = g.up || g.rg ? top + 0.4 : 0;
            // где человек сейчас и куда бежит
            for (const o of g.tg ? [g, g.tg] : [g]) {
              const u = clamp(((o.x - x) * (p[0] - x) + (o.z - z) * (p[2] - z)) / 8.41, 0, 0.9),
                d = Math.hypot(o.x - x - (p[0] - x) * u, o.z - z - (p[2] - z) * u);
              const y = p[1] + el * (1 - u);
              if (d < 0.85 && y < top) w -= 3 * (0.85 - d);
              else if (d < 0.6 && y < arm) w -= 0.2;
            }
          }
          if (w > bs) {
            bs = w;
            best = { f, x: x - f.x, y: p[1], z: z - f.z, up: el ? p[1] + el : far ? 1.85 : 0 };
          }
        }
      }
    });
    return best;
  }
  // кадр с этим лицом: камера медленно подъезжает
  mugAt(m, u) {
    const S = this.S,
      H = S.K.bones.indexOf('Bip01_Head') * 3,
      f = m.f,
      w = f.wp,
      ok = Math.hypot(w[H] - f.x, w[H + 2] - f.z) < 0.9,
      hx = ok ? w[H] : f.x,
      hz = ok ? w[H + 2] : f.z,
      b = 1 - Math.exp(-u * 8);
    // на бегу камера едет рядом, а качание головы остаётся видно
    if (ok) m.y += (Math.max(1.1, w[H + 1] + 0.05) - m.y) * 0.06;
    return { p: S.V(f.x + m.x, Math.max(m.up, m.y + 0.02), f.z + m.z), t: S.V(lerp(hx, f.x, 0.35 * b), m.y, lerp(hz, f.z, 0.35 * b)), f: lerp(17, 14.5, ss(0, 2.2, u)), k: 30, kt: 30, key: 'mug' + f.k };
  }
  // досада после промаха
  face(e) {
    let m, T1 = 0;
    return {
      d: e.d,
      step: u => {
        if (!m && !T1) {
          T1 = 1;
          m = this.mug([this.f(e.id)]);
        }
      },
      cam: u => (m ? this.mugAt(m, u) : null),
    };
  }
  // карточка: судья подходит, поднимает руку
  cards(e) {
    const S = this.S,
      two = e.sec;
    let r, p, cam;
    return {
      ref: 1,
      d: two ? 4.7 : 3.5,
      start: t => {
        r = this.f(REF);
        p = this.f(e.id);
        if (r && p) this.go(r, p.x + 1.4, p.z + 0.6, 7);
      },
      step: (u, t) => {
        r = this.f(REF);
        p = this.f(e.id);
        if (!r || !p) return;
        if (u > 0.95 && !cam) {
          // смена кадра: судья уже рядом
          if (p.act) p.endAct();
          const M = { x: p.x, z: p.z };
          cam = { p: this.see(M, 5.6, 1.62, [r, p], 0), t: S.V(p.x, 1.42, p.z) };
          const a = Math.atan2(cam.p.x - p.x, cam.p.z - p.z) + 1.25,
            x = p.x + sin(a) * 1.35,
            z = p.z + cos(a) * 1.35;
          this.put(r, x, z, Math.atan2(p.x - x, p.z - z));
          this.put(p, p.x, p.z, Math.atan2(x - p.x, z - p.z));
          cam.t.set((p.x + x) / 2, 1.42, (p.z + z) / 2);
          p.lp = 'angry';
          this.rig(r, cardArm, t + 0.35, two ? 3.3 : 2.0);
        }
        if (cam && (two ? u > 2.7 : u > 2.4)) p.up = 'sad';
        const on = u > 1.45 && u < (two ? 4.5 : 3.25),
          red = two ? u > 2.95 : e.red;
        this.card.visible = !!cam && on;
        this.card.material.color.set(red ? '#E0221B' : '#FFD21F');
      },
      cam: u => cam && { p: cam.p, t: cam.t, f: 27, key: 'card' },
      stop: () => {
        if (p) {
          p.up = null;
          this.free(p);
        }
      },
    };
  }
  // врачи: игрок лежит, двое подбегают и садятся рядом
  medic(e) {
    const S = this.S;
    let p, cam, a;
    const M = () => MED.map(k => this.f(k)).filter(Boolean);
    return {
      d: 6,
      ref: 1,
      start: t => {
        p = this.f(e.id);
        if (p) {
          p.start({ c: 'fall', te: t + 0.12, id: e.id, free: 1, drag: 3, force: 1, stay: 4.1, fz: 0.95 }, t);
          a = p.yaw;
        }
      },
      step: (u, t) => {
        p = this.f(e.id);
        if (!p) return;
        const L = M(),
          r = this.f(REF);
        if (u > 1.3 && !cam) {
          const c = { x: p.x + sin(p.yaw) * 1.0, z: p.z + cos(p.yaw) * 1.0 };
          cam = { p: this.see(c, 6.2, 1.9, [...L, p, r], 0.2), t: S.V(c.x, 0.65, c.z) };
          const q = Math.atan2(cam.p.x - c.x, cam.p.z - c.z);
          L.forEach((f, i) => {
            const b = q + Math.PI + (i ? -0.75 : 0.75),
              x = c.x + sin(b) * 0.72,
              z = c.z + cos(b) * 0.72;
            this.put(f, x + sin(b) * 2.6, z + cos(b) * 2.6, Math.atan2(c.x - x, c.z - z));
            f.lp = 'stand';
            this.go(f, x, z, 3.2, Math.atan2(c.x - x, c.z - z));
            f.wk = { t: t + 1.15, p: { x: c.x + sin(b) * 0.12, y: 0.24, z: c.z + cos(b) * 0.12 } };
          });
          if (r) {
            const x = c.x + sin(q + 1.9) * 2,
              z = c.z + cos(q + 1.9) * 2;
            this.put(r, x, z, Math.atan2(c.x - x, c.z - z));
          }
        }
        for (const f of L)
          if (f.wk && t > f.wk.t) {
            f.lp = 'crouch';
            this.rig(f, touch(f.wk.p), t + 0.25, 3);
            f.wk = null;
          }
      },
      cam: () => cam && { p: cam.p, t: cam.t, f: 31, key: 'med' },
      stop: () => {
        for (const f of M()) {
          f.rg = f.wk = null;
          this.home(f);
        }
      },
    };
  }
  // замена: табло, хлопок ладонями, свежий выбегает на поле
  subs(e) {
    const S = this.S,
      L = e.L,
      n = L.length,
      D = 4.4 + (n - 1) * 1.2;
    let k = -1;
    return {
      d: D,
      start: t => {
        L.forEach((q, i) => {
          const o = this.f(q.out);
          if (o) {
            o.on = true;
            this.put(o, -2.6 + i * 0.5, -28.6 + i * 1.2, Math.PI);
            this.go(o, -0.9, -34.3, 3.1);
          }
          for (const f of S.figs) if (f.pid === q.pid && f.k >= SUB) f.hid = 1;
          q.s = 0;
        });
        const f = this.f(FOUR);
        if (f) {
          this.put(f, 0.1, -35.6, 0);
          this.rig(f, boardArms, t - 0.4, D - 0.7);
        }
      },
      step: (u, t) => {
        const i = Math.min(n - 1, Math.floor(u / 1.2));
        if (i !== k) this.num(L[(k = i)].a, L[i].b);
        this.board.visible = u < D - 0.9;
        L.forEach((q, j) => {
          const o = this.f(q.out),
            f = this.f(q.in),
            w = 1.75 + j * 1.2;
          if (f && !q.on) {
            q.on = 1;
            this.put(f, 0.95 + j * 0.75, -34.6, -0.15);
          }
          if (o && f && u > w - 0.5 && !q.c) {
            q.c = 1;
            // ладони встречаются
            const m = { x: 0.1, y: 1.32, z: -33.6 };
            this.go(o, -0.35, -33.9 + 0.1, 2.6, 1.2);
            this.go(f, 0.55, -33.5, 2.4, -1.4);
            this.rig(o, touch(m, 1), t + 0.12, 0.75);
            this.rig(f, touch(m, 1), t + 0.12, 0.75);
          }
          if (u > w + 0.45 && !q.g) {
            q.g = 1;
            if (f) this.go(f, 1.6 + j, -14, 7);
            if (o) this.go(o, e.i ? 5 : -5, -36.2, 2);
          }
        });
      },
      cam: u => ({ p: S.V(1.9 - u * 0.12, 1.7, -28.4), t: S.V(0.15, 1.35, -35), f: 31, key: 'sub' }),
      stop: () => {
        L.forEach(q => {
          for (const k of [q.out, q.in]) {
            const f = this.f(k);
            if (f) {
              this.free(f);
              f.on = false;
            }
          }
        });
        const f = this.f(FOUR);
        if (f) {
          f.rg = null;
          this.home(f);
        }
      },
    };
  }
  // тренер подсказывает: короткий взгляд на бровку
  talk(e) {
    const S = this.S;
    let f;
    return {
      d: e.d,
      co: e.i,
      start: () => {
        f = this.f(COACH[e.i]);
        if (!f) return;
        f.lp = e.m || pick(['talk', 'sure', 'angry']);
        this.put(f, (e.i ? 1 : -1) * 7.5, -35.4, (e.i ? -1 : 1) * 0.35);
        if (!e.m && Math.random() < 0.6) this.rig(f, point({ x: f.x * 0.2, y: 1.2, z: -12 }, 1), S.now + 0.35, e.d - 0.6);
      },
      cam: () => f && { p: S.V(f.x * 0.72, 1.62, -30.9), t: S.V(f.x, 1.38, f.z), f: 25, key: 'co' + e.i },
    };
  }
  // построение перед матчем: H и A номера игроков по порядку
  lineup(H, A) {
    const S = this.S,
      D = 6;
    const R = [REF, AR[0], AR[1]];
    return {
      d: D,
      ref: 1,
      ars: 1,
      start: t => {
        const Z = -5;
        [
          [R, [0, -0.85, 0.85]],
          [H, H.map((_, i) => -1.85 - i * 0.74)],
          [A, A.map((_, i) => 1.85 + i * 0.74)],
        ].forEach(([L, X]) =>
          L.forEach((k, i) => {
            const f = this.f(k);
            if (!f) return;
            this.put(f, X[i], Z, 0);
            f.lp = ['stand', 'idle', 'idle2'][(k + i) % 3];
            f.eye = { x: f.x * 0.9, z: 12 };
            if (k < 100) {
              if (i % 3 === 1) this.rig(f, behind, t - 0.5, D - 0.6);
              if (Math.random() < 0.5) f.end = 1;
            }
          })
        );
      },
      step: (u, t) => {
        if (u > D - 1.3)
          for (const k of H.concat(A)) {
            const f = this.f(k);
            if (f && f.end) (f.end = 0), (f.lp = 'clap2'), (f.rg = null);
          }
      },
      cam: u => {
        const a = ss(0, D - 1.2, u),
          x = lerp(-8.6, 8.6, a),
          w = ss(D - 1.5, D, u);
        return { p: S.V(x * 0.86, lerp(1.62, 2.3, w), lerp(-0.2, 7, w)), t: S.V(lerp(x, 0, w), 1.45, -5), f: 34, k: 12, kt: 12, key: 'line' };
      },
      stop: () => {
        for (const k of H.concat(A)) this.free(this.f(k));
        for (const k of R) {
          const f = this.f(k);
          if (f) f.eye = f.lp = null;
        }
      },
    };
  }
  // ---------- радость ----------
  // восемь разных празднований. Настоящих узнаваемых жестов здесь нет
  joy(e) {
    const S = this.S,
      s = e.side,
      D = e.joy,
      zc = e.z + (Math.random() - 0.5) > 0 ? 1 : -1;
    let v = e.v2 ?? (Math.random() * 9) | 0;
    if (e.v2 === undefined && v === this.last) v = (v + 1 + ((Math.random() * 7) | 0)) % 9;
    this.last = v;
    let f, M, cam, st = 0, c0, m1, m2;
    const T0 = 0.75,
      // в конце крупно лицо автора гола, потом лицо того, кто пропустил
      F1 = D > 7 ? D - 3.5 : 99,
      F2 = D > 7 ? D - 1.6 : 99,
      mates = (n, r = 90) =>
        S.figs
          .filter(q => q.k < 100 && q !== f && q.on && q.team === f.team && !q.gk && Math.hypot(q.x - f.x, q.z - f.z) < r)
          .sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))
          .slice(0, n),
      // места друзей по дуге вокруг автора
      ring = (r, sp = 6, half) =>
        M.forEach((q, i) => {
          const a = f.yaw + (half ? lerp(-1.5, 1.5, M.length > 1 ? i / (M.length - 1) : 0.5) + Math.PI : (i / M.length) * Math.PI * 2 + 0.5),
            x = f.x + sin(a) * r,
            z = f.z + cos(a) * r;
          q.eye = f;
          this.go(q, x, z, sp, Math.atan2(f.x - x, f.z - z), 0.15);
        }),
      near = (x, z, b = 7) => {
        const d = Math.hypot(f.x - x, f.z - z);
        if (d > b) {
          // далёкий разбег остаётся за кадром
          const X = x + ((f.x - x) / d) * b,
            Z = z + ((f.z - z) / d) * b;
          this.put(f, X, Z, Math.atan2(x - X, z - Z));
          M.forEach((q, i) => this.put(q, X + ((X - x) / b) * (2.4 + i * 1.3) + (i % 2 ? 1.6 : -1.6), Z + ((Z - z) / b) * (2.4 + i * 1.1) + (i % 3) - 1, Math.atan2(x - X, z - Z)));
          const w = f.vp;
          for (const q of [f, ...M]) {
            q.vp.vx = ((x - X) / b) * 5;
            q.vp.vz = ((z - Z) / b) * 5;
            q.vx = q.vp.vx;
            q.vz = q.vp.vz;
          }
          return w;
        }
      },
      look = (x, z, r, a, h = 1.5) => {
        cam = { p: S.V(clamp(x + sin(a) * r, -56.5, 56.5), h, clamp(z + cos(a) * r, -37.4, 37.4)) };
        c0 = 1;
      };
    return {
      d: D,
      v,
      start: () => {
        f = this.f(e.id);
        if (f) M = mates(v === 7 ? 2 : 5);
      },
      step: (u, t) => {
        if (!f || !f.on || u < T0) return;
        if (u > F1 && m1 === undefined) m1 = v === 2 ? null : this.mug([f, ...M]);
        if (u > F2 && m2 === undefined)
          m2 = this.mug(
            S.figs
              .filter(q => q.k < 100 && q.on && q.team !== f.team)
              .sort((a, b) => (b.gk ? 1 : 0) - (a.gk ? 1 : 0) || (b.hd && b.hd.go ? 1 : 0) - (a.hd && a.hd.go ? 1 : 0))
              .slice(0, 6)
          );
        const w = u - T0;
        if (!st) {
          st = 1;
          f.up = null;
          for (const q of M) q.up = q.up || 'arms';
          let x = s * 45,
            z = zc * 27;
          if (v === 3) [x, z] = [s * 40, zc * 36.6];
          if (v === 7) [x, z] = [(f.team ? 1 : -1) * 7, -34.9];
          if (v === 4) [x, z] = [s * 34, zc * 24];
          near(x, z, v === 4 ? 11 : v === 3 ? 9 : 8);
          this.go(f, x, z, v === 4 ? 7.2 : 7.6);
          M.forEach((q, i) => this.go(q, x - s * (1.6 + i * 0.5), z - zc * (1.2 + (i % 3) * 0.9), 6.3));
          const a = Math.atan2(x - f.x, z - f.z);
          // камера впереди, чуть сбоку: он бежит на неё
          if (v === 3) look(x, z, 6.5, zc > 0 ? Math.PI - s * 0.95 : s * 0.95, 1.7);
          else if (v === 7) look(x, z, 6.8, (f.team ? -1 : 1) * 0.35, 1.7);
          else look(x, z, v === 0 ? 5.2 : 5.8, a + s * zc * 0.35, v === 0 ? 1.1 : 1.45);
          if (v === 4) this.rig(f, wings, t, 3.2);
        }
        const d = Math.hypot(f.x - f.tg.x, f.z - f.tg.z);
        if (st === 1) {
          if (v === 0 && (d < 4 || w > 1.5)) {
            // подкат на коленях
            st = 2;
            const y = Math.atan2(f.vx, f.vz);
            // с записью руки и подъём свои, без неё прежний вид
            if (S.K.c.kneel) f.start({ c: 'kneel', te: t + 0.17, id: f.k, free: 1, drag: 1.5, yaw: y, force: 1 }, t);
            else {
              f.start({ c: 'knees', te: t + 0.3, id: f.k, free: 1, drag: 1.5, yaw: y, stay: 1.7, fz: 0.72, force: 1 }, t);
              this.rig(f, wide, t + 0.2, 2.6);
            }
            f.up = null;
          } else if (v !== 0 && v !== 4 && (d < 0.7 || w > 1.9)) {
            st = 2;
            if (v > 4 && v !== 7) this.go(f, f.x + f.vx * 0.22, f.z + f.vz * 0.22, 3, Math.atan2(cam.p.x - f.x, cam.p.z - f.z), 0.3);
            if (v === 1) {
              // прыжок с поворотом
              f.fy = f.tg.yaw = Math.atan2(cam.p.x - f.x, cam.p.z - f.z);
              if (S.K.c.bound) {
                f.start({ c: 'bound', te: t + 0.85, id: f.k, yaw: f.fy, yt: 0.1, slow: 0.05 }, t);
                f.lp = 'joy3';
              } else {
                f.start({ c: 'head', te: t + 0.62, id: f.k, yaw: f.fy, yt: 0.1, slow: 0.05, spin: Math.PI * 2 }, t);
                f.hop = { a: t + 0.38, d: 0.62, h: 0.3 };
                this.rig(f, burst(t + 0.62), t + 0.15, 3.4);
              }
              ring(1.7, 5, 1);
            } else if (v === 2) {
              // куча: автор на траве, остальные сверху и вокруг
              f.start({ c: 'fall', te: t + 0.12, id: f.k, free: 1, drag: 4, stay: 3, fz: 0.95, force: 1 }, t);
              M.forEach((q, i) => {
                const a = (i / M.length) * 6.28 + 0.4,
                  r = i < 3 ? 0.62 : 1.15,
                  cx = f.x + sin(f.yaw) * 0.45,
                  cz = f.z + cos(f.yaw) * 0.45;
                q.pl = t + (i < 2 ? 0.7 + i * 0.4 : 1 + i * 0.18);
                q.dv = i < 2 ? i + 1 : 0;
                q.c = { x: cx, y: 0.35, z: cz };
                this.go(q, cx + sin(a) * r, cz + cos(a) * r, 5.5, a + Math.PI, 0.06);
              });
            } else if (v === 3) {
              // к трибуне: руки вверх перед болельщиками
              f.tg.yaw = zc > 0 ? 0 : Math.PI;
              f.lp = 'joy1';
              this.rig(f, raise, t + 0.1, 3.2);
              ring(1.1, 5, 1);
              M.forEach(q => ((q.tg.z = clamp(q.tg.z, -37, 37)), (q.tg.yaw = f.tg.yaw), (q.eye = { x: q.tg.x, z: zc * 60 }), (q.lp = pick(['joy1', 'joy2', 'joy3']))));
              S.cheer[f.team] = 1;
            } else if (v === 5) {
              // сжатые кулаки
              f.tg.yaw = Math.atan2(cam.p.x - f.x, cam.p.z - f.z);
              this.rig(f, pump, t + 0.05, 3);
              ring(1.6, 5, 1);
              M.forEach(q => (q.lp = pick(['joy1', 'joy2', 'joy3', 'clap2'])));
            } else if (v === 6) {
              // круг: руки на плечах, все прыгают разом
              ring(0.95, 5.5);
              this.rig(f, raise, t + 0.1, 3.4);
            } else if (v === 7) {
              // к своей скамейке, обнять тренера
              const c = this.f(COACH[f.team]);
              if (c) {
                c.lp = 'joy2';
                this.go(c, f.x, f.z - 0.75, 3, 0);
                f.tg.yaw = Math.PI;
                this.rig(f, hug(c), t + 0.2, 2.2);
                this.rig(c, hug(f), t + 0.2, 2.2);
              }
              M.forEach((q, i) => this.go(q, f.x + (i ? 0.95 : -0.95), f.z + 0.2, 5, Math.PI));
            } else if (v === 8) {
              // ладонь в ладонь с каждым, кто подбежал
              f.tg.yaw = Math.atan2(cam.p.x - f.x, cam.p.z - f.z);
              ring(0.98, 5, 1);
              M.forEach((q, i) => {
                const a = f.yaw + lerp(-1.4, 1.4, M.length > 1 ? i / (M.length - 1) : 0.5);
                q.tg.x = f.x + sin(a) * 1.0;
                q.tg.z = f.z + cos(a) * 1.0;
                q.tg.yaw = a + Math.PI;
              });
              this.rig(f, high(M), t + 0.4, 3.2);
            }
          }
        } else if (v === 0 && !this.s2 && w > 2.4 && st === 2) {
          st = 3;
          ring(1.15, 5, 1);
        }
        if (v === 6 && st === 2) {
          const h = t * 2.1;
          for (const q of [f, ...M]) q.hop = { a: Math.floor(h) / 2.1, d: 0.42, h: 0.17 };
          M.forEach((q, i) => {
            if (!q.rg && Math.hypot(q.x - q.tg.x, q.z - q.tg.z) < 0.3) this.rig(q, over(M[(i + 1) % M.length], M[(i + M.length - 1) % M.length]), t, 4);
          });
        }
        if (v === 2 && st === 2)
          for (const q of M) {
            if (q.pl && t > q.pl) {
              q.pl = 0;
              q.up = null;
              if (q.dv) {
                // двое падают сверху и лежат на авторе
                const y = Math.atan2(q.c.x - q.x, q.c.z - q.z);
                q.start({ c: 'fall', te: t + 0.12, id: q.k, free: 1, drag: 6, stay: 3, fz: 0.95, force: 1, yaw: y }, t);
                q.hop = { a: t + 0.1, d: 3.2, h: 0.2 + q.dv * 0.09, lie: 1 };
              } else {
                q.lp = 'crouch';
                this.rig(q, touch(q.c), t, 3);
              }
            }
          }
        if (v === 4) {
          // бежит дугой, раскинув руки
          const a = Math.atan2(f.vx, f.vz) + s * zc * -0.35 * ss(0.3, 1.2, w);
          if (w < 2.6) this.go(f, f.x + sin(a) * 6, f.z + cos(a) * 6, 7);
          else {
            f.tg.v = 2.4;
            if (st < 3) {
              st = 3;
              ring(0.9, 6);
            }
          }
        }
      },
      cam: u => {
        if (!cam || !f || u < T0) return null;
        if (m2 && u > F2) return this.mugAt(m2, u - F2);
        if (m1 && u > F1) return this.mugAt(m1, u - F1);
        const d = Math.hypot(cam.p.x - f.x, cam.p.z - f.z),
          lo = f.wp[1] < 0.6 ? 0.35 : 0;
        return { p: cam.p, t: S.V(f.x, 1.2 - lo, f.z), f: clamp(215 / d, 15, 44), k: 3, kt: 9, key: 'joy' + v };
      },
      stop: () => {
        for (const q of [f, ...(M || [])]) if (q) (q.up = null), (q.pl = 0), this.free(q);
        const c = f && this.f(COACH[f.team]);
        if (c) c.rg = null;
      },
    };
  }
  // ---------- кадр: предметы в руках ----------
  hold() {
    const S = this.S;
    if (!this.flags) return;
    AR.forEach((k, n) => {
      const f = this.f(k),
        m = this.flags[n];
      m.visible = !!f && f.me.visible;
      if (m.visible) S.grip(f, 14, m, 0.08);
    });
    if (this.card.visible) {
      const f = this.f(REF);
      if (f && f.me.visible) {
        S.grip(f, 14, this.card, 0.17);
        this.card.quaternion.copy(S.c.quaternion);
        this.card.rotation.set(0, Math.atan2(S.c.position.x - f.x, S.c.position.z - f.z) * 0.75 + f.yaw * 0.25, 0);
      } else this.card.visible = false;
    }
    if (this.board.visible) {
      const f = this.f(FOUR);
      if (f) {
        this.board.position.set(f.x + sin(f.yaw) * 0.12, f.wp[10 * 3 + 1] + 0.16, f.z + cos(f.yaw) * 0.16);
        this.board.rotation.set(0, f.yaw, 0);
      }
    }
  }
}

// ---------- положения рук. f.arm(рука 0 левая 1 правая, x, y, z, вес, куда локоть) ----------
// точка относительно человека: вправо, вверх, вперёд
const loc = (f, r, u, d) => {
    const s = sin(f.yaw),
      c = cos(f.yaw),
      k = f.sc;
    return [f.x + (d * s - r * c) * k, f.wp[1] - 0.9 * k + u * k, f.z + (d * c + r * s) * k];
  },
  arm = (f, e, r, u, d, w, p) => f.arm(e, ...loc(f, r, u, d), w, p);
const wallArms = (f, t, w) => {
    arm(f, 0, -0.03, 0.86, 0.17, w);
    arm(f, 1, 0.05, 0.84, 0.19, w);
  },
  behind = (f, t, w) => {
    arm(f, 0, -0.06, 0.92, -0.19, w, -1);
    arm(f, 1, 0.06, 0.95, -0.2, w, -1);
  },
  wide = (f, t, w) => {
    arm(f, 0, -0.62, 1.28 + sin(t * 7) * 0.03, 0.2, w);
    arm(f, 1, 0.62, 1.28 + sin(t * 7 + 1) * 0.03, 0.2, w);
  },
  wings = (f, t, w) => {
    const k = sin(t * 3) * 0.12;
    arm(f, 0, -0.72, 1.42 + k, 0.02, w);
    arm(f, 1, 0.72, 1.42 - k, 0.02, w);
  },
  raise = (f, t, w) => {
    const k = sin(t * 9) * 0.08;
    arm(f, 0, -0.36, 1.95 + k, 0.16, w);
    arm(f, 1, 0.36, 1.95 - k, 0.16, w);
  },
  burst = t0 => (f, t, w) => {
    // в прыжке кулак летит вверх, после приземления трясёт обоими кулаками
    const u = ss(-0.05, 0.25, t - t0),
      d = ss(0.5, 0.8, t - t0),
      k = Math.pow(Math.abs(sin(t * 4.6)), 2) * 0.4;
    arm(f, 0, -0.26, lerp(lerp(1.1, 1.25, u), 1.08 + k, d), 0.3, w);
    arm(f, 1, lerp(0.2, 0.28, d), lerp(lerp(1.15, 2.05, u), 1.05 + k, d), lerp(0.2, 0.33, d), w);
  },
  pump = (f, t, w) => {
    const k = Math.pow(Math.abs(sin(t * 4.4)), 2);
    arm(f, 1, 0.28, lerp(1.02, 1.5, k), 0.34, w);
    arm(f, 0, -0.28, lerp(1.06, 1.42, k), 0.32, w);
  },
  cardArm = (f, t, w) => arm(f, 1, 0.16, 2.12, 0.2, w),
  boardArms = (f, t, w) => {
    arm(f, 0, -0.4, 1.86, 0.18, w);
    arm(f, 1, 0.4, 1.86, 0.18, w);
  },
  point = (p, e = 1) => (f, t, w) => {
    const d = Math.hypot(p.x - f.x, p.z - f.z) || 1,
      a = Math.atan2(p.x - f.x, p.z - f.z),
      k = 0.72 * f.sc,
      y = 1.42 * f.sc,
      q = Math.atan2(p.y - y, d);
    f.arm(e, f.x + sin(a) * cos(q) * k, y + sin(q) * k, f.z + cos(a) * cos(q) * k, w);
  },
  flagUp = e => (f, t, w) => arm(f, e, 0.2, 2.05, 0.12, w),
  flagSide = q => (f, t, w) => arm(f, 1, 0.72, 1.4, 0.2, w),
  // руки на сопернике
  push = (g, e) => (f, t, w) => {
    const a = to(f, g),
      d = Math.min(0.62, Math.hypot(g.x - f.x, g.z - f.z)),
      s = sin(a),
      c = cos(a),
      k = sin(t * 5 + e * 2) * 0.05;
    f.arm(e, f.x + s * d + c * 0.1, 1.18 + k, f.z + c * d - s * 0.1, w * 0.9);
    f.arm(1 - e, f.x + s * d * 0.8 - c * 0.2, 1.02 - k, f.z + c * d * 0.8 + s * 0.2, w * 0.7);
  },
  touch = (p, one) => (f, t, w) => {
    const k = one ? 0 : sin(t * 4 + f.k) * 0.05,
      a = to(f, p),
      c = cos(a),
      s = sin(a);
    f.arm(1, p.x - c * 0.06, p.y + k, p.z + s * 0.06, w);
    if (!one) f.arm(0, p.x + c * 0.12, p.y - k, p.z - s * 0.12, w);
  },
  hug = g => (f, t, w) => {
    const a = to(f, g),
      s = sin(a),
      c = cos(a),
      d = Math.hypot(g.x - f.x, g.z - f.z),
      n = w * (1 - ss(0.9, 1.4, d));
    f.arm(0, g.x + s * 0.12 + c * 0.16, 1.38, g.z + c * 0.12 - s * 0.16, n);
    f.arm(1, g.x + s * 0.12 - c * 0.16, 1.22, g.z + c * 0.12 + s * 0.16, n);
  },
  // руки на плечи соседям
  over = (a, b) => (f, t, w) => {
    const o = [a, b];
    // сосед слева достаётся левой руке
    const l = q => (q.x - f.x) * cos(f.yaw) - (q.z - f.z) * sin(f.yaw);
    if (l(a) < l(b)) o.reverse();
    o.forEach((q, e) => f.arm(e, q.x - sin(q.yaw) * 0.08, 1.46 * q.sc + (q.hy || 0), q.z - cos(q.yaw) * 0.08, w));
  },
  high = M => (f, t, w) => {
    let g = null;
    for (const q of M) {
      const d = Math.hypot(q.x - f.x, q.z - f.z);
      if (d < 1.15 && (!q.hi || t - q.hi < 0.55)) {
        g = q;
        q.hi = q.hi || t;
        break;
      }
    }
    if (!g) return arm(f, 1, 0.3, 1.7, 0.3, w * 0.9);
    const u = Math.sin(clamp((t - g.hi) / 0.55, 0, 1) * Math.PI),
      p = [(f.x + g.x) / 2, 1.62, (f.z + g.z) / 2];
    f.arm(1, ...p, w * u);
    g.rg = { fn: (q, t2, w2) => q.arm(1, ...p, w2 * u), a: t - 1, b: t + 0.3 };
  };
