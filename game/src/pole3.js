'use strict';
// Матч в 3D поверх MV. Движок не меняется: его шаг только читается, а показ идёт на 0,6 с позже,
// поэтому замах, бросок вратаря и прыжок начинаются до касания мяча. Свои случайные числа: Math.random.
// Любая ошибка молча возвращает прежний плоский вид.
(() => {
  if (typeof MV === 'undefined' || typeof View === 'undefined') return;
  if (SET.m3 == null) SET.m3 = 1;
  const Flat = View,
    LAG = 0.6,
    REC = 0.05,
    JOY = 7.6, // сколько секунд радуемся перед повтором, в конце два лица крупно
    cl = (x, a, b) => (x < a ? a : x > b ? b : x),
    ss = (a, b, x) => {
      const u = cl((x - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    },
    wait = ms => new Promise(r => setTimeout(r, ms)),
    el = (h, c) => {
      const e = document.createElement('div');
      e.className = c;
      e.innerHTML = h;
      return e;
    };

  // ---------- запись матча ----------
  class Rec {
    constructor(m, ids) {
      this.m = m;
      this.ids = ids;
      this.tape = new TRX.Tape(40, 18);
      this.T = 0;
      this.nx = 0;
      this.goals = [];
      this.left = [];
      this.ex = null;
      this.half = m.half;
      // сцены у поля: что из протокола уже показано, кто ждёт замены
      this.en = m.ev.length;
      this.sn = m.sub.map(l => l.length);
      this.al = new Map();
      this.pend = [];
      this.coT = 0;
      const own = m.step;
      this.undo = () => {
        if (m.step === this.fn) delete m.step;
      };
      this.fn = dt => {
        // досчитать матч: запись не нужна
        if (m.autoU || m.over) return own.call(m, dt);
        const w = this.before();
        own.call(m, dt);
        this.T += dt;
        try {
          this.after(w, dt);
        } catch (e) {
          P3.fail(e);
        }
      };
      m.step = this.fn;
      this.still();
    }
    slot(id) {
      // вышедший на замену бегает в теле прежнего игрока, пока её не показали
      if (this.al.has(id)) return this.al.get(id);
      let k = this.ids.indexOf(id);
      if (k < 0) {
        k = this.ids.push(id) - 1;
        P3.late(k, id);
      }
      return k;
    }
    // новый тайм или начало записи: все уже стоят на местах
    still() {
      this.tape.clear();
      this.goals.length = 0;
      this.T += 1;
      this.snap(this.T - LAG - 0.02);
      this.snap(this.T);
      this.nx = this.T + REC;
      this.cut = 1;
    }
    before() {
      const m = this.m,
        b = m.b;
      if (m.half !== this.half) {
        this.half = m.half;
        this.left.length = 0;
        this.still();
      }
      return {
        b,
        m: b.m,
        own: b.own,
        by: b.by,
        chk: b.chk,
        o: b.o,
        r: b.r,
        gk: b.gk,
        k: b.k,
        x: b.x,
        y: b.y,
        z: b.z,
        x0: b.x0,
        y0: b.y0,
        tx: b.tx,
        ty: b.ty,
        T: b.T,
        vx: b.vx,
        vy: b.vy,
        d: m.dead,
        s: m.s[0] + m.s[1],
        fo: m.st.fo[0] + m.st.fo[1],
        ag: m.ag.map(a => [a, a.st, a.x, a.y]),
      };
    }
    // добавочное время показа: движок стоит, картинка идёт. Вратарь успевает встать с мячом, упавший подняться.
    // На счёт не влияет: шаги движка те же и в том же порядке
    wait(s, now) {
      if (SET.spd > 2 || !(P3.in || now)) return;
      const L = this.tape.S,
        a = L[L.length - 1],
        n = Math.round(s / 0.1),
        U = 0.3;
      for (let i = 1; i <= n; i++) {
        const u = i * 0.1,
          k = Math.exp(-u / U),
          p = a.p.slice();
        for (let j = 0; j < p.length; j += 4)
          if (p[j] > -90) {
            p[j] += p[j + 2] * U * (1 - k);
            p[j + 1] += p[j + 3] * U * (1 - k);
            p[j + 2] *= k;
            p[j + 3] *= k;
          }
        this.tape.push({ ...a, p, t: this.T + u });
      }
      this.T += n * 0.1;
      this.pad = (this.pad || 0) + n * 0.1;
      this.nx = this.T + REC;
    }
    ev(k, te, o) {
      this.tape.ev({ k, te, ...o });
    }
    act(a, c, te, o = {}) {
      if (a) this.ev('act', te, { id: this.slot(a.id), c, ...o });
    }
    // показывать ли сцены: на быстрой перемотке им не место
    show() {
      return SET.spd <= 2 && P3.S && P3.S.live3;
    }
    // новые замены. inn: замена сделана внутри шага движка, мяч может быть в игре
    subs(inn) {
      const m = this.m;
      for (let i = 0; i < 2; i++)
        while (this.sn[i] < m.sub[i].length) {
          const q = m.sub[i][this.sn[i]++],
            out = this.slot(q.out);
          this.al.delete(q.out);
          let k = this.ids.indexOf(q.in);
          if (k < 0) k = this.slot(q.in);
          // перерыв или быстрая игра: без показа
          if (!this.show() || m.brk || m.t < 0.5 || (this.off0 && this.off0.has(q.out))) continue;
          const a = P(q.out),
            b = P(q.in);
          this.pend.push({ i, out, in: k, id: q.in, pid: q.in, a: a ? a.no : '', b: b ? b.no : '' });
          if (inn) this.al.set(q.in, out);
        }
    }
    // показать накопленные замены с момента te. Возвращает, сколько это займёт
    subShow(te) {
      let d = 0;
      for (const i of [0, 1]) {
        const L = this.pend.filter(q => q.i === i).slice(0, 3);
        if (!L.length) continue;
        this.ev('sub', te + d, { i, L });
        d += 4.5 + (L.length - 1) * 1.2;
      }
      for (const q of this.pend) this.al.delete(q.id);
      this.pend = [];
      return d;
    }
    // замена с экрана тактики: игра и так стояла
    outside() {
      this.subs();
      if (!this.pend.length || this.pad > 0) return;
      const d = this.subShow(this.T - LAG + 0.04);
      this.wait(Math.max(0.1, d - LAG + 0.1), 1);
      this.snap(this.T);
    }
    // ближайший соперник к месту
    foe(i, x, y, r, gk) {
      let o = null;
      for (const a of this.m.ag)
        if (a.on && a.i === i && (gk || a.pos !== 'GK')) {
          const d = Math.hypot(a.x - x, a.y - y);
          if (d < r) {
            r = d;
            o = a;
          }
        }
      return o;
    }
    after(w, dt) {
      const m = this.m,
        b = m.b,
        T = this.T,
        dir = (a, x, y) => Math.atan2(x - a.x, y - a.y),
        L = a => (a.p.ft === 'L' ? 'L' : ''),
        X = x => x - 52.5,
        Z = y => y - 34;
      this.subs(1);
      const N = m.ev.slice(this.en),
        show = this.show();
      this.en = m.ev.length;
      let mark = b !== w.b || b.m !== w.m || b.own !== w.own || b.chk !== w.chk;
      // розыгрыш начался: исполнителя движок ставит к мячу сразу
      if (w.d && !m.dead && !m.over) {
        this.ex = { k: w.d.k, t: T };
        for (const [a, , x, y] of w.ag)
          if (a.on && !(this.dc && this.dc.on && a === w.d.tk) && Math.hypot(a.x - x, a.y - y) > 2.6)
            this.ev('snap', T - 0.62, { id: this.slot(a.id), x: X(a.x), z: Z(a.y), yaw: dir(a, 52.5, 34) });
      }
      const ex = this.ex && T - this.ex.t < 1.1 ? this.ex.k : '';
      // пас
      if (b.m === 'pass' && b.chk !== w.chk) {
        const a = b.by,
          yaw = dir(a, b.tx, b.ty),
          far = b.k === 'long' || b.k === 'cr' || b.k === 'clr' || ex === 'GK';
        if (ex === 'TI') {
          this.act(a, 'throwin', T, { yaw, yt: 0.2, slow: 0.1 });
          this.ev('hands', T - 0.55, { id: this.slot(a.id), d: 0.55 });
        } else
          this.act(a, (far ? 'shot' : 'pass') + L(a), T, { yaw, kick: 1, slow: far ? 0.7 : 1, look: !far });
        this.ex = null;
      }
      // удар
      if (b.m === 'shot' && (w.m !== 'shot' || b.o !== w.o)) {
        const a = b.by,
          yaw = dir(a, b.tx, b.ty);
        if (b.o && b.o.head) this.act(a, 'head', T, { yaw, yt: 0.3, slow: 0.6 });
        else this.act(a, 'shot' + L(a), T, { yaw, yt: 0.3, kick: 1, slow: 0.75 });
        this.ex = null;
      }
      // приём: нога выходит к мячу и гасит его
      if (
        w.m === 'pass' &&
        b.m === 'own' &&
        b.own &&
        b.own.pos !== 'GK' &&
        w.by &&
        b.own.i === w.by.i &&
        b.own !== w.by
      ) {
        const a = b.own,
          st = Math.hypot(a.vx, a.vy) < 2;
        this.act(a, 'recv' + L(a), T, {
          ...(st ? { yaw: dir(a, w.by.x, w.by.y), yt: 0.15 } : {}),
          kick: 2,
          slow: st ? 0.5 : 0.9,
          look: 1,
        });
      }
      // чем кончился удар
      if (w.m === 'shot' && (b.m !== 'shot' || b.o !== w.o)) this.shotEnd(w);
      // верховая борьба
      if (w.m === 'pass' && w.k === 'cr' && b.chk === w.chk && b.m !== 'pass' && b.m !== 'shot') {
        const g = b.m === 'own' && b.own && b.own.pos === 'GK' ? b.own : null;
        if (g) this.act(g, 'catch', T, { yaw: dir(g, w.x0, w.y0), slow: 0.3 });
        else
          this.act(this.foe(1 - w.by.i, w.tx, w.ty, 4) || this.foe(w.by.i, w.tx, w.ty, 4), 'head', T, {
            yaw: dir({ x: w.tx, y: w.ty }, 52.5, 34),
            yt: 0.2,
            slow: 0.6,
          });
      } else if (
        b.m === 'own' &&
        b.own &&
        b.own.pos === 'GK' &&
        w.own !== b.own &&
        w.m !== 'dead' &&
        w.m !== 'shot'
      )
        this.act(b.own, 'catch', T, { yaw: dir(b.own, w.x - (w.vx || 0), w.y - (w.vy || 0)), slow: 0.4 });
      // фол
      const fo = m.st.fo[0] + m.st.fo[1] > w.fo;
      if (w.m === 'own' && w.own) {
        const a = w.own,
          c = b.m === 'own' && b.own && b.own.i !== a.i ? b.own : null;
        if (fo) {
          const d =
            this.foe(1 - a.i, a.x, a.y, 3) || (this.left[0] && T - this.left[0].t < 0.1 ? null : null);
          this.act(d, 'slide' + (Math.random() < 0.5 ? 'L' : ''), T, {
            yaw: d ? dir(d, a.x, a.y) : 0,
            yt: 0.1,
            free: 1,
            drag: 2.6,
          });
          this.act(a, 'fall', T + 0.04, { free: 1, drag: 2.2, force: 1 });
          this.w8 = 1.1;
        } else if (c || (b.m === 'loose' && b.lt === dt) || (b.m === 'loose' && b.lt === 0)) {
          const d = c || this.foe(1 - a.i, a.x, a.y, 2.4);
          if (d && d.pos !== 'GK')
            this.act(d, (Math.random() < 0.28 ? 'slide' : 'poke') + (Math.random() < 0.5 ? 'L' : ''), T, {
              yaw: dir(d, w.x, w.y),
              yt: 0.1,
              slow: 0.7,
            });
        }
      }
      // отбор не вышел: соперник выбросил ногу мимо
      if (!fo && !m.dead && b.m === 'own')
        for (const [a, st] of w.ag)
          if (a.on && st <= 0 && a.st > 0.3 && a.pos !== 'GK') {
            const sl = Math.random() < 0.35;
            this.act(a, (sl ? 'slide' : 'poke') + (Math.random() < 0.5 ? 'L' : ''), T, {
              yaw: dir(a, b.x, b.y),
              yt: 0.1,
              ...(sl ? { free: 1, drag: 2.4 } : { slow: 0.5 }),
            });
          }
      // карточка, травма, указание на точку: судья и врачи успевают это показать
      if (show && !m.over) {
        let q = 0;
        for (const e of N)
          if (e.t === 'y' || e.t === 'r') {
            const o = w.ag.find(z => z[0].id === e.p),
              sec = e.t === 'r' && o && o[0].yc >= 2;
            this.ev('card', T + q, { id: this.slot(e.p), red: e.t === 'r', sec });
            q += sec ? 4.7 : 3.5;
          } else if (e.t === 'i') {
            this.ev('med', T + q, { id: this.slot(e.p) });
            q += 6;
          }
        if (m.dead && m.dead !== w.d && m.dead.k === 'PK') {
          this.ev('pen', T + q, { s: m.dir[m.dead.i] > 0 ? 1 : -1 });
          q += 1.9;
        }
        if (this.pend.length && m.dead) q += this.subShow(T + q);
        this.ex8 = q;
      } else if (this.pend.length && !show) {
        for (const q of this.pend) this.al.delete(q.id);
        this.pend = [];
      }
      if (m.dead && m.dead !== w.d) {
        const k = m.dead.k,
          d = { GK: 1.35, TI: 0.75, CK: 1.9 }[k];
        if (!fo) this.w8 = { GK: 0.6, TI: 0.6, CK: 1 }[k] || 0;
        if (show) {
          const s = m.dead.x > 52.5 ? 1 : -1;
          // помощник поднимает флажок
          if (k === 'TI' && (m.dead.y < 34 ? -1 : 1) === s) this.ev('flag', T + 0.12, { s, f: 'up' });
          if (k === 'GK' || k === 'CK') this.ev('flag', T + 0.12, { s, f: 'side' });
          // взгляд на тренера: после гола всегда, в игре изредка
          const g = k === 'KO' && this.goals[0];
          if (g) {
            this.ev('coach', T, { i: m.usr, d: 2.3, m: g.i === m.usr ? 'joy2' : 'angry' });
            this.ex8 += 2.3;
            this.coT = T;
          } else if (k === 'GK' && !this.ex8 && w.m === 'shot' && w.by && w.by.on && T - (this.faT ?? -99) > 30) {
            // промах: крупно лицо того, кто бил
            this.faT = T;
            this.ev('face', T + 0.75, { id: this.slot(w.by.id), d: 1.9 });
            this.ex8 = 2.7;
          } else if (k === 'GK' && !this.ex8 && T - this.coT > 60 && Math.random() < 0.6) {
            this.coT = T;
            this.ev('coach', T + 0.9, { i: Math.random() < 0.7 ? m.usr : 1 - m.usr, d: 2.6 });
            this.ex8 = 3.5;
          }
        }
        if (d && !fo) {
          let vx = w.vx || 0,
            vz = w.vy || 0;
          if (w.m === 'shot' || w.m === 'pass') {
            vx = (w.tx - w.x0) / w.T;
            vz = (w.ty - w.y0) / w.T;
          }
          if (w.m === 'own' && w.own) {
            vx = w.own.vx * 1.4;
            vz = w.own.vy * 1.4;
          }
          const s = w.x > 52.5 ? 1 : -1;
          if (k === 'CK' && w.m === 'shot') {
            vx = s * 4;
            vz = (w.y < 34 ? -1 : 1) * 9;
          } else if (k === 'CK') {
            vx = s * Math.max(6, Math.abs(vx) * 0.5);
            vz *= 0.5;
          }
          this.ev('fly', T, {
            x: X(w.x),
            y: 0.11 + (w.z || 0),
            z: Z(w.y),
            vx,
            vz,
            vy: k === 'CK' ? 3 : w.m === 'shot' ? 0.5 : 0,
            d,
          });
        }
        if (this.ex8) this.w8 = Math.max(this.w8 || 0, this.ex8 + 0.1);
        // стандарт: после паузы монтажная склейка, все уже на местах
        this.dc = null;
        if (k === 'PK' || k === 'CK' || (k === 'FK' && (m.dead.sh || m.dead.cr))) {
          if (!this.w8 && SET.spd <= 2) this.w8 = 1;
          this.dc = { D: m.dead, t: T + (SET.spd <= 2 ? this.w8 : 0) + { PK: 0.9, CK: 1, FK: 0.35 }[k] };
        }
        if (k === 'KO') {
          for (const g of this.goals) g.e.d = T - g.t;
          this.ev('noup', T);
        }
        mark = true;
      }
      if (m.s[0] + m.s[1] > w.s) this.goal(w);
      // удалённый уходит с поля сам
      for (const [a, , x, y] of w.ag)
        if (!a.on && m.off.has(a.id) && !this.left.some(q => q.id === a.id))
          this.left.push({ id: a.id, x: X(x), z: Z(y), t: T + (this.ex8 || 0), i: a.i });
      if (mark || T >= this.nx) {
        this.snap(T);
        this.nx = T + REC - 1e-4;
      }
      if (this.ex8) this.w8 = Math.max(this.w8 || 0, this.ex8 + 0.1);
      this.ex8 = 0;
      if (this.w8) {
        this.wait(this.w8);
        this.w8 = 0;
      }
    }
    shotEnd(w) {
      if (this.pk && this.pk.end > this.T + 1) this.pk.end = this.T + 1;
      if (w.r === 'save' && this.m.b.own === w.gk) this.w8 = 1.4;
      const m = this.m,
        g = w.gk,
        T = this.T,
        R = w.r;
      if (!g || !g.on || R === 'block') return;
      const s = w.tx > 52.5 ? 1 : -1,
        z = w.ty - 34,
        o = { yaw: Math.atan2(-s, 0), yt: 0.4 },
        D = { x: 0, z, y: 0.11 + (w.z || 0) };
      if (R === 'save') this.act(g, 'diveLo', T, { ...o, dive: D });
      else if (Math.abs(z) < 6.4)
        this.act(g, 'diveLo', T + (R === 'goal' ? 0.08 : 0), {
          ...o,
          dive: { ...D, z: cl(z, -3.6, 3.6), miss: 1 },
        });
    }
    goal(w) {
      const m = this.m,
        T = this.T,
        i = m.celI,
        a = m.celA,
        s = w.tx > 52.5 ? 1 : -1,
        d = Math.hypot(w.tx - w.x0, w.ty - w.y0),
        v = d / w.T,
        id = this.slot(a.id),
        e = {
          side: s,
          x: s * 52.5,
          y: 0.11 + (w.z || 0),
          z: w.ty - 34,
          v: cl(v, 12, 30),
          vz: (w.ty - w.y0) / w.T,
          d: 60,
          home: i === 0,
          id,
          joy: this.show() ? JOY : 0,
        };
      this.ev('goal', T, e);
      const L = this.tape.E;
      this.goals = [
        {
          t: T,
          i,
          a,
          id,
          e: L.find(q => q.k === 'goal' && q.te === T),
          fl: w.T,
          side: s,
          z: w.ty - 34,
          clock: m.clock(),
          sc: m.s.slice(),
          p: a.p,
          nm: a.nm,
        },
      ];
      // радость и огорчение
      this.ev('up', T + 0.35, { id, c2: 'arms' });
      for (const q of m.team(i))
        if (q !== a && q.pos !== 'GK')
          this.ev('up', T + 0.4 + Math.random() * 0.5, {
            id: this.slot(q.id),
            c2: Math.random() < 0.6 ? 'up' : 'arms',
          });
      for (const q of m.team(1 - i))
        if (q.pos !== 'GK' && Math.random() < 0.6)
          this.ev('up', T + 0.7 + Math.random() * 0.6, { id: this.slot(q.id), c2: 'sad' });
      const g = w.gk;
      if (g && g.on) this.act(g, 'knees', T + 2.1, { slow: 0 });
    }
    // место бьющего: разбег перед мячом
    run(D, dir, t) {
      const gx = dir > 0 ? 105 : 0,
        tx = D.k === 'CK' ? gx - (gx ? 8 : -8) : gx,
        l = Math.hypot(tx - D.x, 34 - D.y) || 1,
        ux = (tx - D.x) / l,
        uz = (34 - D.y) / l,
        q = 0.45 + 2.5 * ss(0.12, 0.8, t),
        go = t < 0.8 ? 3.2 : 0;
      return [D.x - 52.5 - ux * q, D.y - 34 - uz * q, ux * go, uz * go];
    }
    place(t) {
      const m = this.m,
        c = this.dc,
        D = c.D,
        L = [];
      c.on = 1;
      // места на экране: стенка плечом к плечу, на угловом защитник вплотную к своему игроку
      const Q = (c.pos = new Map());
      for (const [a, q] of D.pos) Q.set(a, [q[0] - 52.5, q[1] - 34]);
      const wall = [],
        jos = [];
      if (P3.S.live3 && D.sh) for (const a of D.pos.keys()) a.on && wall.push(this.slot(a.id));
      else if (P3.S.live3 && D.cr) {
        const O = [...D.pos.keys()].filter(a => a.on && a.i !== D.i),
          gx = m.dir[D.i] > 0 ? 52.5 : -52.5;
        for (const a of D.pos.keys()) {
          if (!a.on || a.i !== D.i || !O.length) continue;
          const p = Q.get(a);
          O.sort(
            (x, y) =>
              Math.hypot(Q.get(x)[0] - p[0], Q.get(x)[1] - p[1]) -
              Math.hypot(Q.get(y)[0] - p[0], Q.get(y)[1] - p[1])
          );
          const d = O.shift(),
            l = Math.hypot(gx - p[0], -p[1]) || 1;
          Q.set(d, [
            p[0] + ((gx - p[0]) / l) * 0.62 + 0.1,
            p[1] + (-p[1] / l) * 0.62 + (a.s % 2 ? 0.22 : -0.22),
          ]);
          jos.push([this.slot(a.id), this.slot(d.id)]);
        }
      }
      for (const a of m.ag) {
        if (!a.on) continue;
        const q = a === D.tk ? this.run(D, m.dir[a.i], D.t) : Q.get(a) || null;
        if (q)
          L.push({
            id: this.slot(a.id),
            x: q[0],
            z: q[1],
            yaw: Math.atan2(D.x - 52.5 - q[0], D.y - 34 - q[1]),
          });
      }
      this.ev('place', t, { L, wall, jos, x: D.x - 52.5, z: D.y - 34 });
      if (D.k === 'PK') this.pk = { t, end: t + 9, s: m.dir[D.i] > 0 ? 1 : -1 };
    }
    snap(t) {
      const m = this.m,
        b = m.b,
        N = 40,
        p = new Float32Array(N * 4).fill(-99),
        D = m.dead,
        put = (k, x, z, vx, vz) => {
          p[k * 4] = x;
          p[k * 4 + 1] = z;
          p[k * 4 + 2] = vx;
          p[k * 4 + 3] = vz;
        };
      if (this.dc && this.dc.D !== D) this.dc = null;
      const dc = this.dc && t >= this.dc.t ? this.dc : null;
      if (dc && !dc.on) this.place(t);
      for (const a of m.ag) {
        if (!a.on) continue;
        const k = this.slot(a.id);
        if (k >= N) continue;
        let x = a.x - 52.5,
          z = a.y - 34,
          vx = a.vx,
          vz = a.vy;
        // стандарт: бьющий разбегается, остальные стоят там, куда их послал движок
        if (dc && D.tk === a) [x, z, vx, vz] = this.run(D, m.dir[a.i], D.t);
        else if (dc && D.pos.has(a)) {
          [x, z] = (dc.pos && dc.pos.get(a)) || [D.pos.get(a)[0] - 52.5, D.pos.get(a)[1] - 34];
          vx = vz = 0;
        }
        put(k, x, z, vx, vz);
      }
      for (const q of this.left) {
        const s = q.z > 0 ? 1 : -1,
          d = Math.min(1.7 * Math.max(0, t - q.t - 1), 37 - s * q.z);
        if (t - q.t < 30 && 37 - s * q.z - d > 0.05)
          put(this.ids.indexOf(q.id), q.x, q.z + s * d, 0, t - q.t > 1 ? s * 1.7 : 0);
      }
      let x = b.x - 52.5,
        z = b.y - 34,
        gh = 0;
      // пойманный удар кончается в руках, а не на линии
      if (b.m === 'shot' && b.r === 'save')
        x = lerp(b.x0, b.tx - (b.tx > 52.5 ? 1 : -1), Math.min(1, b.t / b.T)) - 52.5;
      if (b.m === 'own' && b.own && b.own.pos === 'GK') {
        if (this.ex && this.ex.k === 'GK' && this.T - this.ex.t < 0.05) this.foot = b.own;
        gh = this.foot === b.own ? 0 : 1;
      } else this.foot = null;
      this.tape.push({ t, p, b: [x, z, b.z || 0], bm: b.m, bo: b.own ? this.slot(b.own.id) : -1, gh });
    }
  }

  // ---------- вид: заменяет View, интерфейс тот же ----------
  class View3 {
    constructor(cv, m) {
      this.m = m;
      this.flat = cv;
      this.camx = 52.5;
      this.sp = [];
      this.h = C(m.f.h);
      this.a = C(m.f.a);
      this.k = kits(this.h, this.a);
      this.gk = P3.gkc || [];
      this.box = cv.parentNode;
      cv.style.visibility = 'hidden';
      this.box.classList.add('p3-on');
      this.ui = el('<div class="p3-n"></div><div class="p3-w"></div>', 'p3-ui');
      cv.after(this.ui);
      this.lb = this.ui.firstChild;
      this.wp = this.ui.lastChild;
      // SET.sp: что выбрала проверка скорости
      this.q = this.q || P3.q || (SET.sp && SET.sp.q) || 1;
      if (P3.ready) this.attach();
      else {
        this.ld = el(
          `<div class="p3-l">${badge(this.h, 'l')}<span class="p3-b"><i></i></span>${badge(this.a, 'l')}</div><button class="u-bt p3-fl">Играть без 3D</button>`,
          'p3-load'
        );
        this.ui.append(this.ld);
        this.ld.lastChild.onclick = () => !P3.ready && P3.flat();
        P3.step(0);
      }
    }
    attach() {
      const S = P3.S;
      this.cv = S.cv;
      S.cv.className = 'p3-cv';
      this.flat.after(S.cv);
      if (this.ld) {
        const l = this.ld;
        this.ld = null;
        l.classList.add('off');
        setTimeout(() => l.remove(), 500);
      }
      if (!P3.rec || P3.rec.m !== this.m) {
        if (P3.rec) P3.rec.undo();
        P3.rec = new Rec(this.m, P3.ids);
        if (this.m.t === 0 && this.m.half === 1 && P3.rec.show() && !P3.lined) P3.lu = { T: 0 };
        P3.lined = 1;
      }
      // касание поля пропускает сцену, но не кнопки поверх него
      if (!this.tap) {
        this.tap = e => !(e.target.closest && e.target.closest('button,#ov > *,.p3-r')) && P3.tap();
        this.box.addEventListener('pointerdown', this.tap);
      }
      this.size();
      this.dirty = 1;
    }
    size() {
      if (!this.cv) return;
      const r = this.box.getBoundingClientRect(),
        d = Math.min(window.devicePixelRatio || 1, 2);
      this.W = r.width || 800;
      this.H = r.height || 360;
      const k = Math.min(d, 1600 / this.W, 1000 / this.H) * this.q;
      P3.S.size(Math.max(320, Math.round(this.W * k)), Math.max(180, Math.round(this.H * k)));
      this.dirty = 1;
    }
    draw(dt) {
      if (!this.cv) return;
      try {
        this.frame(dt);
      } catch (e) {
        P3.fail(e);
      }
    }
    frame(dt) {
      const S = P3.S,
        R = P3.rec,
        cam = SET.cam === 'top' ? 'top' : 'tv';
      if (P3.pn) return P3.pensGo(dt);
      if (P3.lu) return MV.paused && P3.lu.on === 2 && !P3.lu.end ? void 0 : P3.lineGo(dt);
      if (P3.rp) return P3.replay(dt);
      if (R.pad > 0) R.pad = Math.max(0, R.pad - dt * SET.spd);
      let t = R.T - LAG - (R.pad || 0) + (MV.paused || MV.ov || R.pad ? 0 : Math.min(MV.acc || 0, 0.05)),
        cut = 0;
      if (R.cut || !S.tape || t - S.now > 1.3 || t < S.now - 0.06) {
        R.cut = 0;
        S.seek(R.tape, t);
        cut = 1;
      } else if (t > S.now) S.advance(t - S.now);
      else if (!dt && !this.dirty && this.cm === cam) return;
      const mv = S.now - (this.pt ?? S.now);
      this.pt = S.now;
      if (cut || !(mv >= 0 && mv < 1.3)) this.pt = S.now;
      this.dirty = 0;
      this.cm = cam;
      const g = R.goals[0],
        D = g ? S.now - g.t : -1,
        cs = S.live3 ? S.crew.shot() : null,
        joy = !cs && g && !g.e.joy && !g.seen && D > 0.95 && D < 2.6 && SET.spd < 4 && S.fig(g.id);
      if (g && D >= 0 && !g.shook) {
        g.shook = 1;
        S.sh_ = 1;
      }
      S.buzz = cl((R.m.danger - 0.45) * 0.5, 0, 0.3);
      if (S.cutF) {
        S.cutF = 0;
        this.inJoy = 1;
      }
      const pk = !cs && R.pk && S.now >= R.pk.t && S.now < R.pk.end && !joy ? R.pk : null;
      if (cs) {
        S.shot(cs.key, dt || 0.001, { cut: this.ck !== cs.key || cut, k: 6, kt: 9, ...cs });
        this.ck = cs.key;
        this.inJoy = 3;
      } else if (pk) {
        // пенальти: камера за спиной бьющего
        S.shot('pk', dt, {
          cut: this.inJoy !== 2,
          p: V(pk.s * 34.6, 2.3, 3.1),
          t: V(pk.s * 51, 1.0, 0.2),
          f: 35,
          k: 2,
        });
        this.inJoy = 2;
      } else if (joy) {
        const f = joy;
        this.joy(S, f, dt, this.inJoy !== 1 || !this.jd);
        this.inJoy = 1;
      } else {
        S.shot(cam, Math.max(mv, dt ? 0.001 : 0), { cut: cut || this.inJoy });
        this.inJoy = 0;
        this.ck = null;
        this.jd = null;
      }
      if (S.swU) S.swU.value = cl((R.m.clock ? parseFloat(R.m.clock()) : 0) / 90, 0, 1);
      this.name(S, cs || joy || pk);
      S.render(dt || 0, cs || joy || pk ? 1 : 0);
      this.camx = S.cm.x + 52.5;
    }
    // крупно на автора гола: камера у углового флажка, он бежит на неё
    joy(S, f, dt, cut) {
      if (cut || !this.jd) this.jd = { s: f.x > 0 ? 1 : -1, z: f.z + f.vz > 0 ? 1 : -1 };
      const j = this.jd,
        x = j.s * 51.5,
        z = j.z * 34.5,
        d = Math.hypot(f.x - x, f.z - z);
      S.shot('joy', dt, { cut, p: V(x, 1.7, z), t: V(f.x, 1.15, f.z), f: cl(230 / d, 11, 46), k: 4, kt: 9 });
    }
    name(S, hide) {
      const own = S.ball.own,
        f = own >= 0 && !hide ? S.fig(own) : null,
        l = this.lb;
      if (f && f.on && !S.ball.held && !(f.act && f.act.free)) S.ring(f.x, f.z, this.k[f.team].c, 0.9);
      else S.ring(0, 0, null, 0);
      if (!f || !f.on || !SET.nm) {
        if (this.ln) {
          this.ln = 0;
          l.style.opacity = 0;
        }
        return;
      }
      const q = S.screen(f.x, 2.35 * f.sc, f.z, (this.sq = this.sq || {}));
      if (this.ln !== f) {
        this.ln = f;
        l.textContent = f.nm;
        l.style.setProperty('--c', this.k[f.team].c);
        l.style.opacity = 1;
      }
      l.style.transform = `translate(${(q.x * this.W).toFixed(1)}px,${(q.y * this.H).toFixed(1)}px) translate(-50%,-100%)`;
    }
    off() {
      this.ui.remove();
      this.box.classList.remove('p3-on', 'p3-rep');
      if (this.tap) this.box.removeEventListener('pointerdown', this.tap);
      this.tap = null;
      if (this.cv) this.cv.remove();
      this.flat.style.visibility = '';
    }
  }
  const V = (x, y, z) => P3.S.V(x, y, z);

  // ---------- управление ----------
  const P3 = {
    S: null,
    ready: 0,
    n: 0,
    err: 0,
    ids: [],
    want: () => SET.m3 !== 0 && SET.p3 !== 0 && P3.err < 3 && !P3.slow,
    // готовит сцену. Зовётся с заставки, поэтому к свистку всё загружено
    prep(f) {
      if (this.key === f && (this.S || this.job)) return;
      this.free();
      if (!this.want()) return;
      const n = ++this.n;
      this.key = f;
      this.t0 = this.tp = performance.now();
      this.dn = 0;
      this.job = this.load(f, n).catch(e => {
        if (n === this.n) this.fail(e);
      });
    },
    alive(n) {
      if (n !== this.n) throw new Error('stop');
    },
    // загрузка идёт: полоска на заставке показывает, сколько готово. Всего 30 шагов: сцена, картинки и 22 игрока
    step(k) {
      this.dn = (this.dn || 0) + k;
      this.tp = performance.now();
      const b = MV.v && MV.v.ld && MV.v.ld.querySelector('.p3-b i');
      if (!b || !this.dn) return;
      b.classList.add('go');
      b.style.transform = `scaleX(${Math.min(1, this.dn / 30)})`;
    },
    async load(f, n) {
      const T = [tacOf(f.h), tacOf(f.a)],
        H = C(f.h),
        A = C(f.a),
        K = kits(H, A);
      // одна загрузка на всех: иначе библиотека подключится дважды
      await (window.TRX ||
        (this.lib = this.lib || trxLib().catch(e => ((this.lib = null), Promise.reject(e)))));
      this.alive(n);
      const list = [];
      T.forEach((t, i) =>
        t.xi.forEach((id, s) => id != null && list.push({ id, i, gk: FORM[t.f][s][0] === 'GK' }))
      );
      this.ids = list.map(x => x.id);
      // форма вратарей отличается от обеих команд
      const G2 = fmGks(H, A, K);
      this.gkc = G2;
      this.kit = (i, gk) => (gk ? G2[i] : K[i]);
      const [heads, cr, ads] = await Promise.all([
        headsFor(list.map(x => P(x.id))),
        Promise.all([crImg(H), crImg(A)]),
        this.ads(f, H),
      ]);
      this.alive(n);
      this.step(4);
      this.cr = cr;
      this.hd = heads.slice();
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 36;
      cv.addEventListener(
        'webglcontextlost',
        () => this.S && this.S.cv === cv && this.fail(new Error('lost'))
      );
      const S = (this.S = new TRX.Pole3(cv, 'img/pole3/', 'img/press/m/')),
        w = wxOf(f);
      await S.init({
        wx: w,
        cold: w.c < 6,
        c1: H.c1,
        c2: H.c2,
        a1: A.c1,
        ink: ink(H.c1),
        name: cn(H),
        away: cn(A),
        cap: f.n ? 75500 : H.cap,
        // вид стадиона и его стройка: stadion.js
        std: typeof stMatch === 'function' ? stMatch(f, H) : null,
        ab: H.ab,
        derby: typeof isDrb === 'function' && isDrb(f),
        cup: kName(f.k),
        ads,
        q: this.lite ? 512 : 683,
      });
      this.step(4);
      // сколько подробных голов тянет это устройство
      S.hdN = this.hdN ?? 6;
      if (SET.sp && SET.sp.q < 0.7) S.shN = Math.min(S.shN, 2);
      this.alive(n);
      const q = list.map((x, k) => ({ ...x, k, h: heads[k] })),
        work = async () => {
          while (q.length) {
            const x = q.shift();
            await this.man(S, x.k, P(x.id), x.i, x.gk, x.h);
            this.alive(n);
            this.step(1);
            await wait(0);
          }
        };
      this.team = list;
      await Promise.all([work(), work(), work()]);
      if (S.live3) await this.judges(S, f, H, K).catch(e => this.noLive(e, S));
      this.alive(n);
      S.size(960, 540);
      S.warm();
      this.ready = 1;
      this.ms = Math.round(performance.now() - this.t0);
      const v = MV.v;
      if (v instanceof View3 && MV.f === f) v.attach();
      // скамейки и тренеры садятся, пока команды стоят в ряд
      if (S.live3) this.staff(S, T, n, f).catch(e => this.noLive(e, S));
    },
    // люди у поля не загрузились: матч идёт как раньше, без них
    noLive(e, S) {
      if (S.dead || (e && e.message === 'stop')) return;
      console.info('pole3 live', String((e && e.stack) || e));
      S.live3 = false;
      S.crew.seek(S.now);
      for (const q of S.figs) if (q.k >= 100) q.drv = () => false;
      this.lu = null;
    },
    // человек не из базы: лицо и рост постоянны для этого матча
    nob: (key, ht) => ({ id: -1, n: key, k: key, b: D(1985, 1, 1), ht, pos: ['CM'], c: null, no: 0, gen: 1 }),
    async extra(S, k, p, kit, o = {}) {
      const [h] = await headsFor([p]),
        sheet = await kitSkin(h, kit, {
          no: o.no,
          nm: o.nm,
          cr: o.cr,
          cap: 0,
          ...(p.id < 0 && h.ob
            ? { ge: obGear({ ...h.ob, bt: 2, sx: 1, sl: 1, gk: 0 }, {}) }
            : { cold: S.o.cold }),
        });
      if (o.paint) o.paint(sheet.getContext('2d'));
      return S.player(k, {
        team: 2,
        gk: false,
        nm: '',
        ht: p.ht,
        q: o.q,
        nosh: o.nosh,
        pid: o.pid,
        man: await window.obMan(S, p, { kit, sheet }),
      });
    },
    async judges(S, f, H, K) {
      if (!window.obMan || typeof fmKit !== 'function') throw new Error('нет облика');
      const bad = [K[0].c, K[1].c, ...this.gkc.map(k => k.c)],
        c = ['17181B', 'F4DC2E', '4FC3E8', 'E8542F', 'B9E04A']
          .map((q, i) => [Math.min(90, ...bad.map(b => cdist('#' + q, b))) - i * 2, q])
          .sort((a, b) => b[0] - a[0])[0][1],
        kit = fmKit(`${c} O:r.${c === '17181B' ? 'w' : 'k'} C:${c === '17181B' ? 'w' : 'k'} H:k G:k,w`, H),
        L = [TRX.REF, ...TRX.AR, TRX.FOUR];
      await Promise.all(
        L.map((k, i) =>
          this.extra(
            S,
            k,
            this.nob('судья' + (hash('s' + f.id + '|' + i) % 90), 178 + (hash('h' + f.id + i) % 11)),
            kit
          )
        )
      );
      S.crew.seek(S.now);
    },
    async staff(S, T, n, f) {
      const go = async fn => {
        await wait(60);
        if (S.dead || n !== this.n || !S.live3) throw new Error('stop');
        await fn();
        if (S.dead) throw new Error('stop');
      };
      // тренеры: свой такой, каким выбран в настройках, чужой другой
      const u = f.h === G.u.club ? 0 : 1,
        me = LOOK(),
        O = COACH.filter(
          x => !x.startsWith('Own_') && x !== me && x.includes('Male') && !x.includes('Female')
        ),
        ids = [0, 1].map(i => (i === u ? me : O[hash('co' + fmId(C(i ? f.a : f.h))) % O.length]));
      for (const i of [0, 1])
        await go(async () => {
          const m = await S.add(ids[i]);
          const g = await S.player(TRX.COACHES[i], { team: 2, gk: false, nm: '', ht: 182, man: m });
          S.crew.home(g);
        });
      // запасные в манишках поверх формы
      const bib = [0, 1].map(i => {
        const c = this.kit(i, 0).c;
        return ['#F28A1E', '#C6E53B', '#38B6E8', '#F06BB0']
          .map((q, j) => [Math.min(110, cdist(q, c)) - j * 6 - (i ? 0 : j === 1 ? 20 : 0), q])
          .sort((a, b) => b[0] - a[0])[0][1];
      });
      if (bib[0] === bib[1]) bib[1] = bib[0] === '#C6E53B' ? '#F28A1E' : '#C6E53B';
      for (let j = 0; j < 7; j++)
        for (const i of [0, 1]) {
          const id = T[i].sub[j],
            p = id != null && P(id);
          if (!p) continue;
          await go(async () => {
            const g = await this.extra(S, TRX.SUB + i * 10 + j, p, this.kit(i, p.pos[0] === 'GK'), {
              q: 300,
              nosh: 1,
              pid: id,
              paint: x => {
                x.fillStyle = bib[i];
                x.globalAlpha = 0.93;
                x.fillRect(372, 100, 280, 372);
                x.fillRect(372, 508, 280, 330);
                x.globalAlpha = 1;
              },
            });
            if (MV.m && MV.m.used && MV.m.used.has(id) && !T[i].xi.includes(id)) g.hid = 1;
            S.crew.home(g);
          });
        }
      // врачи в тёмных костюмах
      const mk = fmKit('16324A O:r.w C:w H:16324A G:16324A N:w', C(f.h));
      for (const i of [0, 1])
        await go(async () => {
          const g = await this.extra(S, TRX.MED[i], this.nob('врач' + (hash('v' + f.id + i) % 40), 180), mk, {
            q: 400,
            nosh: 1,
            long: 1,
            paint: x => {
              // длинные рукава и брюки
              x.fillStyle = 'rgba(20,46,68,.95)';
              x.fillRect(0, 205, 256, 112);
              x.fillRect(768, 205, 256, 112);
              x.fillRect(0, 590, 240, 200);
              x.fillRect(784, 590, 240, 200);
              x.fillStyle = '#fff';
              x.fillRect(560, 596, 34, 12);
              x.fillRect(571, 585, 12, 34);
            },
          });
          S.crew.home(g);
        });
      this.lms = Math.round(performance.now() - this.t0);
    },
    // ---------- касание ----------
    tap() {
      const R = this.rec,
        S = this.S;
      if (MV.paused || MV.ov) return;
      if (this.lu) return void (this.lu.T > 0.4 && (this.lu.end = 1));
      if (this.pn) return void (this.pn.T > 0.6 && (this.pn.end = 1));
      if (!R || !S || this.rp || !S.crew.busy() || !(R.pad > 0.3)) return;
      R.pad = 0;
      R.cut = 1;
      const g = R.goals[0];
      if (g && g.rep) this.replayFrom(g);
    },
    replayFrom(g) {
      g.rep = 0;
      g.e.joy = 0;
      this.rec.pad = 0;
      this.replayStart(g);
    },
    // ---------- построение ----------
    lineGo(dt) {
      const S = this.S,
        R = this.rec,
        l = this.lu,
        v = MV.v;
      if (!l.on) {
        l.on = 1;
        S.seek(R.tape, R.T - LAG);
        const ord = i => {
          const L = this.team.map((q, k) => ({ ...q, k })).filter(q => q.i === i),
            c = L.findIndex(q => typeof obCap === 'function' && obCap(P(q.id)));
          const cap = c >= 0 ? L.splice(c, 1) : [],
            g = L.findIndex(q => q.gk);
          return [...cap, ...(g >= 0 ? L.splice(g, 1) : []), ...L].map(q => q.k);
        };
        S.crew.begin(S.crew.lineup(ord(0), ord(1)), S.now);
        const m = this.rec.m;
        l.d = el(
          `<div class="p3-lt">${badge(C(m.f.h), 'm')}<b>${esc(cn(C(m.f.h)))}</b><i></i><b>${esc(cn(C(m.f.a)))}</b>${badge(C(m.f.a), 'm')}</div>`,
          'p3-lu'
        );
        v.ui.append(l.d);
        v.box.classList.add('p3-rep');
      }
      l.T += dt;
      S.advance(Math.max(dt, 0.0005));
      const c = S.crew.shot();
      if (!c || l.end) {
        l.d.remove();
        v.box.classList.remove('p3-rep');
        this.lu = null;
        S.seek(R.tape, R.T - LAG);
        v.inJoy = 1;
        SFX.whistle(1);
        return v.frame(0.001);
      }
      S.shot('line', dt, { cut: l.on === 1, ...c });
      l.on = 2;
      S.ring(0, 0, null, 0);
      S.render(dt, 1);
    },
    async man(S, k, p, i, gk, head) {
      const kit = this.kit(i, gk),
        cold = this.S && this.S.o && this.S.o.cold,
        o = { team: i, gk, nm: sn(p), ht: p.ht, foot: p.ft === 'L' },
        kv = await kitSkin(head, kit, { no: p.no, nm: sn(p), cr: this.cr[i], cold });
      if (window.obMan) {
        try {
          return await S.player(k, { ...o, man: await window.obMan(S, p, { kit, gk, sheet: kv }) });
        } catch (e) {
          if (S.dead) throw e;
        }
      }
      return S.player(k, { ...o, head, kit: kv });
    },
    // вышел на замену
    async late(k, id) {
      const S = this.S,
        n = this.n,
        a = MV.m && MV.m.ag.find(q => q.id === id);
      if (!S || !a) return;
      try {
        const [h] = await headsFor([a.p]);
        await this.man(S, k, a.p, a.i, a.pos === 'GK', h);
        if (n === this.n && MV.v) MV.v.dirty = 1;
      } catch (e) {
        if (n === this.n) this.fail(e);
      }
    },
    async ads(f, H) {
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 1536;
      const x = c.getContext('2d');
      x.fillStyle = '#10151d';
      x.fillRect(0, 0, 2048, 1536);
      const im = await imgOf('img/pole3/ads.webp');
      if (im) x.drawImage(im, 0, 0);
      await spAds(x, H).catch(e => console.warn('pole3 ads', e));
      const t = compTh(f.k) || { a: H.c1, b: '#fff' },
        cell = (n, bg, fg, s) => {
          const X = (n % 2) * 1024,
            Y = (n >> 1) * 256;
          x.fillStyle = bg;
          x.fillRect(X, Y, 1024, 256);
          x.fillStyle = fg;
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          let z = 150;
          x.font = `900 ${z}px "Flex Wide","Roboto Flex",sans-serif`;
          z = Math.min(z, (z * 920) / x.measureText(s).width);
          x.font = `900 ${z}px "Flex Wide","Roboto Flex",sans-serif`;
          x.fillText(s, X + 512, Y + 134);
        };
      cell(10, H.c1, ink(H.c1), cn(H).toUpperCase());
      cell(11, t.a, ink(t.a), kName(f.k).toUpperCase());
      return c;
    },
    due() {
      if (is3() && this.S && !this.rp)
        while (this.wq.length && this.wq[0].t <= this.S.now) this.wq.shift().fn();
    },
    hold() {
      return !this.ready || !!this.rp || !!this.lu || (this.rec && this.rec.pad > 0);
    },
    // ---------- повтор ----------
    replayStart(g) {
      const S = this.S,
        R = this.rec,
        m = R.m,
        fl = Math.min(g.fl, 1),
        tg = g.t,
        a0 = Math.max(R.tape.S[0].t + 0.2, tg - fl - 2.6, R.pk && R.pk.t < tg ? R.pk.t + 0.05 : 0),
        a1 = tg - fl - 0.35,
        sg = [
          { c: 'A', a: a0, b: a1, v: Math.max(1, (a1 - a0) / 2.3) },
          { c: 'A', a: a1, b: tg + 0.5, s: 2.7 },
          { c: 'B', a: tg - fl - 0.4, b: tg + 0.9, s: 3.3 },
        ];
      for (const q of sg) q.v = q.v || (q.b - q.a) / q.s;
      const c = C(m.ci[g.i]),
        d = el(
          `<div class="p3-rt"><i></i><b>Повтор</b></div><div class="p3-pl" style="--c:${c.c1};--t:${ink(c.c1)}">${badge(c, 'm')}<span class="p3-pn"><b>${esc(g.nm)}</b><i>${g.clock}′</i></span><span class="p3-ps">${g.sc[0]}:${g.sc[1]}</span></div><div class="p3-wi go">${badge(c, 'l')}</div>`,
          'p3-r'
        );
      d.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        if (this.rp && this.rp.T > 0.4) this.rp.end = this.rp.end || this.rp.T;
      });
      const bx = $('#mv').parentNode;
      bx.append(d);
      setTimeout(() => this.rp && bx.classList.add('p3-rep'), 250);
      const gl = $('#gl');
      if (gl) gl.innerHTML = '';
      this.rp = { g, sg, d, i: -1, T: 0, w: 0.28 };
    },
    replay(dt) {
      const r = this.rp,
        S = this.S,
        R = this.rec,
        v = MV.v;
      r.T += dt;
      // шторка закрывает смену кадра
      if (r.T < r.w) return;
      if (r.end != null) {
        if (!r.out) {
          r.out = r.T;
          this.wipe();
        }
        if (r.T - r.out > r.w) return this.replayEnd();
      }
      let q = r.sg[r.i];
      if (!q || S.now >= q.b - 0.002) {
        const n = r.sg[r.i + 1];
        if (!n) {
          r.end = r.end ?? r.T;
          if (r.i < 0) return;
        } else {
          const cut = !q || n.c !== q.c;
          r.i++;
          if (cut) {
            S.seek(R.tape, n.a);
            r.cut = 1;
            if (r.i) r.d.classList.add('pl');
          }
          q = n;
        }
      }
      S.advance(Math.max(0.0005, Math.min(dt * q.v, Math.max(0, q.b + 0.3 - S.now))));
      const B = S.ball,
        g = r.g,
        s = g.side,
        c = r.cut;
      r.cut = 0;
      if (q.c === 'A') {
        const z = cl((g.z + B.z) / 2 + 17, 4, 36);
        r.x = c ? B.x : r.x + (B.x - r.x) * (1 - Math.exp(-dt * 4));
        S.shot('A', dt, {
          cut: c,
          p: V(cl(r.x * 0.55 + s * 20, -50, 50), 3.6, z),
          t: V(cl(B.x + s * 1.2, -49, 49), 0.8 + B.y * 0.4, B.z),
          f: 30,
          k: 3,
          kt: 7,
        });
      } else
        S.shot('B', dt, {
          cut: c,
          p: V(s * 56.7, 2.7, cl(g.z * 0.3, -2, 2) + (g.z > 0 ? -1.4 : 1.4)),
          t: V(cl(B.x, -52, 52) * 0.9 + s * 3, 0.5 + B.y * 0.5, B.z * 0.8),
          f: 52,
          k: 2,
          kt: 6,
        });
      S.ring(0, 0, null, 0);
      if (v.ln) {
        v.ln = 0;
        v.lb.style.opacity = 0;
      }
      S.buzz = 0.25;
      S.render(dt, 1);
    },
    // ---------- серия пенальти ----------
    pens(m, done) {
      const S = this.S,
        who = (i, n) => m.team(i).find(a => a.nm === n) || m.team(i).find(a => a.pos !== 'GK'),
        L = m.pks.map(k => {
          const a = who(k.i, k.n),
            g = m.team(1 - k.i).find(q => q.pos === 'GK') || m.team(1 - k.i)[0];
          return { ...k, a, g };
        });
      for (const q of L) ((q.ka = this.rec.slot(q.a.id)), (q.kg = this.rec.slot(q.g.id)));
      const d = el(
        `<div class="p3-ph">Серия пенальти</div>${[0, 1].map(i => `<div class="p3-pr" style="--c:${this.kit(i, 0).c}"><b>${esc(C(m.ci[i]).ab)}</b><span></span><em>0</em></div>`).join('')}`,
        'p3-pk'
      );
      MV.v.ui.append(d);
      MV.v.box.classList.add('p3-rep');
      this.pn = { m, L, i: -1, T: 0, u: 0, d, done, s: [0, 0] };
      S.crew.seek(S.now);
      this.pensNext();
    },
    pensNext() {
      const p = this.pn,
        S = this.S,
        q = p.L[++p.i];
      if (!q) return 0;
      const m = p.m,
        T0 = 100 + p.i * 20,
        K = 1.5,
        te = T0 + K,
        r = Math.random,
        sd = r() < 0.5 ? 1 : -1,
        last = p.i === p.L.length - 1,
        z = sd * (q.ok ? 1.1 + r() * 2.2 : 0),
        y = q.ok ? 0.2 + r() * 1.5 : 0,
        // мимо: вратарь отбил или мяч прошёл рядом со штангой
        sv = !q.ok && r() < 0.65,
        E = q.ok
          ? [z, y]
          : sv
            ? [sd * (1.3 + r() * 1.4), 0.3 + r() * 0.9]
            : r() < 0.5
              ? [sd * (4.1 + r() * 0.8), 0.4 + r()]
              : [sd * r() * 2.6, 3 + r() * 0.8],
        fl = 0.46,
        ex = sv ? 51.7 : 52.5,
        win = m.p[0] > m.p[1] ? 0 : 1,
        tp = new TRX.Tape(40, 30),
        row = [0, 1].map(i =>
          m
            .team(i)
            .filter(a => a !== q.a && a !== q.g && a.pos !== 'GK')
            .map(a => this.rec.slot(a.id))
        );
      for (let n = 0; n <= 130; n++) {
        const u = n * 0.05,
          t = T0 + u,
          a = new Float32Array(160).fill(-99),
          put = (k, X, Z, vx = 0, vz = 0) => a.set([X, Z, vx, vz], k * 4),
          w = 0.45 + 2.7 * (1 - ss(K - 1.05, K, u)) + (u > K ? 0 : 0);
        put(q.ka, 41.5 - w * 0.95, w * 0.32, u > K - 1.05 && u < K ? 3 : 0, u > K - 1.05 && u < K ? -1 : 0);
        put(q.kg, 52.15, u < K - 0.4 ? Math.sin(u * 5) * 0.35 : 0);
        row.forEach((l, i) =>
          l.forEach((k, j) => {
            // после решающего удара победители срываются с места
            const w = last && i === win ? Math.max(0, u - K - fl - 1.9 - ((j * 7) % 5) * 0.09) : 0,
              v = 4.4 + ((j * 3) % 4) * 0.35,
              go = Math.min(1, w / 0.5);
            put(k, -0.4 + v * (w - Math.min(w, 0.5) * 0.5), (i ? 1 : -1) * (2.2 + j * 0.72), v * go, 0);
          })
        );
        const f = (u - K) / fl;
        tp.push({
          t,
          p: a,
          b:
            f < 0
              ? [41.5, 0, 0]
              : [
                  lerp(41.5, ex, Math.min(1, f)),
                  E[0] * Math.min(1, f),
                  Math.max(0, E[1] - 0.11) * Math.min(1, f) + 0.25 * Math.sin(Math.min(1, f) * 3.14),
                ],
          bm: f < 0 ? 'dead' : f < 1 ? 'shot' : 'end',
          bo: -1,
          gh: 0,
        });
      }
      tp.ev({
        k: 'act',
        te,
        id: q.ka,
        c: 'shot' + (q.a.p.ft === 'L' ? 'L' : ''),
        yaw: Math.atan2(11, E[0]),
        yt: 0.3,
        kick: 1,
        slow: 0.4,
      });
      const go = { yaw: -Math.PI / 2, yt: 0.4 },
        tg = te + fl;
      if (sv) {
        tp.ev({ k: 'act', te: tg, id: q.kg, c: 'diveLo', ...go, dive: { x: 0, z: E[0], y: E[1] } });
        tp.ev({
          k: 'fly',
          te: tg,
          x: ex,
          y: E[1],
          z: E[0],
          vx: -5 - r() * 3,
          vz: sd * (3 + r() * 5),
          vy: 1.6,
          d: 9,
        });
      } else {
        const same = r() < 0.4 ? 1 : -1;
        tp.ev({
          k: 'act',
          te: tg + 0.06,
          id: q.kg,
          c: 'diveLo',
          ...go,
          dive: { x: 0, z: sd * same * (1.9 + r()), y: 0.4 + r() * 0.8, miss: 1 },
        });
        if (q.ok)
          tp.ev({
            k: 'goal',
            te: tg,
            side: 1,
            x: 52.5,
            y: E[1],
            z: E[0],
            v: 23,
            vz: E[0] / fl,
            d: 60,
            home: q.i === 0,
            id: q.ka,
          });
        else tp.ev({ k: 'fly', te: tg, x: ex, y: E[1], z: E[0], vx: 21, vz: E[0] / fl, vy: 0, d: 9 });
      }
      tp.ev({ k: 'up', te: tg + 0.5, id: q.ka, c2: q.ok ? 'arms' : 'sad' });
      // последний удар решил всё: победители бегут, проигравшие опускают руки
      if (last)
        for (const i of [0, 1])
          for (const k of row[i].concat(i === q.i ? q.ka : q.kg))
            tp.ev({
              k: 'up',
              te: tg + 0.55 + r() * 0.3,
              id: k,
              c2: i === win ? (r() < 0.5 ? 'up' : 'arms') : 'sad',
            });
      Object.assign(p, { q, T0, u: 0, te, tg, last, win, sh: 0, end1: last ? 6.2 : 4.3 });
      S.seek(tp, T0);
      const f = S.crew.f(TRX.REF);
      if (f) S.crew.put(f, 44, 9, Math.PI / 2 + 0.6);
      S.crew.hush = 1;
      SFX.whistle(1);
      return 1;
    },
    pensGo(dt) {
      const p = this.pn,
        S = this.S,
        d = Math.min(0.05, dt) * (SET.spd > 2 ? 2 : 1);
      p.T += dt;
      p.u += d;
      const fin = () => {
        S.crew.hush = 0;
        p.d.remove();
        MV.v && MV.v.box.classList.remove('p3-rep');
        this.pn = null;
        cancelAnimationFrame(MV.raf);
        p.done();
      };
      if (p.end) return fin();
      if (p.u >= p.end1 && !this.pensNext()) return fin();
      S.advance(Math.max(0.0005, d));
      const q = p.q;
      if (S.now > p.tg + 0.12 && !q.done) {
        q.done = 1;
        p.s[q.i] += q.ok ? 1 : 0;
        const r = p.d.querySelectorAll('.p3-pr')[q.i];
        r.querySelector('span').insertAdjacentHTML('beforeend', `<i class="${q.ok ? 'ok' : 'no'}"></i>`);
        r.querySelector('em').textContent = p.s[q.i];
        if (q.ok && q.i === p.m.usr) SFX.goal();
        else SFX.say(q.i === p.m.usr ? 'oh' : q.ok ? 'oh' : 'krik', 0.5, 4);
      }
      if (Math.abs(S.now - p.te) < 0.06 && !q.kk) ((q.kk = 1), SFX.kick());
      const w = S.now - p.tg,
        a = S.fig(q.ka);
      let c, key;
      if (w < 1.1 || !a) {
        key = 'pka' + p.i;
        c = { p: V(35.2, 2.1, 2.6), t: V(51, 1.0, 0.1), f: 33 };
      } else if (p.last && w > 2.4) {
        key = 'pkw';
        const z = (p.win ? 1 : -1) * 5;
        c = { p: V(11 + (w - 2.4) * 1.7, 1.6, z + 1.5), t: V((w - 2.4) * 3.4, 1.3, z), f: 42 };
      } else {
        key = 'pkb' + p.i;
        c = { p: V(a.x + 4.6, 1.5, a.z + 1.2), t: V(a.x, 1.45, a.z), f: 26 };
        a.eye = { x: a.x + 5, z: a.z + 1 };
      }
      S.shot(key, dt || 0.001, { cut: p.ck !== key, k: 4, kt: 6, ...c });
      p.ck = key;
      S.ring(0, 0, null, 0);
      MV.v.name(S, 1);
      S.render(dt || 0, 1);
    },
    wipe() {
      const w = this.rp.d.querySelector('.p3-wi');
      w.classList.remove('go');
      void w.offsetWidth;
      w.classList.add('go');
    },
    replayEnd() {
      const r = this.rp,
        R = this.rec;
      this.rp = null;
      r.d.parentNode && r.d.parentNode.classList.remove('p3-rep');
      r.d.classList.add('off');
      setTimeout(() => r.d.remove(), 420);
      R.ev('noup', R.T - LAG + 0.01);
      if (MV.v) MV.v.inJoy = 1;
      this.S.seek(R.tape, R.T - LAG);
      this.S.cheer[0] = this.S.cheer[1] = 0.3;
      MV.last = performance.now();
      MV.acc = 0;
    },
    // ---------- скорость ----------
    perf(t) {
      const d = t - (this.pl || t);
      this.pl = t;
      if (!this.ready || MV.paused || d <= 0 || d > 1000 || document.hidden) return;
      this.fa = this.fa ? this.fa * 0.94 + d * 0.06 : d;
      this.fc = (this.fc || 0) + 1;
      const v = MV.v,
        soft = this.soft ?? (this.soft = this.isSoft());
      // пять секунд подряд меньше 20 кадров: картинка упрощается, в конце плоский вид
      if (d > 50) this.sl = (this.sl || 0) + d;
      else this.sl = Math.max(0, (this.sl || 0) - d * 3);
      if (soft) return;
      // сначала уходят подробные головы, 3D остаётся
      if (this.sl > 2500 && this.S.hdN > 2) this.S.hdN = 2;
      if (this.sl > 5000 && v.q <= 0.62) {
        if (this.S.hdN) {
          this.S.hdN = this.hdN = 0;
          this.sl = 3000;
          return;
        }
        this.slow = 1;
        return this.flat();
      }
      if (this.fc < 45 || this.lock) return;
      // уменьшение ничего не дало: дело не в размере (экран на 30 Гц, экономия заряда), возвращаем чёткую картинку
      if (this.qw && this.fa < 40 && this.fa > this.qw.fa * 0.93) {
        v.q = this.qw.q;
        this.lock = 1;
        this.fc = this.fa = 0;
        this.q = v.q;
        return v.size();
      }
      const q0 = v.q;
      if (this.fa > 27 && v.q > 0.56) v.q = Math.max(0.55, v.q * (this.fa > 40 ? 0.75 : 0.87));
      else if (this.fa < 17.6 && v.q < 1 && !this.up) {
        v.q = Math.min(1, v.q * 1.1);
        this.up = 1;
      } else return;
      this.qw = v.q < q0 ? { q: q0, fa: this.fa } : null;
      this.fc = this.fa = 0;
      this.q = v.q;
      v.size();
    },
    // видеокарты нет совсем (съёмка кадров и проверки на сервере): там 20 кадров не бывает и вид не переключается
    isSoft() {
      try {
        const g = this.S.r.getContext(),
          x = g.getExtension('WEBGL_debug_renderer_info');
        return /swiftshader|llvmpipe|software/i.test(
          g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)
        );
      } catch (e) {
        return false;
      }
    },
    // показ для проверки скорости: своя сцена и свой ненастоящий матч, MV не участвует
    async probe(f) {
      this.free();
      const n = ++this.n;
      this.key = f;
      this.t0 = performance.now();
      const own = SET.sp;
      try {
        // меряем с полного качества, прежний выбор не мешает
        SET.sp = null;
        await this.load(f, n);
      } finally {
        SET.sp = own;
      }
      const S = this.S,
        m = new Match(
          f,
          [tacOf(f.h), tacOf(f.a)].map(t => JSON.parse(JSON.stringify(t))),
          { user: -1 }
        ),
        R = (this.rec = new Rec(m, this.ids)),
        soft = this.isSoft();
      let acc = 0;
      return {
        S,
        ms: this.ms,
        soft,
        step: (dt, s) => {
          acc += dt;
          while (acc >= 1 / 40) {
            if (!m.brk && !m.over) m.step(1 / 40);
            acc -= 1 / 40;
          }
          const t = R.T - LAG + acc;
          if (!S.tape || t - S.now > 1.3 || t < S.now - 0.06) S.seek(R.tape, t);
          else if (t > S.now) S.advance(t - S.now);
          const c = S.crew.shot(),
            B = S.ball;
          if (c) S.shot(c.key, dt || 0.001, { cut: this.ck !== c.key, k: 6, kt: 9, ...c });
          else if (s % 9 > 6)
            S.shot('A', dt, {
              cut: this.ck !== 'A',
              p: V(cl(B.x * 0.7, -44, 44), 2.4, cl(B.z + 13, -20, 37)),
              t: V(B.x, 1.1, B.z),
              f: 34,
              k: 2.5,
              kt: 5,
            });
          else S.shot('tv', dt, { cut: this.ck !== 'tv' });
          this.ck = c ? c.key : s % 9 > 6 ? 'A' : 'tv';
          S.render(dt, this.ck !== 'tv');
        },
        free: () => {
          this.free();
          this.key = null;
        },
      };
    },
    // ---------- запасной вид ----------
    fail(e) {
      if (e && e.message === 'stop') return;
      this.err++;
      this.why = String((e && e.stack) || e);
      console.info('pole3', this.why);
      this.flat();
    },
    flat() {
      const v = MV.v,
        m = MV.m;
      if (this.rp) this.rp.d.remove();
      this.rp = null;
      const pe = this.pn;
      this.free();
      // серия пенальти сломалась: сразу её итог
      if (pe) setTimeout(() => MV.m && old.end.call(MV), 0);
      this.key = m && m.f;
      if (v instanceof View3) {
        MV.v = null;
        try {
          v.off();
        } catch (e) {}
        if (m && $('#mv')) {
          MV.v = new Flat($('#mv'), m);
          MV.v.draw(0);
          for (const g of (this.wq || []).splice(0)) g.fn();
          MV.last = performance.now();
        }
      }
    },
    free() {
      this.n++;
      if (this.rec) this.rec.undo();
      if (this.rp) this.rp.d.remove();
      const S = this.S;
      this.S = this.rec = this.rp = this.job = this.key = this.lu = this.pn = this.lined = null;
      this.ready = 0;
      this.ids = [];
      this.hq = null;
      this.wq = [];
      this.fa = this.fc = this.sl = this.lock = 0;
      this.qw = null;
      if (S) {
        try {
          S.free();
        } catch (e) {}
        S.cv.remove();
        S.cv.width = S.cv.height = 1;
      }
    },
  };
  window.POLE3 = P3;

  // ---------- подключение к матчу ----------
  const old = {};
  for (const k of ['start', 'mount', 'loop', 'hud', 'goal', 'freeV', 'skip', 'end']) old[k] = MV[k];
  const is3 = (P3.is3 = () => MV.v instanceof View3);
  if (typeof INT !== 'undefined') {
    const go = INT.go;
    INT.go = function (f) {
      const r = go.apply(this, arguments);
      // даём заставке показаться. Если впереди выход из тоннеля, ждём его конца: две 3D-сцены разом держать нельзя
      if (!(typeof tnOn === 'function' && tnOn(f))) setTimeout(() => P3.prep(f), 350);
      return r;
    };
    const nx = INT.next;
    INT.next = function () {
      const r = nx.apply(this, arguments),
        c = cur();
      if (c.s === 'intro' && c.a.i !== 't' && c.a.i > 0 && !(typeof TUN !== 'undefined' && TUN.S)) {
        const f = G.fx[c.a.f];
        setTimeout(() => cur().s === 'intro' && !(typeof TUN !== 'undefined' && TUN.S) && P3.prep(f), 350);
      }
      return r;
    };
  }
  MV.start = function (f) {
    P3.prep(f);
    return old.start.apply(this, arguments);
  };
  MV.mount = function () {
    // вернулись к недоигранному матчу: сцену убрали при выходе, собираем снова
    if (P3.want() && !P3.S && !P3.job) P3.prep(this.f);
    if (!P3.want() || (!P3.S && !P3.job)) return old.mount.apply(this, arguments);
    if (this.v instanceof View3) this.v.off();
    View = View3;
    // свисток прозвучит после построения
    P3.quiet = this.m.t === 0 && this.m.half === 1 && SET.spd <= 2;
    // новый экран: последняя строка ленты рисуется заново, а не пустой плашкой
    this.ll = null;
    try {
      return old.mount.apply(this, arguments);
    } finally {
      View = Flat;
      P3.quiet = 0;
    }
  };
  MV.loop = function (t) {
    if (is3() && cur().s !== 'match') {
      // ушли с экрана матча: память и видеокарту отдаём сразу
      this.v.off();
      P3.free();
    }
    if (!is3() || cur().s !== 'match') return old.loop.apply(this, arguments);
    P3.perf(t);
    if (!is3()) return old.loop.apply(this, arguments);
    const S = P3.S,
      R = P3.rec;
    // пока 3D грузится, на экране заставка с полоской. Плоский вид только если загрузка встала или идёт больше двух минут
    if (
      !P3.ready &&
      (performance.now() - P3.tp > 30000 || performance.now() - P3.t0 > 120000) &&
      !(P3.soft = P3.soft ?? /Headless/.test(navigator.userAgent))
    ) {
      P3.flat();
      return old.loop.apply(this, arguments);
    }
    if (P3.ready && !P3.rp && R) {
      const g = R.goals[0];
      if (g && g.rep && !this.paused && P3.S.now >= g.rep) P3.replayFrom(g);
      if (g && !g.seen && !this.paused && R.T - g.t > 2.72 && R.T - g.t < 3.4) {
        g.seen = 1;
        if (g.e.joy && R.show()) {
          // сначала радость, потом повтор
          R.wait(JOY + LAG - (R.T - g.t), 1);
          g.rep = g.t + JOY - 0.1;
        } else if (SET.spd < 4)
          try {
            P3.replayStart(g);
          } catch (e) {
            P3.rp = null;
            P3.fail(e);
            return old.loop.apply(this, arguments);
          }
      }
    }
    if (P3.pn) {
      this.raf = requestAnimationFrame(q => this.loop(q));
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      return this.v.draw(dt);
    }
    if (P3.ready && R && !this.paused && !P3.lu && !P3.rp) R.outside();
    if (P3.hold()) {
      this.raf = requestAnimationFrame(q => this.loop(q));
      const dt = this.paused ? 0 : Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      if (!R || !R.pad) SFX.lvl(P3.rp ? 0.2 : 0.05);
      this.v.draw(dt);
      if (is3()) this.hud();
      P3.due();
      return;
    }
    P3.in = 1;
    try {
      return old.loop.apply(this, arguments);
    } finally {
      P3.in = 0;
      // то, что должно совпасть с картинкой
      P3.due();
    }
  };
  // счёт, время и лента событий идут вместе с картинкой
  MV.hud = function (f) {
    const m = this.m,
      R = P3.rec;
    if (!is3() || !R || R.m !== m || m.over || this.ov) return old.hud.apply(this, arguments);
    const Q = (P3.hq = P3.hq || []),
      c = m.clock(),
      z = Q[Q.length - 1];
    if (!z || z.c !== c || z.l !== m.log[0] || z.s[0] !== m.s[0] || z.s[1] !== m.s[1])
      Q.push({ t: R.T, c, l: m.log[0], s: m.s.slice() });
    const D = P3.rp ? R.T - LAG - (R.pad || 0) : P3.S.now;
    while (Q.length > 1 && Q[1].t <= D) Q.shift();
    const q = Q[0];
    this.m = { clock: () => q.c, s: q.s, log: [q.l] };
    try {
      return old.hud.call(this, f);
    } finally {
      this.m = m;
    }
  };
  MV.goal = function (i, a) {
    const R = P3.rec,
      m = this.m;
    if (!is3() || !R || R.m !== m || !P3.in) return old.goal.apply(this, arguments);
    const c = m.clock();
    P3.wq.push({
      t: R.T,
      fn: () => {
        if (this.m !== m || !this.v) return;
        this.m = { clock: () => c };
        try {
          old.goal.call(this, i, a);
        } finally {
          this.m = m;
        }
      },
    });
  };
  for (const k of ['kick', 'whistle']) {
    const f = SFX[k];
    SFX[k] = function (n) {
      if (P3.quiet && k === 'whistle') return;
      if (P3.in && is3() && !(k === 'whistle' && n > 1))
        setTimeout(() => f.call(SFX, n), (LAG * 1000) / (SET.spd || 1));
      else f.apply(SFX, arguments);
    };
  }
  // серия пенальти: итог уже посчитан движком, на поле показываем удары по порядку
  MV.end = function () {
    const m = this.m,
      go = () => old.end.apply(this, arguments);
    if (!is3() || !P3.ready || !m || !m.pks || !m.pks.length || m.autoU || !P3.S.live3) return go();
    try {
      P3.pens(m, go);
    } catch (e) {
      P3.pn = null;
      console.info('pole3 pens', e);
      return go();
    }
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(t => this.loop(t));
  };
  MV.skip = function () {
    if (P3.rp) {
      P3.rp.d.remove();
      P3.rp = null;
    }
    return old.skip.apply(this, arguments);
  };
  MV.freeV = function () {
    const v = this.v;
    if (v instanceof View3) v.off();
    P3.free();
    return old.freeV.apply(this, arguments);
  };
  if (typeof uSt !== 'undefined') {
    const m = uSt.m;
    uSt.m = () => {
      const L = m();
      L.splice(1, 0, uTg('stS:m3', 'Матч в 3D', SET.m3 !== 0, 'Выключите, если игра тормозит'));
      return L;
    };
  }
  const sS = ACT.stS;
  ACT.stS = (k, v) => {
    if (k === 'm3' && +v) {
      P3.err = 0;
      P3.slow = 0;
      P3.q = 0;
      P3.hdN = null;
    }
    return sS(k, v);
  };
})();
