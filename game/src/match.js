'use strict';
// 2D match engine. Pitch 105x68 m. Physical time per half = MT seconds.
const PL = 105,
  PW = 68;
let K1 = 0.06,
  K2 = 0.5,
  K3 = 11,
  K4 = 0.18,
  K5 = 0.6,
  K6 = 60,
  K7 = 0.22,
  K8 = 1.22,
  KH = 1.1,
  MTD = 200;
// near the goal of the opponent the ball must not always go to the one striker: how willingly a pass is given to a position,
// and how willingly the position shoots itself
const PSB = { ST: -0.27, LW: 0.12, RW: 0.12, AM: 0.09, CM: 0.1, DM: 0.03, LB: 0.01, RB: 0.01, CB: 0, GK: 0 },
  PSH = { ST: 0.65, LW: 1.5, RW: 1.5, AM: 1.6, CM: 1.7, DM: 1.4, LB: 1.2, RB: 1.2, CB: 1, GK: 1 },
  // the striker is guarded closer than those who come from the second line
  PCV = { ST: 0.88, LW: 1.15, RW: 1.15, AM: 1.25, CM: 1.3, DM: 1.2, LB: 1.2, RB: 1.2, CB: 1.35, GK: 1 };
class Match {
  constructor(f, T, o = {}) {
    this.f = f;
    this.T = T;
    this.MT = o.len || MTD;
    this.ci = [f.h, f.a];
    this.s = [0, 0];
    this.ev = [];
    this.sub = [[], []];
    this.xi0 = T.map(t => t.xi.slice());
    this.f0 = T.map(t => t.f);
    this.st = {
      sh: [0, 0],
      so: [0, 0],
      pos: [1, 1],
      xg: [0, 0],
      co: [0, 0],
      fo: [0, 0],
      pa: [0, 0],
      pc: [0, 0],
      sv: [0, 0],
      y: [0, 0],
    };
    this.rat = {};
    this.dir = [1, -1];
    this.half = 1;
    this.t = 0;
    this.over = false;
    this.log = [];
    this.ag = [];
    this.dead = null;
    this.shake = 0;
    this.cel = 0;
    this.agg = o.agg || null;
    this.ko = !!f.ko;
    this.usr = o.user ?? -1;
    this.autoU = !!o.auto;
    this.off = new Set();
    this.subsLeft = [5, 5];
    this.danger = 0;
    this.add = rf(1, 3.5);
    this.used = new Set();
    for (let i = 0; i < 2; i++)
      T[i].xi.forEach((id, s) => {
        if (id != null) this.ag.push(this.mk(i, s, id));
      });
    this.b = { x: 52.5, y: 34, z: 0, own: null, m: 'dead' };
    this.lastT = 0;
    this.kick(o.first ?? ri(0, 1), true);
    this.say(`Стартовый свисток! ${cn(f.h)} против ${cn(f.a)}.`);
  }
  mk(i, s, id) {
    const p = P(id),
      pos = FORM[this.T[i].f][s][0],
      e = eff(p, pos),
      hb = this.f.n ? 0 : i === 0 ? 0.9 : -0.1;
    const en = fitNow(p);
    this.used.add(id);
    this.rat[id] = this.rat[id] ?? 6.35;
    const a = {
      i,
      s,
      id,
      p,
      pos,
      no: p.no,
      nm: sn(p),
      en,
      m0: this.min || 0,
      d: e - p.o + hb,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      st: 0,
      tk: 0,
      run: null,
      ph: rnd() * 6,
      on: true,
    };
    a.x = PL / 2;
    a.y = PW / 2;
    this.skill(a);
    return a;
  }
  skill(a) {
    const k = a.d - Math.max(0, 78 - a.en) * 0.14,
      at = a.p.at;
    if (a.pos === 'GK' && a.p.pos[0] === 'GK') {
      a.gk = a.p.o + k;
      a.sp = 6;
      a.sho = 30;
      a.pas = at[2] + k;
      a.tec = 40;
      a.def = 40;
      a.phy = 60;
    } else {
      a.gk = a.pos === 'GK' ? 25 : 20;
      a.sp = 5 + clamp((at[0] + k * 0.5 - 50) / 45, 0, 1.05) * 3;
      a.sho = at[1] + k;
      a.pas = at[2] + k;
      a.tec = at[3] + k;
      a.def = at[4] + k;
      a.phy = at[5] + k * 0.5;
    }
  }
  team(i) {
    return this.ag.filter(a => a.i === i && a.on);
  }
  get min() {
    return this._m();
  }
  _m() {
    const h = this.half,
      b = [0, 0, 45, 90, 105][h],
      l = h <= 2 ? 45 : 15;
    return b + (this.t / (h <= 2 ? this.MT : this.MT / 3)) * l;
  }
  clock() {
    const m = this.min,
      e = [0, 45, 90, 105, 120][this.half];
    return m > e ? e + '+' + Math.ceil(m - e) : String(Math.floor(m) + 1);
  }
  mi() {
    return Math.max(1, Math.min(120, Math.ceil(this.min)));
  }
  say(t, k, i) {
    this.log.unshift({ m: this.clock ? this.clock() : '1', t, k, i });
    if (this.log.length > 70) this.log.length = 70;
  }
  r(id, v) {
    if (this.rat[id] != null) this.rat[id] = clamp(this.rat[id] + v, 3.5, 10);
  }
  // --- geometry in attacking frame
  ax(i, x) {
    return this.dir[i] > 0 ? x : PL - x;
  }
  ay(i, y) {
    return this.dir[i] > 0 ? PW - y : y;
  }
  wx(i, x) {
    return this.dir[i] > 0 ? x : PL - x;
  }
  wy(i, y) {
    return this.dir[i] > 0 ? PW - y : y;
  }
  offLine(i) {
    let a = 0,
      b = 0;
    for (const o of this.ag)
      if (o.on && o.i !== i) {
        const x = this.ax(i, o.x);
        if (x > a) {
          b = a;
          a = x;
        } else if (x > b) b = x;
      }
    return Math.max(b, this.ax(i, this.b.x), PL / 2);
  }
  kick(i, first) {
    this.dead = { k: 'KO', i, t: first ? 0.8 : 2.2 };
    this.b = { x: PL / 2, y: PW / 2, z: 0, own: null, m: 'dead' };
    if (first)
      for (const a of this.ag) {
        const h = this.home(a, 0.42, false);
        a.x = h[0];
        a.y = h[1];
      }
  }
  home(a, bx, poss) {
    const t = this.T[a.i],
      f = FORM[t.f][a.s],
      my = (t.mnt - 3) * 0.028;
    let sx = f[1],
      sy = f[2];
    if (a.pos === 'GK') {
      const X = 0.025 + clamp(bx - 0.2, 0, 0.6) * 0.13;
      return [
        this.wx(a.i, X * PL),
        this.wy(a.i, PW * (0.5 + (this.ay(a.i, this.b.y) / PW - 0.5) * (bx < 0.35 ? 0.26 : 0.1))),
      ];
    }
    const by = this.ay(a.i, this.b.y) / PW;
    // the winger on the far side comes to the far post, on the near side he stays half open
    if (poss && bx > 0.56 && (a.pos === 'LW' || a.pos === 'RW')) {
      const far = (sy - 0.5) * (by - 0.5) < 0.02;
      sy = lerp(sy, 0.5 + Math.sign(sy - 0.5) * (far ? 0.09 : 0.2), clamp((bx - 0.56) / 0.2, 0, 1));
    }
    const q = clamp((sx - 0.16) / 0.66, 0, 1.05);
    let bk, fr;
    if (poss) {
      bk = clamp(bx - 0.31, 0.13, 0.52) + my + (t.lin - 2) * 0.025;
      fr = clamp(bx + 0.2, 0.46, 0.9) + my;
    } else {
      bk = clamp(bx - 0.2, 0.075, 0.42) + my * 0.8 + (t.lin - 2) * 0.045;
      fr = clamp(bk + 0.36, 0.4, 0.66) + my;
    }
    let X = lerp(bk, fr, q),
      w = poss ? 1.04 + (t.wid - 2) * 0.1 : 0.74 + (t.wid - 2) * 0.03,
      Y = 0.5 + (sy - 0.5) * w + (by - 0.5) * (poss ? 0.1 : 0.34);
    if (poss && (a.pos === 'LB' || a.pos === 'RB') && bx > 0.45) X += 0.1 + (t.mnt - 3) * 0.03;
    return [this.wx(a.i, clamp(X, 0.03, 0.95) * PL), this.wy(a.i, clamp(Y, 0.03, 0.97) * PW)];
  }
  step(dt) {
    if (this.over) return;
    const b = this.b;
    this.t += dt;
    this.shake *= 0.92;
    this.danger *= 1 - dt * 0.5;
    if (this.cel > 0) {
      this.cel -= dt;
      this.moveCel(dt);
      if (this.cel <= 0) this.kick(1 - this.celI);
      return;
    }
    const pi = b.own ? b.own.i : b.m === 'pass' || b.m === 'shot' ? b.by.i : (this.lastI ?? 0);
    if (b.m !== 'dead') this.st.pos[pi] += dt;
    if (this.dead) {
      this.dead.t -= dt;
      if (this.dead.t <= 0) this.exec();
    }
    this.think(dt, pi);
    this.move(dt);
    this.ball(dt);
    this.endCheck();
    if ((this.lastT += dt) > 1) {
      this.lastT = 0;
      const k = 45 / this.MT;
      for (const a of this.ag)
        if (a.on) {
          a.en = Math.max(
            15,
            a.en -
              k *
                (a.pos === 'GK'
                  ? 0.1
                  : 0.27 +
                    (this.T[a.i].prs - 2) * 0.05 +
                    (this.T[a.i].tmp - 2) * 0.03 -
                    (a.p.at[5] - 65) * 0.0015)
          );
          this.skill(a);
        }
      this.coach();
    }
  }
  think(dt, pi) {
    const b = this.b,
      bxs = [this.ax(0, b.x) / PL, this.ax(1, b.x) / PL];
    const own = b.own;
    // pressers
    const press = new Set();
    if (own || b.m === 'loose') {
      for (let i = 0; i < 2; i++) {
        if (own && own.i === i) continue;
        const t = this.T[i],
          l = this.ag
            .filter(a => a.i === i && a.on && a.pos !== 'GK' && a.st <= 0)
            .map(a => [a, Math.hypot(a.x - b.x, a.y - b.y) + (this.ax(i, a.x) > bxs[i] * PL + 1 ? 4 : 0)])
            .sort((x, y) => x[1] - y[1]);
        const deep = bxs[i] < 0.36,
          n = b.m === 'loose' ? 2 : t.prs === 3 || deep ? 2 : 1;
        for (let k = 0; k < n && k < l.length; k++) {
          if (own && t.prs === 1 && bxs[i] > 0.55 && l[k][1] > 4) continue;
          if (l[k][1] < (t.prs === 3 ? 26 : deep ? 20 : 16) || k === 0) press.add(l[k][0]);
        }
      }
    }
    const off = [this.offLine(0), this.offLine(1)];
    for (const a of this.ag) {
      if (!a.on) continue;
      if (a.st > 0) a.st -= dt;
      if (a.tk > 0) a.tk -= dt;
      const i = a.i,
        poss = pi === i,
        h = this.home(a, bxs[i], poss);
      let tx = h[0],
        ty = h[1],
        sp = 0.62;
      if (this.dead) {
        if (this.dead.pos && this.dead.pos.has(a)) {
          [tx, ty] = this.dead.pos.get(a);
          // defenders come from far away for a corner
          sp = this.dead.k === 'CK' ? 1.5 : 1;
        } else if (this.dead.k === 'KO') {
          const X = Math.min(this.ax(i, h[0]), PL / 2 - 1.5);
          tx = this.wx(i, X);
          sp = 0.9;
        } else sp = 0.8;
        if (this.dead.tk === a) {
          tx = b.x - this.dir[i] * 0.6;
          ty = b.y;
          sp = 1.1;
        }
      } else if (b.m === 'pass' && b.to === a) {
        tx = b.tx;
        ty = b.ty;
        sp = 1.05;
      } else if (b.m === 'pass' && b.by.i !== i && b.chs === a) {
        tx = b.tx;
        ty = b.ty;
        sp = 1.03;
      } else if (own === a) {
        const g = this.drib(a);
        tx = a.x + g[0] * 6;
        ty = a.y + g[1] * 6;
        sp = a.pos === 'GK' ? 0.2 : 0.8 + (a.tec - 65) * 0.003;
      } else if (press.has(a)) {
        const o = own,
          gx = this.wx(i, 0);
        if (o) {
          const dd = Math.hypot(gx - o.x, 34 - o.y) || 1,
            l = 1.0;
          tx = o.x + ((gx - o.x) / dd) * l + o.vx * 0.25;
          ty = o.y + ((34 - o.y) / dd) * l + o.vy * 0.25;
        } else {
          tx = b.x + (b.vx || 0) * 0.3;
          ty = b.y + (b.vy || 0) * 0.3;
        }
        sp = 1.02;
      } else if (poss) {
        if (a.run) {
          a.run.t -= dt;
          tx = a.run.x;
          ty = a.run.y;
          sp = 1.05;
          if (a.run.t <= 0) a.run = null;
        } else {
          const k = LWA[a.pos] || 0;
          if (
            a.pos !== 'GK' &&
            bxs[i] > 0.38 &&
            rnd() < dt * (0.1 + k * 0.3) * (1 + (this.T[i].mnt - 3) * 0.15)
          ) {
            let X = clamp(Math.max(this.ax(i, a.x) + ri(9, 20), bxs[i] * PL + 4), 0, PL - 5),
              Y = clamp(this.ay(i, a.y) + rf(-9, 9) + (34 - this.ay(i, a.y)) * (X > 82 ? 0.45 : 0.1), 4, 64);
            if (bxs[i] > 0.6) {
              const y0 = this.ay(i, a.y) - 34;
              // the striker opens the space, the others come into it from the second line
              if (a.pos === 'ST' && rnd() < 0.4) Y = 34 + (rnd() < 0.5 ? -1 : 1) * rf(13, 22);
              else if (PG[a.pos] === 2 && rnd() < 0.7) {
                X = rf(84, 93);
                Y = clamp(34 + y0 * 0.4 + rf(-6, 6), 20, 48);
              } else if ((a.pos === 'LW' || a.pos === 'RW') && rnd() < 0.7) {
                X = rf(90, 98);
                Y = 34 + Math.sign(y0 || 1) * rf(2, 10);
              }
            }
            a.run = { x: this.wx(i, X), y: this.wy(i, Y), t: rf(1.3, 2.4) };
          }
          const X = this.ax(i, tx);
          if (X > off[i] - 0.6 && a.pos !== 'GK') tx = this.wx(i, off[i] - 0.6);
          if (own) {
            const d = Math.hypot(a.x - own.x, a.y - own.y);
            if (d < 7) {
              tx += (a.x - own.x) * 0.8;
              ty += (a.y - own.y) * 0.8;
            }
          }
          sp = 0.72;
        }
      } else if (a.pos !== 'GK') {
        let bo = null,
          bd = 11;
        for (const o of this.ag)
          if (o.on && o.i !== i && o.pos !== 'GK') {
            const d = Math.hypot(o.x - h[0], o.y - h[1]);
            if (d < bd) {
              bd = d;
              bo = o;
            }
          }
        if (bo) {
          const gx = this.wx(i, 0),
            dd = Math.hypot(gx - bo.x, 34 - bo.y) || 1,
            w = ((PG[a.pos] === 1 ? 0.62 : 0.45) * (bxs[i] < 0.4 ? 1.15 : 0.85) * K5) / 0.74;
          tx = lerp(tx, bo.x + ((gx - bo.x) / dd) * 1.7, w);
          ty = lerp(ty, bo.y + ((34 - bo.y) / dd) * 1.7, w);
        }
        sp = bxs[i] < 0.35 ? 0.92 : 0.76;
      } else if (b.m === 'shot') {
        tx = a.x;
        ty = b.ty;
        if (b.r !== 'save') ty = lerp(a.y, b.ty, 0.7);
        sp = 1.15;
      } else if (own && this.ax(1 - i, own.x) > 86 && Math.abs(own.y - 34) < 13) {
        tx = lerp(this.wx(i, 1), own.x, 0.32);
        ty = lerp(34, own.y, 0.42);
        sp = 1;
      }
      a.tx = tx;
      a.ty = ty;
      a.ts = a.st > 0 ? 0.25 : sp;
    }
    if (own && !this.dead) {
      own.dec -= dt;
      for (const a of press)
        if (a.i !== own.i && a.tk <= 0 && a.st <= 0) {
          const d = Math.hypot(a.x - own.x, a.y - own.y);
          if (d < 1.35) {
            a.tk = rf(0.45, 0.75);
            if (this.tackle(a, own)) return;
          }
        }
      if (b.own && b.own.dec <= 0) this.decide(b.own);
    }
  }
  drib(a) {
    const i = a.i,
      X = this.ax(i, a.x),
      d = this.dir[i];
    let gx = d,
      gy = 0;
    if (X > 70) {
      const Y = a.y;
      gy = ((34 - Y) / (PL - X + 8)) * (X > 84 ? 1.1 : 0.35);
    }
    let rx = 0,
      ry = 0;
    for (const o of this.ag)
      if (o.on && o.i !== i) {
        const dx = a.x - o.x,
          dy = a.y - o.y,
          q = dx * dx + dy * dy;
        if (q < 42) {
          const w = 3.2 / (q + 1.6);
          rx += dx * w * 0.55;
          ry += dy * w * 1.5;
        }
      }
    if (a.y < 4) ry += 1.2;
    if (a.y > 64) ry -= 1.2;
    gx += rx;
    gy += ry;
    if (gx * d < -0.25) gx = -0.25 * d;
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  }
  near(a, i, pred) {
    let b = 99,
      o = null;
    for (const x of this.ag)
      if (x.on && x.i === i && x !== a) {
        const d = Math.hypot(x.x - a.x, x.y - a.y);
        if (d < b) {
          b = d;
          o = x;
        }
      }
    return [b, o];
  }
  xg(a, x, y, head) {
    const X = this.ax(a.i, x),
      lat = Math.abs(y - 34),
      gd = Math.hypot(PL - X, lat);
    let v = 1.04 * Math.exp(-gd / 7.5);
    const an = lat / (gd + 0.1);
    v *= clamp(1.08 - an * an * 1.0, 0.1, 1);
    let bl = 0;
    for (const o of this.ag)
      if (o.on && o.i !== a.i && o.pos !== 'GK') {
        const ox = this.ax(a.i, o.x);
        if (ox > X && Math.abs(o.x - x) < 9) {
          const t = (ox - X) / (PL - X + 0.01),
            ly = lerp(y, 34, t);
          if (Math.abs(o.y - ly) < 1.5) bl++;
        }
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < 1.2) v *= 0.72;
        else if (d < 2.4) v *= 0.88;
      }
    v *= Math.pow(0.74, bl);
    if (head) v *= 0.62;
    return clamp(v, 0.004, 0.72);
  }
  val(i, x, y) {
    const X = this.ax(i, x) / PL,
      l = Math.abs(y - 34) / 34;
    return 0.02 + Math.pow(X, 2.1) * 0.42 + (X > 0.74 ? (X - 0.74) * 1.7 * (1 - l * 0.75) : 0);
  }
  decide(a) {
    const i = a.i,
      t = this.T[i],
      X = this.ax(i, a.x),
      [pd] = this.near(a, 1 - i),
      xg = a.pos === 'GK' ? 0 : this.xg(a, a.x, a.y);
    if (a.pos !== 'GK' && X > 70) {
      let ps = clamp((xg - 0.022) * K3 * PSH[a.pos], 0, 0.95);
      if (X < 88 && xg > 0.012)
        ps += 0.045 * (PG[a.pos] === 2 ? 1.7 : 1) * (a.sho > 72 ? 1.6 : 0.7) * (1 + (t.tmp - 2) * 0.3);
      if (rnd() < ps) return this.shoot(a, xg);
    }
    if (X > 80 && Math.abs(a.y - 34) > 15) {
      const bx = this.team(i).filter(m => m !== a && this.ax(i, m.x) > 84 && Math.abs(m.y - 34) < 13);
      if (bx.length && rnd() < 0.42 + bx.length * 0.09 + (t.wid - 2) * 0.12) return this.cross(a, bx);
    }
    const ol = this.offLine(i),
      C = [];
    const base = this.val(i, a.x, a.y);
    for (const m of this.ag) {
      if (!m.on || m.i !== i || m === a) continue;
      const mx = this.ax(i, m.x);
      let px = m.x + m.vx * 0.35,
        py = m.y + m.vy * 0.35,
        thr = 0;
      if (mx > ol + 0.4 && mx > X) {
        if (rnd() < 0.965) continue;
        C.push([m, px, py, 0.12, 'off']);
        continue;
      }
      if (m.run && mx > X - 4 && PG[m.pos] >= 1) {
        thr = 1;
        const l = Math.hypot(m.run.x - m.x, m.run.y - m.y) || 1;
        const le = Math.min(l, 7);
        px = m.x + ((m.run.x - m.x) / l) * le;
        py = m.y + ((m.run.y - m.y) / l) * le;
      }
      const d = Math.hypot(px - a.x, py - a.y);
      if (d < 3.5 || d > 48) continue;
      if (m.pos === 'GK' && X > 45) continue;
      let sp = clamp(1.02 - d * 0.0052, 0.5, 0.985) * (1 + (a.pas - 72) * 0.0035);
      let risk = 1;
      for (const o of this.ag) {
        if (!o.on || o.i === i) continue;
        const ux = (px - a.x) / d,
          uy = (py - a.y) / d,
          al = (o.x - a.x) * ux + (o.y - a.y) * uy;
        if (al < 0 || al > d + 2.5) continue;
        const pe = Math.abs((o.x - a.x) * uy - (o.y - a.y) * ux),
          re = 0.7 + al * 0.085;
        if (pe < re) risk *= 1 - 0.62 * (1 - pe / re);
      }
      if (pd < 1.6) sp *= 0.9;
      if (d > 26) risk = Math.max(risk, 0.52);
      sp = clamp(sp * risk * (thr ? 0.86 : 1), 0.05, 0.985);
      const op = clamp(this.near({ x: px, y: py }, 1 - i)[0], 0, 8) / 8;
      const v = this.val(i, px, py) + (thr ? 0.045 : 0);
      let sc = sp * (v + 0.05 * op) - (1 - sp) * (K1 + Math.max(0, 0.5 - X / PL) * 0.3);
      const fw = (this.ax(i, px) - X) / PL;
      sc += fw * (K2 + (t.mnt - 3) * 0.035 + (t.tmp - 2) * 0.03);
      if (X > 62) sc += PSB[m.pos];
      if (t.pas === 1) sc += d < 17 ? 0.02 : -0.05;
      if (t.pas === 3) sc += d > 22 && fw > 0.12 ? 0.06 : 0;
      C.push([m, px, py, sc, thr ? 'thr' : d > 27 ? 'long' : '']);
    }
    const sp0 = this.space(a);
    let hold =
      base +
      sp0 * 0.055 -
      (pd < 2 ? 0.075 : 0) +
      (a.tec - 72) * 0.0012 +
      (a.pos === 'GK' ? -1 : 0) -
      (a.hold || 0) * 0.035;
    C.push([null, 0, 0, hold, 'd']);
    if (X < 24 && pd < 2.2) C.push([null, 0, 0, 0.03 + (80 - a.pas) * 0.001, 'clr']);
    const mx = Math.max(...C.map(c => c[3]));
    const c = wpick(C, c => Math.exp((c[3] - mx) * K6));
    if (c[4] === 'd') {
      a.hold = (a.hold || 0) + 1;
      a.dec = rf(0.35, 0.65);
      return;
    }
    if (c[4] === 'clr') return this.clear(a);
    a.hold = 0;
    this.pass(a, c[0], c[1], c[2], c[4]);
  }
  space(a) {
    let b = 14;
    const d = this.dir[a.i];
    for (const o of this.ag)
      if (o.on && o.i !== a.i) {
        const dx = (o.x - a.x) * d,
          dy = Math.abs(o.y - a.y);
        if (dx > -1 && dx < 14 && dy < 4 + dx * 0.3) b = Math.min(b, Math.hypot(dx, dy));
      }
    return b / 14;
  }
  fly(a, x, y, v, o) {
    const b = this.b,
      d = Math.hypot(x - a.x, y - a.y);
    Object.assign(b, {
      m: 'pass',
      own: null,
      by: a,
      to: null,
      x0: a.x,
      y0: a.y,
      tx: x,
      ty: y,
      t: 0,
      T: Math.max(0.18, d / v),
      h: 0,
      chk: new Set(),
      chs: null,
      out: null,
      ...o,
    });
    this.lastI = a.i;
    if (d > 7 && !b.nocut) {
      let bd = 1e9;
      for (const q of this.ag)
        if (q.on && q.i !== a.i && q.pos !== 'GK') {
          const e = Math.hypot(q.x - x, q.y - y);
          if (e < bd) {
            bd = e;
            b.chs = q;
          }
        }
      if (bd > 9) b.chs = null;
    }
  }
  pass(a, m, x, y, k) {
    const i = a.i,
      d = Math.hypot(x - a.x, y - a.y);
    this.st.pa[i]++;
    if (k === 'off') {
      this.say(`Офсайд: ${m.nm}.`, '', i);
      return this.setDead('FK', 1 - i, m.x, m.y);
    }
    const [pd] = this.near(a, 1 - i),
      er = (0.35 + d * 0.034) * (1 + (75 - a.pas) * 0.022) * (pd < 1.7 ? 1.45 : 1) * (k === 'thr' ? 1.2 : 1);
    let tx = x + gauss() * er,
      ty = y + gauss() * er;
    const long = k === 'long' || d > 27;
    let out = null;
    if (tx < 0 || tx > PL || ty < 0 || ty > PW) {
      out = 1;
      tx = clamp(tx, -0.5, PL + 0.5);
      ty = clamp(ty, -0.5, PW + 0.5);
    }
    this.fly(a, tx, ty, long ? 19 : clamp(13 + d * 0.28, 14, 20.5), {
      to: m,
      h: long ? d * 0.13 : 0,
      out,
      k,
    });
  }
  cross(a, bx) {
    const i = a.i,
      // a corner is for the tall ones from the back line too
      ck = this.ax(i, a.x) > PL - 2,
      m = wpick(
        bx,
        m =>
          Math.exp((m.phy + (m.p.ht - 180) * 1.2) * 0.03) *
          (PG[m.pos] === 3 ? (ck ? 1 : 1.5) : ck && m.pos === 'CB' ? 1.7 : 1)
      );
    this.st.pa[i]++;
    const er = 1.5 + (80 - a.pas) * 0.04,
      X = clamp(this.ax(i, m.x) + rf(0, 3), 88, PL - 4);
    this.fly(a, this.wx(i, X) + gauss() * er, clamp(m.y + (34 - m.y) * 0.3, 24, 44) + gauss() * er, 19, {
      to: m,
      h: 3.4,
      k: 'cr',
      nocut: 1,
    });
    this.danger = Math.max(this.danger, 0.55);
    if (rnd() < 0.4) this.say(`${a.nm} навешивает в штрафную.`, '', i);
  }
  clear(a) {
    const i = a.i,
      X = this.ax(i, a.x) + rf(24, 44),
      Y = rnd() < 0.24 ? (a.y < 34 ? -1 : PW + 1) : a.y + rf(-14, 14);
    const y = clamp(Y, -0.5, PW + 0.5);
    this.fly(a, this.wx(i, Math.min(X, 96)), y, 19, { h: 5, k: 'clr', out: y < 0 || y > PW ? 1 : null });
  }
  shoot(a, xg, o = {}) {
    // the plan of those who defend: many people behind the ball close the shot, a brave plan leaves it open.
    // With the usual plan it is 1, the numbers were found by tests/plany.py
    const dt_ = this.T[1 - a.i],
      open = clamp(1 + (dt_.mnt - 3) * 0.12 + (dt_.lin - 2) * 0.15 + (dt_.prs - 2) * 0.06, 0.6, 1.45);
    const i = a.i,
      X = this.ax(i, a.x),
      lat = Math.abs(a.y - 34),
      gd = Math.hypot(PL - X, lat),
      g = this.team(1 - i).find(q => q.pos === 'GK'),
      gk = g ? g.gk : 22;
    this.st.sh[i]++;
    // what is shown to the coach is the real chance of an ordinary player
    this.st.xg[i] += o.pk ? 0.77 : clamp(K8 * KH * PCV[a.pos] * xg, 0.003, 0.8);
    a.sho_ = (a.sho_ || 0) + 1;
    let pg =
      K8 *
      KH *
      (o.pk ? 1 / KH : PCV[a.pos] * open) *
      xg *
      Math.exp((a.sho - 74) * 0.0135 - (gk - 77) * 0.0155);
    pg = clamp(pg, 0.003, o.pk ? 0.9 : 0.8);
    const r = rnd();
    let R,
      bl = 0;
    for (const q of this.team(1 - i))
      if (q !== g && Math.hypot(q.x - a.x, q.y - a.y) < 4 && this.ax(i, q.x) > X) bl++;
    const pb = o.pk ? 0 : clamp(0.07 + bl * 0.13, 0, 0.36),
      ps = o.pk ? 0.72 * (1 - pg) : clamp(0.2 + xg * 0.45 + (a.sho - 70) * 0.004, 0.14, 0.5);
    if (r < pg) R = 'goal';
    else {
      const q = rnd();
      R = q < pb ? 'block' : q < pb + ps ? 'save' : rnd() < 0.035 ? 'post' : 'wide';
    }
    const gx = this.wx(i, PL);
    let ty = 34,
      tx = gx,
      v = clamp(20 + (a.sho - 60) * 0.14, 19, 27);
    if (R === 'goal') ty = 34 + (rnd() < 0.5 ? -1 : 1) * rf(1.1, 3.2);
    else if (R === 'save') ty = 34 + rf(-2.6, 2.6);
    else if (R === 'post') ty = 34 + (rnd() < 0.5 ? -1 : 1) * 3.66;
    else if (R === 'wide') {
      ty = 34 + (rnd() < 0.5 ? -1 : 1) * rf(4.6, 10);
      tx = gx + this.dir[i] * 2.5;
    } else {
      tx = a.x + this.dir[i] * 2;
      ty = a.y + (34 - a.y) * 0.1;
    }
    const d = Math.hypot(tx - a.x, ty - a.y);
    Object.assign(this.b, {
      m: 'shot',
      own: null,
      by: a,
      x0: a.x,
      y0: a.y,
      tx,
      ty,
      t: 0,
      T: Math.max(0.12, d / v),
      h: o.head ? 0.8 : R === 'wide' ? rf(0.8, 3.6) : rf(0.2, 2),
      r: R,
      xg,
      gk: g,
      as: o.as ?? (a.asi && this.t - a.ast < 7 ? a.asi : null),
      o,
      to: null,
      out: null,
    });
    this.lastI = i;
    this.danger = 1;
    if (R === 'goal' || R === 'save' || R === 'post') this.st.so[i] += R !== 'post';
  }
  tackle(d, a) {
    const dt = d.def - a.tec,
      p = clamp(K4 + dt * 0.0062 + (d.phy - a.phy) * 0.0016, 0.09, 0.6),
      r = rnd(),
      X = this.ax(a.i, a.x),
      box = X > PL - 16.5 && Math.abs(a.y - 34) < 20.15;
    if (r < p) {
      this.r(d.id, 0.045);
      this.r(a.id, -0.02);
      if (rnd() < 0.06) this.say(`${d.nm} чисто отбирает мяч у ${a.nm}.`, '', d.i);
      if (this.touch(d.i, a.x, a.y, 12, 0.6)) return true;
      if (rnd() < 0.2) {
        this.loose(a.x, a.y, rf(-5, 5), rf(-5, 5));
        return true;
      }
      this.take(d, 1);
      return true;
    }
    const pf = (box ? 0.034 : 0.088) * (1 + (75 - d.def) * 0.012) * (this.T[d.i].prs === 3 ? 1.15 : 1);
    if (r < p + pf) {
      this.foul(d, a, box);
      return true;
    }
    if (rnd() < 0.42) {
      d.st = rf(0.45, 0.95);
      a.dec = Math.min(a.dec, 0.25);
      if (d.pos !== 'GK' && rnd() < 0.1 && X > 65) this.say(`${a.nm} обыгрывает соперника!`, '', a.i);
    }
    return false;
  }
  foul(d, a, box) {
    const i = d.i;
    this.st.fo[i]++;
    this.r(d.id, -0.06);
    const last = this.ax(a.i, a.x) > 75,
      y = rnd() < (last ? 0.32 : 0.23) * (d.yc ? 0.4 : 1);
    let red = false;
    if (y) {
      d.yc = (d.yc || 0) + 1;
      this.st.y[i]++;
      red = d.yc >= 2;
    } else if (rnd() < 0.006) red = true;
    if (red) {
      this.ev.push({ m: this.mi(), t: 'r', i, p: d.id });
      this.say(`Красная карточка! ${d.nm} удалён с поля.`, 'r', i);
      this.r(d.id, -1.4);
      this.gone(d);
    } else if (y) {
      this.ev.push({ m: this.mi(), t: 'y', i, p: d.id });
      this.r(d.id, -0.2);
      this.say(`Жёлтая карточка: ${d.nm}.`, 'y', i);
    }
    if (rnd() < 0.028) this.hurt(a);
    if (box) {
      this.say(`Пенальти! ${d.nm} сбивает ${a.nm}.`, 'p', a.i);
      this.setDead('PK', a.i, this.wx(a.i, PL - 11), 34);
    } else this.setDead('FK', a.i, a.x, a.y);
  }
  gone(a) {
    a.on = false;
    this.off.add(a.id);
    if (this.b.own === a) this.b.own = null;
    const s = a.s;
    this.T[a.i].xi[s] = null;
    if (a.pos === 'GK') {
      const c = this.team(a.i).sort((x, y) => LWA[x.pos] - LWA[y.pos]);
      const o = this.T[a.i].sub.find(id => P(id).pos[0] === 'GK' && !this.used.has(id));
      if (o != null && this.subsLeft[a.i] > 0 && c.length) {
        const v = c.find(x => PG[x.pos] === 3) || c[c.length - 1];
        this.T[a.i].xi[s] = v.id;
        this.T[a.i].xi[v.s] = null;
        v.s = s;
        v.pos = 'GK';
        this.doSub(a.i, s, o);
      }
    }
  }
  hurt(a) {
    const inj = rollInj();
    this.ev.push({ m: this.mi(), t: 'i', i: a.i, p: a.id, inj });
    this.say(`${a.nm} получил травму.`, 'i', a.i);
    a.inj = 1;
    a.en = Math.min(a.en, 30);
    this.skill(a);
    if (a.i !== this.usr || this.autoU) {
      const o = this.bench(a);
      if (o != null && this.subsLeft[a.i] > 0) this.doSub(a.i, a.s, o);
    } else this.need = a;
  }
  bench(a) {
    const l = this.T[a.i].sub
      .filter(id => !this.used.has(id))
      .map(P)
      .filter(p => (p.pos[0] === 'GK') === (a.pos === 'GK'))
      .sort((x, y) => eff(y, a.pos) - eff(x, a.pos));
    return l[0] ? l[0].id : null;
  }
  doSub(i, s, inId) {
    if (this.subsLeft[i] <= 0 || this.used.has(inId)) return false;
    const o = this.ag.find(a => a.i === i && a.s === s && a.on);
    if (!o) return false;
    this.subsLeft[i]--;
    const n = this.mk(i, s, inId);
    n.x = o.x;
    n.y = o.y;
    o.on = false;
    this.ag = this.ag.filter(a => a !== o);
    this.ag.push(n);
    this.T[i].xi[s] = inId;
    this.sub[i].push({ in: inId, out: o.id, m: this.mi() });
    if (this.b.own === o) {
      this.b.own = n;
      n.dec = 0.3;
    }
    if (this.b.to === o) this.b.to = n;
    if (this.b.by === o) this.b.by = n;
    if (this.dead) {
      if (this.dead.tk === o) this.dead.tk = n;
      if (this.dead.pos) this.dead.pos.delete(o);
    }
    this.say(`Замена у «${cn(this.ci[i])}»: ${n.nm} вместо ${o.nm}.`, 's', i);
    if (this.need === o) this.need = null;
    return true;
  }
  retac(i) {
    const t = this.T[i];
    for (const a of this.team(i)) {
      const s = t.xi.indexOf(a.id);
      if (s >= 0) {
        a.s = s;
        a.pos = FORM[t.f][s][0];
        a.d = eff(a.p, a.pos) - a.p.o;
        this.skill(a);
      }
    }
  }
  coach() {
    const m = this.min;
    for (let i = 0; i < 2; i++) {
      if (i === this.usr && !this.autoU) continue;
      const df = this.s[i] - this.s[1 - i],
        t = this.T[i];
      if (i !== this.usr) {
        t.mnt =
          m > 80 && df < 0 ? 5 : m > 62 && df < 0 ? 4 : m > 78 && df === 1 ? 2 : df >= 2 && m > 60 ? 2 : 3;
      }
      if (m > 56 && m < 88 && this.subsLeft[i] > 0 && this.half <= 2 && rnd() < 0.3) {
        const l = this.team(i)
          .filter(a => a.pos !== 'GK' && a.m0 < 45)
          .sort((a, b) => a.en + (a.yc ? -14 : 0) - (b.en + (b.yc ? -14 : 0)));
        const a = l[0];
        if (a && a.en < 90) {
          const o = this.bench(a);
          if (o != null && posPen(P(o), a.pos) < 12) this.doSub(i, a.s, o);
        }
      }
    }
  }
  take(a, win) {
    const b = this.b;
    b.m = 'own';
    b.own = a;
    b.to = null;
    b.chs = null;
    b.z = 0;
    b.vx = b.vy = 0;
    this.lastI = a.i;
    a.hold = 0;
    a.run = null;
    const t = this.T[a.i];
    a.dec = win ? rf(0.25, 0.5) : rf(0.28, 0.75) * (1 - (t.tmp - 2) * 0.16) * (a.pos === 'GK' ? 2.2 : 1);
    if (win) {
      a.asi = null;
    }
  }
  // by the touchline the ball is often knocked out: a throw-in for those who did not touch it last.
  // w: how near to the line, k: how often
  touch(i, x, y, w, k) {
    const l = 34 - Math.abs(y - 34);
    if (l > w || rnd() > k) return false;
    this.lastI = i;
    this.loose(x, y, this.dir[i] * rf(-3, 5), Math.sign(y - 34 || 1) * Math.max(5, l * 1.5 * rf(1.3, 1.7)));
    return true;
  }
  loose(x, y, vx, vy) {
    Object.assign(this.b, { m: 'loose', own: null, to: null, x, y, z: 0, vx, vy, lt: 0 });
  }
  move(dt) {
    for (const a of this.ag) {
      if (!a.on) continue;
      const dx = a.tx - a.x,
        dy = a.ty - a.y,
        d = Math.hypot(dx, dy),
        mx = a.sp * a.ts * (0.84 + a.en * 0.0016),
        v = Math.min(mx, d * 2.6),
        k = Math.min(1, dt * 5.5);
      a.vx += ((d > 0.05 ? (dx / d) * v : 0) - a.vx) * k;
      a.vy += ((d > 0.05 ? (dy / d) * v : 0) - a.vy) * k;
      a.x = clamp(a.x + a.vx * dt, -1, PL + 1);
      a.y = clamp(a.y + a.vy * dt, -1, PW + 1);
      a.ph += Math.hypot(a.vx, a.vy) * dt * 1.75;
    }
    const L = this.ag;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          c = L[j];
        if (!a.on || !c.on) continue;
        const dx = a.x - c.x,
          dy = a.y - c.y,
          q = dx * dx + dy * dy;
        if (q < 0.75 && q > 1e-6) {
          const d = Math.sqrt(q),
            k = ((0.87 - d) * 0.5) / d;
          a.x += dx * k;
          a.y += dy * k;
          c.x -= dx * k;
          c.y -= dy * k;
        }
      }
  }
  moveCel(dt) {
    const s = this.celA;
    for (const a of this.ag) {
      if (!a.on) continue;
      if (a.i === this.celI && a.pos !== 'GK') {
        const cx = this.wx(a.i, PL - 6),
          cy = s && s.y < 34 ? 6 : 62;
        a.tx = a === s ? cx : (s ? s.x : cx) + Math.cos(a.s * 1.7) * 2.4;
        a.ty = a === s ? cy : (s ? s.y : cy) + Math.sin(a.s * 1.7) * 2.4;
        a.ts = 0.95;
      } else {
        const h = this.home(a, 0.4, false);
        a.tx = h[0];
        a.ty = h[1];
        a.ts = 0.45;
      }
    }
    this.move(dt);
  }
  ball(dt) {
    const b = this.b;
    if (b.m === 'own' && b.own) {
      const a = b.own,
        l = Math.hypot(a.vx, a.vy);
      const ux = l > 0.4 ? a.vx / l : this.dir[a.i],
        uy = l > 0.4 ? a.vy / l : 0;
      const k = 0.62 + 0.22 * Math.sin(a.ph * 1.3);
      b.x = lerp(b.x, a.x + ux * k, Math.min(1, dt * 30));
      b.y = lerp(b.y, a.y + uy * k * 0.7, Math.min(1, dt * 30));
      b.z = 0;
      if (b.x < -0.2 || b.x > PL + 0.2 || b.y < -0.2 || b.y > PW + 0.2) this.outOf(a.i, b.x, b.y);
      return;
    }
    if (b.m === 'pass') {
      b.t += dt;
      const q = Math.min(1, b.t / b.T);
      b.x = lerp(b.x0, b.tx, q);
      b.y = lerp(b.y0, b.ty, q);
      b.z = b.h ? 4 * b.h * q * (1 - q) : 0;
      const i = b.by.i;
      if (b.z < 1.9 && q > 0.08)
        for (const o of this.ag) {
          if (!o.on || o.i === i || b.chk.has(o) || o.st > 0) continue;
          const d = Math.hypot(o.x - b.x, o.y - b.y);
          if (d < (o.pos === 'GK' ? 1.7 : 1.05)) {
            b.chk.add(o);
            const p =
              o.pos === 'GK'
                ? 0.8
                : clamp(K7 + (o.def - 72) * 0.007 - (b.by.pas - 72) * 0.004, 0.1, 0.7) *
                  (b.k === 'cr' ? 0.75 : 1);
            if (rnd() < p) {
              this.r(o.id, 0.04);
              this.r(b.by.id, -0.025);
              if (b.k === 'cr' && o.pos !== 'GK') {
                if (rnd() < 0.5) return this.corner(i);
                return this.loose(b.x, b.y, -this.dir[i] * rf(5, 11), rf(-6, 6));
              }
              if (o.pos !== 'GK' && this.touch(o.i, b.x, b.y, 17, 0.65)) return;
              if (rnd() < 0.24) return this.loose(b.x, b.y, rf(-4, 4), rf(-4, 4));
              return this.take(o, 1);
            }
          }
        }
      if (q >= 1) this.arrive();
      return;
    }
    if (b.m === 'shot') {
      b.t += dt;
      const q = Math.min(1, b.t / b.T);
      b.x = lerp(b.x0, b.tx, q);
      b.y = lerp(b.y0, b.ty, q);
      b.z = b.o && b.o.head ? 1.8 * (1 - q) + b.h * q : b.h * Math.sin(q * 1.9);
      if (q >= 1) this.shotEnd();
      return;
    }
    if (b.m === 'loose') {
      b.lt += dt;
      const f = Math.exp(-dt * 1.5);
      b.vx *= f;
      b.vy *= f;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 0 || b.x > PL || b.y < 0 || b.y > PW) return this.outOf(this.lastI, b.x, b.y);
      let bs = null,
        bd = 1.15;
      if (b.lt > 0.12)
        for (const a of this.ag)
          if (a.on && a.st <= 0) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < bd) {
              bd = d;
              bs = a;
            }
          }
      if (bs) this.take(bs, bs.i !== this.lastI);
    }
  }
  arrive() {
    const b = this.b,
      a = b.by,
      i = a.i;
    if (b.out) {
      return this.outOf(i, b.tx, b.ty, b.k === 'clr');
    }
    if (b.k === 'cr') return this.aerial();
    let bs = null,
      bd = 2.3;
    for (const m of this.ag)
      if (m.on && m.st <= 0) {
        const d = Math.hypot(m.x - b.x, m.y - b.y) - (m === b.to ? 0.7 : 0);
        if (d < bd) {
          bd = d;
          bs = m;
        }
      }
    if (!bs) return this.loose(b.x, b.y, ((b.tx - b.x0) / b.T) * 0.28, ((b.ty - b.y0) / b.T) * 0.28);
    if (bs.i !== i) {
      this.r(a.id, -0.02);
      return this.take(bs, 1);
    }
    const [od, o] = this.near(bs, 1 - i);
    if (o && od < 0.95 && rnd() < clamp(0.13 + (o.def - bs.tec) * 0.005, 0.03, 0.35)) {
      this.r(o.id, 0.03);
      if (this.touch(o.i, b.x, b.y, 12, 0.6)) return;
      return this.take(o, 1);
    }
    // a bad touch right by the line: the ball runs out
    if (34 - Math.abs(b.y - 34) < 5 && rnd() < 0.05) return this.touch(i, b.x, b.y, 9, 1);
    this.st.pc[i]++;
    this.r(a.id, 0.007);
    bs.asi = a;
    bs.ast = this.t;
    if (b.k === 'thr' && this.ax(i, bs.x) > 82) {
      this.danger = Math.max(this.danger, 0.7);
      if (rnd() < 0.35) this.say(`Отличный пас вразрез на ${bs.nm}!`, '', i);
    }
    this.take(bs);
    if (b.k === 'thr') bs.dec *= 0.6;
  }
  aerial() {
    const b = this.b,
      i = b.by.i,
      L = this.ag.filter(a => a.on && a.pos !== 'GK' && Math.hypot(a.x - b.x, a.y - b.y) < 4.6);
    const at = L.filter(a => a.i === i),
      df = L.filter(a => a.i !== i);
    const g = this.team(1 - i).find(q => q.pos === 'GK');
    if (g && this.ax(i, b.x) > 98 && rnd() < 0.42) {
      this.say(`${g.nm} снимает мяч с головы.`, '', 1 - i);
      g.x = b.x;
      g.y = b.y;
      return this.take(g, 1);
    }
    const pw = a =>
      Math.exp(
        (a.phy - 70 + (a.p.ht - 182) * 1.7 + (a.i === i ? (a.sho - 70) * 0.4 : (a.def - 70) * 0.7)) * 0.033
      );
    const A = Math.max(0, ...at.map(pw)),
      Dd = Math.max(0, ...df.map(pw));
    if (!at.length && !df.length) return this.loose(b.x, b.y, rf(-2, 2), rf(-2, 2));
    if (A > 0 && rnd() < A / (A + Dd * 1.25)) {
      const m = at.sort((x, y) => pw(y) - pw(x))[0];
      this.st.pc[i]++;
      m.x = lerp(m.x, b.x, 0.7);
      m.y = lerp(m.y, b.y, 0.7);
      const head = rnd() < 0.72;
      return this.shoot(m, this.xg(m, b.x, b.y, head), { head, as: b.by });
    }
    const r = rnd();
    if (r < 0.36) return this.corner(i);
    this.lastI = 1 - i;
    this.loose(b.x, b.y, -this.dir[i] * rf(6, 14), rf(-9, 9));
  }
  shotEnd() {
    const b = this.b,
      a = b.by,
      i = a.i,
      R = b.r,
      g = b.gk;
    if (R === 'goal') return this.goal(a, b.as, b.o.pk);
    if (R === 'save') {
      this.st.sv[1 - i]++;
      if (g) {
        this.r(g.id, 0.12 + b.xg * 0.9);
        g.y = lerp(g.y, b.ty, 0.8);
      }
      this.r(a.id, 0.06);
      if (b.xg > 0.12 || rnd() < 0.8)
        this.say(`${a.nm} бьёт${b.o.pk ? ' с пенальти' : ''}, ${g ? g.nm : 'вратарь'} спасает!`, 'c', i);
      const q = rnd();
      if (q < 0.6 && g) {
        g.x = this.wx(1 - i, 1.2);
        return this.take(g, 1);
      }
      if (q < 0.9) return this.corner(i);
      return this.loose(this.wx(i, PL - 4), b.ty + rf(-3, 3), -this.dir[i] * rf(4, 9), rf(-6, 6));
    }
    if (R === 'post') {
      this.say(`Штанга! ${a.nm} был близок к голу.`, 'c', i);
      this.shake = 4;
      return this.loose(this.wx(i, PL - 3), b.ty, -this.dir[i] * rf(6, 12), rf(-6, 6));
    }
    if (R === 'block') {
      if (rnd() < 0.5) this.say(`Защита блокирует удар ${a.nm}.`, '', i);
      if (rnd() < 0.7) return this.corner(i);
      return this.loose(b.x, b.y, rf(-8, 8), rf(-8, 8));
    }
    this.r(a.id, -0.03);
    if (b.xg > 0.16 || rnd() < 0.75)
      this.say(
        pick([`${a.nm} пробивает мимо.`, `Удар ${a.nm} выше ворот.`, `${a.nm} упускает момент.`]),
        b.xg > 0.16 ? 'c' : '',
        i
      );
    // a touch of a defender on the way
    if (rnd() < 0.2) return this.corner(i);
    this.setDead('GK', 1 - i, this.wx(1 - i, 5.5), 34 + rf(-6, 6));
  }
  goal(a, as, pk) {
    const i = a.i;
    if (as && (!as.on || as.id === a.id || as.i !== i)) as = null;
    if (pk) as = null;
    this.s[i]++;
    this.ev.push({ m: this.mi(), t: 'g', i, p: a.id, a: as ? as.id : null, pen: pk ? 1 : undefined });
    this.r(a.id, 1.0);
    if (as) this.r(as.id, 0.62);
    for (const q of this.team(1 - i)) this.r(q.id, q.pos === 'GK' ? -0.28 : PG[q.pos] === 1 ? -0.2 : -0.09);
    for (const q of this.team(i)) this.r(q.id, 0.08);
    this.say(
      `Гол! ${a.nm}${pk ? ' с пенальти' : ''}${as ? ', передача: ' + as.nm : ''}. ${this.s[0]}:${this.s[1]}.`,
      'g',
      i
    );
    this.cel = 2.9;
    this.celI = i;
    this.celA = a;
    this.shake = 10;
    this.dead = null;
    this.b = { x: this.wx(i, PL + 1.2), y: this.b.ty ?? 34, z: 0, m: 'dead', own: null };
    this.flash = 1;
    if (this.onGoal) this.onGoal(i, a);
  }
  corner(i) {
    this.st.co[i]++;
    const y = this.b.y < 34 ? 0.4 : PW - 0.4;
    this.setDead('CK', i, this.wx(i, PL - 0.4), y);
  }
  outOf(i, x, y, clr) {
    if (y < 0 || y > PW) return this.setDead('TI', 1 - i, clamp(x, 2, PL - 2), y < 0 ? 0 : PW);
    const X = this.ax(i, x);
    if (X >= PL - 0.5) return this.setDead('GK', 1 - i, this.wx(1 - i, 5.5), 34 + rf(-6, 6));
    return this.corner(1 - i);
  }
  setDead(k, i, x, y) {
    const tm = this.team(i),
      b = this.b;
    Object.assign(b, { m: 'dead', own: null, to: null, x, y, z: 0 });
    this.lastI = i;
    for (const a of this.ag) a.run = null;
    const D0 = { k, i, x, y, t: { GK: 1.3, TI: 0.8, CK: 3.4, FK: 1.2, PK: 2.6 }[k], pos: new Map() },
      T = this.T[i];
    const nr = l => l.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    let tk;
    const by = id => tm.find(a => a.id === id);
    const X = this.ax(i, x),
      fld = tm.filter(a => a.pos !== 'GK');
    if (k === 'GK') tk = tm.find(a => a.pos === 'GK') || tm[0];
    else if (k === 'PK') tk = by(T._pen) || fld.sort((a, c) => c.sho - a.sho)[0];
    else if (k === 'CK') tk = by(T._cor) || fld.sort((a, c) => c.pas - a.pas)[0];
    else if (k === 'FK' && X > 66) tk = by(T._fk) || fld.sort((a, c) => c.sho + c.pas - a.sho - a.pas)[0];
    else tk = nr(fld.length ? fld : tm);
    if (!tk) tk = tm[0];
    D0.tk = tk;
    if (k === 'CK' || (k === 'FK' && X > 72 && Math.abs(y - 34) > 14)) {
      D0.cr = 1;
      const L = fld.filter(a => a !== tk).sort((a, c) => c.p.ht + c.phy * 0.5 - (a.p.ht + a.phy * 0.5));
      L.slice(0, 6).forEach((a, n) =>
        D0.pos.set(a, [this.wx(i, PL - rf(5, 12)), 34 + [-6, -3, 0, 3, 6, 1][n] + rf(-1, 1)])
      );
      const O = this.team(1 - i).filter(a => a.pos !== 'GK');
      O.sort((a, c) => c.def - a.def)
        .slice(0, 8)
        .forEach((a, n) =>
          D0.pos.set(a, [this.wx(i, PL - rf(3, 9)), 34 + [-7, -4.5, -2, 0, 2, 4.5, 7, 1][n] + rf(-0.8, 0.8)])
        );
    }
    if (k === 'FK' && X > 74 && Math.abs(y - 34) <= 14) {
      D0.sh = 1;
      const O = this.team(1 - i)
          .filter(a => a.pos !== 'GK')
          .slice(0, 4),
        gx = this.wx(i, PL),
        d = Math.hypot(gx - x, 34 - y);
      O.forEach((a, n) =>
        D0.pos.set(a, [x + ((gx - x) / d) * 9.1, y + ((34 - y) / d) * 9.1 + (n - 1.5) * 0.8])
      );
    }
    if (k === 'PK') {
      for (const a of this.ag)
        if (a.on && a !== tk) {
          if (a.pos === 'GK' && a.i !== i) D0.pos.set(a, [this.wx(i, PL - 0.3), 34]);
          else if (a.pos !== 'GK') D0.pos.set(a, [this.wx(i, PL - 18.5 - (a.s % 3) * 1.6), 14 + a.s * 4]);
        }
      this.danger = 1;
    }
    this.dead = D0;
    if (k === 'CK' && rnd() < 0.5) this.say(`Угловой, «${cn(this.ci[i])}».`, '', i);
  }
  exec() {
    const d = this.dead,
      i = d.i;
    this.dead = null;
    const tm = this.team(i);
    if (!tm.length) return;
    if (d.k === 'KO') {
      const a = tm.slice().sort((p, q) => LWA[q.pos] - LWA[p.pos])[0];
      a.x = PL / 2 - this.dir[i] * 0.5;
      a.y = 34;
      this.b.x = PL / 2;
      this.b.y = 34;
      this.take(a);
      const m =
        tm
          .filter(q => q !== a && PG[q.pos] === 2)
          .sort((p, q) => Math.abs(p.y - 34) - Math.abs(q.y - 34))[0] || tm.find(q => q !== a);
      if (m) this.pass(a, m, m.x, m.y, '');
      return;
    }
    let a = d.tk && d.tk.on && tm.includes(d.tk) ? d.tk : tm[0];
    if (d.k !== 'GK' || Math.hypot(a.x - d.x, a.y - d.y) > 3) {
      a.x = clamp(d.x - this.dir[i] * 0.4, 0, PL);
      a.y = clamp(d.y, 0, PW);
    }
    if (d.k === 'PK') {
      a.x = this.wx(i, PL - 11);
      a.y = 34;
      return this.shoot(a, 0.77, { pk: 1 });
    }
    if (d.sh && rnd() < 0.72) {
      const X = this.ax(i, a.x);
      return this.shoot(a, clamp(0.075 - (PL - X - 18) * 0.003 + (a.sho - 75) * 0.0012, 0.02, 0.12), {});
    }
    if (d.cr) {
      const bx = tm.filter(m => m !== a && this.ax(i, m.x) > 86);
      if (bx.length) return this.cross(a, bx);
    }
    if (d.k === 'GK' && (this.T[i].pas === 3 || rnd() < 0.38)) {
      const m = wpick(
        tm.filter(q => PG[q.pos] >= 2),
        q => 1
      );
      if (m) return this.pass(a, m, m.x, m.y, 'long');
    }
    this.take(a);
    a.dec = 0.05;
    this.lastI = i;
  }
  endCheck() {
    const h = this.half,
      e = [0, 45, 90, 105, 120][h],
      m = this.min;
    if (m < e + (h === 1 ? Math.min(2, this.add) : h === 2 ? this.add : 0.6)) return;
    const b = this.b,
      i = b.own ? b.own.i : -1;
    if (m < e + 5.5 && (b.m === 'shot' || this.dead?.k === 'PK' || (i >= 0 && this.ax(i, b.x) > 80))) return;
    if (h === 1) {
      this.brk = 'ht';
      this.say(`Перерыв. ${this.s[0]}:${this.s[1]}.`, 'w');
    } else if (h === 2) {
      if (this.ko && this.level()) {
        this.brk = 'et';
        this.et = 1;
        this.say('Основное время завершено. Будет дополнительное.', 'w');
      } else return this.fin();
    } else if (h === 3) {
      this.brk = 'et2';
    } else {
      if (this.level()) this.pk();
      return this.fin();
    }
  }
  level() {
    const g = this.agg;
    return g ? this.s[0] + g[0] === this.s[1] + g[1] : this.s[0] === this.s[1];
  }
  next() {
    if (!this.brk) return;
    this.brk = null;
    this.half++;
    this.t = 0;
    this.dir = [-this.dir[0], -this.dir[1]];
    for (const a of this.ag) {
      a.en = Math.min(100, a.en + (this.half === 2 ? 5 : 2));
      a.run = null;
      a.st = 0;
    }
    this.kick(this.half % 2 ? 0 : 1, true);
  }
  pk() {
    const S = [0, 1].map(i => ({
      a: avg(this.team(i), a => a.sho),
      d: this.team(i).find(a => a.pos === 'GK')?.gk || 40,
    }));
    this.p = [0, 0];
    this.pks = [];
    const K = [0, 1].map(i =>
      this.team(i)
        .filter(a => a.pos !== 'GK')
        .sort((a, b) => b.sho - a.sho)
    );
    let n = 0;
    while (n < 30) {
      for (let i = 0; i < 2; i++) {
        const k = K[i][n % Math.max(1, K[i].length)],
          ok = rnd() < clamp(0.77 + ((k?.sho || 50) - S[1 - i].d) * 0.005, 0.55, 0.92);
        this.p[i] += ok;
        this.pks.push({ i, n: k?.nm || '', ok });
        if (n < 5) {
          const l0 = 5 - n - 1,
            l1 = i ? l0 : l0 + 1;
          if (this.p[0] > this.p[1] + l1 || this.p[1] > this.p[0] + l0) return;
        }
      }
      n++;
      if (n >= 5 && this.p[0] !== this.p[1]) return;
    }
    if (this.p[0] === this.p[1]) this.p[0]++;
  }
  fin() {
    this.over = true;
    for (let i = 0; i < 2; i++) {
      const d = clamp(this.s[i] - this.s[1 - i], -3, 3);
      for (const id of this.xi0[i].concat(this.sub[i].map(s => s.in)))
        if (id != null) {
          this.r(id, d * 0.14 + (this.s[1 - i] === 0 && PG[P(id).pos[0]] < 2 ? 0.35 : 0));
        }
    }
    const k = x => Math.round(this.rat[x] * 10) / 10,
      rat = {};
    for (const x in this.rat) rat[x] = k(x);
    const tp = this.st.pos[0] + this.st.pos[1],
      po = Math.round((this.st.pos[0] / tp) * 100);
    this.say(
      this.p ? `Серия пенальти: ${this.p[0]}:${this.p[1]}.` : `Финальный свисток. ${this.s[0]}:${this.s[1]}.`,
      'w'
    );
    const q = 4.3;
    this.res = {
      s: this.s.slice(),
      ev: this.ev,
      xi: this.xi0,
      f: this.f0,
      sub: this.sub,
      rat,
      p: this.p,
      et: this.et,
      pks: this.pks,
      st: {
        sh: this.st.sh,
        so: this.st.so,
        pos: [po, 100 - po],
        xg: this.st.xg.map(x => +x.toFixed(2)),
        co: this.st.co,
        fo: this.st.fo,
        pa: this.st.pa.map(x => Math.round(x * q)),
        ac: this.st.pa.map((x, i) => Math.round((this.st.pc[i] / Math.max(1, x)) * 100)),
      },
    };
    this.en = {};
    for (const a of this.ag) this.en[a.id] = a.en;
  }
  run() {
    let n = 0;
    while (!this.over && n++ < 60000) {
      this.step(1 / 20);
      if (this.brk) this.next();
    }
    if (!this.over) this.fin();
    return this.res;
  }
}
