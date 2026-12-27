'use strict';
// ---------- «Только моменты»: the match shows goals, chances, penalties and dismissals, the rest runs by under a curtain.
// A shadow of the match runs ahead with the same dice (RS), so the moment is known before it comes and is shown from the start of the attack.
// The result is the same as in a full match. Any change by the coach throws the shadow away, a new one starts from the present ----------
const MO = {
  m: null, // the match that is played
  sh: null, // its shadow
  rs: 0, // dice of the match, apart from the dice of the world
  n: 0, // steps of the match
  sn: 0, // steps of the shadow
  q: [], // what is ahead: { n, k, i }
  LEAD: 7.5 * 40,
  TAIL: { goal: 3.4 * 40, red: 2.5 * 40, x: 2.4 * 40 },
  on: () => SET.mo === 1,
  // a copy of everything the engine changes. Players, clubs and the fixture stay the same objects
  copy(m) {
    const S = new Map(),
      keep = o => o === m.f || (o.id != null && G.pl[o.id] === o) || (o.i != null && G.clubs[o.i] === o),
      cl = o => {
        if (o === null || typeof o !== 'object') return typeof o === 'function' ? null : o;
        if (S.has(o)) return S.get(o);
        if (o !== m && keep(o)) return o;
        let r;
        if (o instanceof Set) {
          S.set(o, (r = new Set()));
          for (const x of o) r.add(cl(x));
          return r;
        }
        if (o instanceof Map) {
          S.set(o, (r = new Map()));
          for (const [k, x] of o) r.set(k, cl(x));
          return r;
        }
        r = Array.isArray(o) ? new Array(o.length) : Object.create(Object.getPrototypeOf(o));
        S.set(o, r);
        for (const k of Object.keys(o)) if (typeof o[k] !== 'function') r[k] = cl(o[k]);
        return r;
      },
      c = cl(m);
    c.onGoal = () => {};
    return c;
  },
  // forget what was seen ahead: the coach has changed something
  drop() {
    this.sh = null;
    this.q = [];
    this.sn = this.n;
  },
  take(m) {
    if (this.m === m) return;
    this.m = m;
    this.rs = (RS ^ 0x51ed27) >>> 0;
    this.n = 0;
    this.k = 0;
    this.gap = 0;
    this.drop();
  },
  // the shadow goes on for a few milliseconds. Returns true while it knows enough for the next second
  look(ms) {
    const o = RS;
    if (!this.sh) {
      this.sh = this.copy(this.m);
      this.srs = this.rs;
      this.sn = this.n;
    }
    const c = this.sh,
      t0 = performance.now(),
      st = Match.prototype.step;
    RS = this.srs;
    let k = 0;
    while (!c.over && !c.brk && !c.need && this.sn - this.n < 40 * 45) {
      if (!(++k % 24) && performance.now() - t0 > ms) break;
      const s = c.st.sh[0] + c.st.sh[1],
        e = c.ev.length,
        d = c.dead;
      st.call(c, 1 / 40);
      this.sn++;
      if (c.st.sh[0] + c.st.sh[1] !== s) {
        const b = c.b,
          pk = b.o && b.o.pk,
          r = b.r;
        if (
          r === 'goal' ||
          r === 'post' ||
          pk ||
          (r === 'save' && b.xg > 0.09) ||
          (r === 'wide' && b.xg > 0.2)
        )
          this.q.push({ n: this.sn, k: r === 'goal' ? 'goal' : 'x', i: b.by.i });
      }
      if (c.dead && c.dead !== d && c.dead.k === 'PK') this.q.push({ n: this.sn, k: 'x', i: 0 });
      for (let i = e; i < c.ev.length; i++)
        if (c.ev[i].t === 'r') this.q.push({ n: this.sn, k: 'red', i: c.ev[i].i });
    }
    this.srs = RS;
    RS = o;
  },
  // what to do now: 0 play as usual, n: run n steps under the curtain
  plan() {
    const m = this.m;
    if (m.cel > 0) return 0;
    while (this.q.length && this.n > this.q[0].n + (this.TAIL[this.q[0].k] || this.TAIL.x)) this.q.shift();
    const e = this.q[0];
    if (e && this.n >= e.n - this.LEAD) return 0;
    // nothing known closer than the shadow has seen; before a pause the last seconds are run up to it
    const c = this.sh,
      stop = c && (c.over || c.brk || c.need);
    return Math.max(0, Math.min(e ? e.n - this.LEAD : 1e9, stop ? this.sn : this.sn - this.LEAD) - this.n);
  },
  // the curtain
  show(v) {
    const e = $('#mv');
    let b = $('#moc');
    if (!v) {
      if (b && !b.classList.contains('off')) {
        b.classList.add('off');
        setTimeout(() => b.remove(), 260);
      }
      return;
    }
    if (!e) return;
    if (!b || b.classList.contains('off')) {
      b && b.remove();
      b = document.createElement('div');
      b.id = 'moc';
      const f = MV.f;
      b.innerHTML = `<div class="mo-t">${badge(C(f.h))}<b class="wd" id="moS"></b>${badge(C(f.a))}</div><b class="wd mo-c" id="moC"></b><div class="mo-b" id="moB"></div><p id="moL"></p>`;
      $('#ov').insertAdjacentElement('beforebegin', b);
      this.bt = 0;
    }
    const m = this.m,
      t = performance.now();
    $('#moC').textContent = m.clock() + '′';
    if (t - this.bt < 160) return;
    this.bt = t;
    const s = m.st,
      po = Math.round((s.pos[0] / (s.pos[0] + s.pos[1])) * 100),
      l = m.log[0];
    $('#moS').textContent = `${m.s[0]} : ${m.s[1]}`;
    $('#moB').innerHTML = [
      ['Владение, %', po, 100 - po],
      ['Удары', s.sh[0], s.sh[1]],
      ['Угловые', s.co[0], s.co[1]],
    ]
      .map(
        ([n, a, z]) =>
          `<div><b>${a}</b><span>${n}<i><i style="width:${a + z ? (a / (a + z)) * 100 : 50}%"></i></i></span><b>${z}</b></div>`
      )
      .join('');
    if (l) $('#moL').textContent = `${l.m}′ ${l.t}`;
  },
};
{
  // the match throws its own dice while the mode is on, a pause for the hand keeps them too
  const st = Match.prototype.step;
  Match.prototype.step = function (dt) {
    if (MO.m !== this) return st.call(this, dt);
    const o = RS;
    RS = MO.rs;
    try {
      return st.call(this, dt);
    } finally {
      MO.rs = RS;
      RS = o;
      MO.n++;
    }
  };
  const loop = MV.loop;
  MV.loop = function (t) {
    const m = this.m;
    if (cur().s !== 'match' || !m || !MO.on() || m.over || m.autoU) {
      if (MO.m) {
        MO.show(0);
        MO.m = null;
        MO.sh = null;
      }
      return loop.call(this, t);
    }
    MO.take(m);
    if (this.paused || m.brk || this.ov) {
      MO.show(0);
      return loop.call(this, t);
    }
    // the 3D match loads, shows the line-ups, a replay or a shoot-out: do not touch the time
    const p3 = window.POLE3,
      ready = !p3 || !p3.is3() || !(p3.hold() || p3.pn);
    MO.look(m.cel > 0 ? 3 : 7);
    const k = ready ? MO.plan() : 0;
    // short gaps are simply played
    if (k < 1 || (!MO.gap && k < 100)) {
      // the shadow has not seen enough yet and there is nothing to show: wait a moment under the curtain
      if (MO.gap && !MO.q.length && MO.sh && !MO.sh.over && !MO.sh.brk && !MO.sh.need) {
        this.raf = requestAnimationFrame(q => this.loop(q));
        this.last = t;
        return;
      }
      if (MO.gap) {
        MO.gap = 0;
        this.acc = 0;
        MO.show(0);
      }
      const v = SET.spd;
      if (v > 2) SET.spd = 1;
      try {
        return loop.call(this, t);
      } finally {
        if (v > 2) SET.spd = v;
      }
    }
    MO.gap = 1;
    this.raf = requestAnimationFrame(q => this.loop(q));
    this.last = t;
    const v = SET.spd,
      t0 = performance.now(),
      N = clamp(Math.ceil(k / 45), 10, 34);
    // the record of the 3D match goes on, but shows no scenes: as in the fast run
    SET.spd = 8;
    try {
      for (let i = 0; i < Math.min(k, N) && performance.now() - t0 < 14; i++) {
        m.step(1 / 40);
        if (m.brk || m.over || m.need) break;
      }
    } finally {
      SET.spd = v;
    }
    SFX.lvl(0.09);
    MO.show(1);
    if (m.need || m.brk || m.over) {
      MO.gap = 0;
      this.acc = 0;
      MO.show(0);
    }
  };
  for (const k of ['resume', 'panel', 'brk', 'start']) {
    const f = MV[k];
    MV[k] = function () {
      MO.show(0);
      MO.drop();
      MO.gap = 0;
      return f.apply(this, arguments);
    };
  }
  const nx = ACT.mvN;
  ACT.mvN = (...a) => {
    MO.drop();
    return nx(...a);
  };
  // the switch in the match itself
  const sc = SCR.match,
    af = SCR.match.after;
  SCR.match = () =>
    sc().replace(
      '<div class="mc">',
      `<div class="mc"><button data-a="mvH" id="moH" class="mo-h ${MO.on() ? 'on' : ''}">Моменты</button>`
    );
  SCR.match.after = af;
}
ACT.mvH = () => {
  SET.mo = MO.on() ? 0 : 1;
  saveSet();
  MO.drop();
  $('#moH')?.classList.toggle('on', MO.on());
};
{
  // before the match there are two buttons: the whole of it and only the moments
  const p = ACT.play;
  ACT.play = (...a) => {
    if (cur().s === 'pre' && MO.on()) {
      SET.mo = 0;
      saveSet();
    }
    return p(...a);
  };
  ACT.moP = () => {
    SET.mo = 1;
    saveSet();
    return p();
  };
}
