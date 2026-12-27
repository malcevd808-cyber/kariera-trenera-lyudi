'use strict';
// ---------- the hall: camera, people, questions on screen ----------
const LOOK = () => (SET.look && COACH.includes(SET.look) ? SET.look : COACH[0]);
const EXB = [
    'Male_Adult_08',
    'Female_Adult_05',
    'Male_Adult_14',
    'Business_Male_07',
    'Female_Adult_07',
    'Male_Adult_04',
    'Business_Female_03',
  ],
  EXS = [
    'Male_Adult_16',
    'Female_Adult_11',
    'Male_Adult_20',
    'Male_Adult_06',
    'Female_Adult_15',
    'Business_Female_02',
    'Female_Adult_02',
  ];
SFX.shut = function (v = 0.12) {
  if (!this.x || !SET.snd) return;
  const x = this.x,
    t = x.currentTime,
    n = x.createBuffer(1, (x.sampleRate * 0.07) | 0, x.sampleRate),
    d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const u = i / d.length;
    d[i] = (Math.random() * 2 - 1) * (u < 0.18 ? 1 - u * 5 : u > 0.5 && u < 0.66 ? 0.8 - (u - 0.5) * 4.5 : 0);
  }
  const s = x.createBufferSource(),
    g = x.createGain(),
    f = x.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 3300;
  f.Q.value = 0.7;
  g.gain.value = v;
  s.buffer = n;
  s.connect(f);
  f.connect(g);
  g.connect(x.destination);
  s.start(t);
};
const crImg = c =>
  new Promise(r => {
    let h = badge(c, '');
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    if (h.startsWith('<img')) i.src = CR[crKey(c)];
    else
      i.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(
          h.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" ')
        );
  });
// the wall behind the table: crest and name of the club
async function prWall(c, sub) {
  const k = document.createElement('canvas');
  k.width = 2048;
  k.height = 1288;
  const x = k.getContext('2d'),
    i = await crImg(c),
    W = wallCol(c),
    ik = lum(W) > 0.42 ? '#10151D' : '#FFFFFF',
    so = spOf(c);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const n = cn(c).toUpperCase(),
    dx = 341,
    dy = 184;
  for (let r = 0; r < 7; r++)
    for (let q = -1; q < 7; q++) {
      const X = q * dx + (r % 2 ? dx / 2 : 0) + dx / 2,
        Y = r * dy + 92,
        t = (q + r * 2 + 7) % 3,
        sp = [so.ch, so.st, so.sl][(r + q + 1) % 3];
      if (t === 0 && i) {
        const s = 118;
        x.globalAlpha = 0.96;
        x.drawImage(i, X - s / 2, Y - s / 2, s, s);
      } else if (t === 2 && sp != null) {
        x.globalAlpha = 0.92;
        spLogo(x, sp + 1, X, Y, 262, 104, ik);
      } else {
        x.globalAlpha = t === 1 ? 0.92 : 0.6;
        x.fillStyle = ik;
        const s = t === 1 ? n : sub.toUpperCase();
        let z = 46;
        x.font = `900 ${z}px "Flex Wide","Golos Text",sans-serif`;
        const w = x.measureText(s).width;
        if (w > 270) {
          z = Math.max(17, (z * 270) / w);
          x.font = `900 ${z}px "Flex Wide","Golos Text",sans-serif`;
        }
        x.fillText(s, X, Y);
      }
    }
  x.globalAlpha = 1;
  return k;
}
const wallCol = c => {
  const a = [c.c1, c.c2],
    l = lum(a[0]);
  if (l > 0.62) return mixc(a[0], '#7E8794', 0.45);
  if (l < 0.012) return mixc(a[0], '#3A4350', 0.35);
  return mixc(a[0], '#0B0F16', l > 0.3 ? 0.12 : 0.3);
};
const cl3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const clothCol = c => {
  const w = wallCol(c);
  let a = c.c2;
  if (lum(a) > 0.5 || cdist(a, w) < 70) a = mixc(c.c1, '#05070C', 0.42);
  if (lum(a) > 0.5) a = '#1B2430';
  return a;
};
const PRS = {
  S: null,
  k: 0,
  wt: null,
  // ---------- screen ----------
  html(a) {
    const t = a.w === 'new' ? 'Представление тренера' : a.w === 'pre' ? 'Перед матчем' : 'После матча',
      f = a.f != null ? G.fx[a.f] : null;
    return `<div class="scr prs" id="prs"><div class="pr3" id="pr3"></div><div class="prv"></div><div class="prt">${badge(uc(), 's')}<b class="wd">Пресс-конференция</b><span class="sm">${t}${f ? `: ${esc(cn(f.h))} – ${esc(cn(f.a))}` : ''}</span><div class="sp"></div><div id="prg"></div><button class="b" data-a="prSkip" id="prsk">Пропустить</button></div><div class="prl" id="prl"></div><div class="prb" id="prb"></div><div class="prw ld" id="prw" style="${LDG.col(uc())}">${LDG.html('press', 'Журналисты занимают места', 'prp')}</div></div>`;
  },
  gauge() {
    const e = $('#prg'),
      r = prRel();
    if (e)
      e.innerHTML = `<span class="sm">Пресса: <b class="b6">${pRel(r).toLowerCase()} отношения</b></span><span class="bar"><i style="width:${r}%;background:${r < 35 ? 'var(--bad)' : r > 65 ? 'var(--good)' : 'var(--warn)'}"></i></span>`;
  },
  wait(ms) {
    const k = this.k;
    return new Promise((r, j) => {
      const t = setTimeout(() => {
        this.wt = null;
        k === this.k ? r() : j(PRS);
      }, ms);
      this.wt = () => {
        clearTimeout(t);
        this.wt = null;
        k === this.k ? r() : j(PRS);
      };
    });
  },
  on() {
    return cur().s === 'press' && $('#prs');
  },
  tap() {
    if (this.wt && !this.hold) this.wt();
  },
  // ---------- people ----------
  async load(a) {
    const c = uc(),
      host = $('#pr3'),
      k = this.k,
      ok = () => {
        if (k !== this.k || !this.on()) throw PRS;
      };
    if (SET.p3 === 0) return this.flat();
    try {
      await trxLib();
      ok();
    } catch (e) {
      if (e === PRS) throw e;
      return this.flat();
    }
    const cv = document.createElement('canvas');
    host.appendChild(cv);
    let S;
    try {
      S = new TRX.Press(cv, 'img/press/');
    } catch (e) {
      console.warn('press 3d', e);
      cv.remove();
      return this.flat();
    }
    this.S = S;
    S.cl = c;
    const bar = v => {
      const e = $('#prp');
      if (e) e.style.width = v + '%';
    };
    try {
      await S.init({
        logo: await prWall(c, LG[c.lg] ? LG[c.lg].n : 'Карьера тренера'),
        wall: cl3(wallCol(c)),
        cloth: cl3(clothCol(c)),
      });
      ok();
      bar(24);
      const T_ = TRX.SEAT,
        r = c.r,
        full = r >= 82 ? 1 : r >= 74 ? 0.75 : r >= 66 ? 0.45 : 0.25,
        big = TBL() ? 1 : 0.7;
      const plan = [],
        P_ = (id, s, o = {}) => plan.push({ id, s, ...o });
      this.J = [];
      P_(LOOK(), null, { me: 1, hi: 1 });
      JR.forEach((j, i) => P_(j.id, i < 5 ? T_.b[i] : T_.l[3], { j: i }));
      const nb = Math.round(EXB.length * full * big),
        ns = Math.round(EXS.length * full * big);
      EXB.slice(0, nb).forEach((id, i) => P_(id, T_.b[5 + ((i * 3 + 1) % 7)], { ph: i % 2 === 0 }));
      EXS.slice(0, ns).forEach((id, i) => {
        const s = i % 2 ? T_.l[[1, 5, 6][(i - 1) / 2]] : T_.r[[2, 4, 0, 5][i / 2]];
        P_(id, s, { ph: i === 2 });
      });
      if (a.w === 'new' || r >= 70)
        P_(a.w === 'new' ? 'Business_Male_04' : 'Business_Female_04', [0.93, -4.42, 0, 0.97], { st: 1 });
      if (a.rv) P_(this.rival(a), null, { rv: 1 });
      this.m = [];
      let n = 0;
      const q = plan.slice(),
        work = async () => {
          while (q.length) {
            const z = q.shift();
            if (z.id === LOOK() && !z.me && !z.rv) continue;
            let m = null;
            try {
              m = await S.add(z.id, z.me, z.me || z.j != null ? 0 : 512);
            } catch (e) {
              console.warn(z.id, e.message);
            }
            ok();
            n++;
            bar(24 + (n / plan.length) * 70);
            if (!m) continue;
            Object.assign(m, { z });
            this.m.push(m);
            if (z.me) this.me = m;
            if (z.rv) this.rv = m;
            if (z.j != null) this.J[z.j] = m;
            if (z.s) {
              m.at(...z.s);
              this.idle(m, 1);
            }
          }
        };
      await Promise.all([work(), work(), work()]);
      if (!this.me) throw new Error('coach');
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      S.warm();
      bar(100);
      this.last = 0;
      this.ft = 0;
      this.fn = 0;
      requestAnimationFrame(t => this.loop(t, S));
    } catch (e) {
      if (e === PRS) throw e;
      console.warn('press 3d', e);
      this.free();
      cv.remove();
      return this.flat();
    }
  },
  rival(a) {
    const o = C(G.fx[a.f].h === G.u.club ? G.fx[a.f].a : G.fx[a.f].h),
      L = COACH.filter(
        x => !x.startsWith('Own_') && x !== LOOK() && (x.includes('_Male_') || x.startsWith('Male'))
      );
    return L[hash(o.k0 || o.n) % L.length];
  },
  idle(m, st) {
    const f = m.id.includes('Female'),
      p = f ? 'f_sit_chair_idle_' : 'm_sit_chair_idle_';
    if (m.z.st)
      return m.play(
        pick(['m_sit_table_idle_neutral_02', 'm_sit_table_idle_relaxed_01', 'm_sit_table_breathe_01']),
        { at: st ? Math.random() * 8 : 0, fade: st ? 0 : 0.6 }
      );
    m.play(
      p +
        pick(
          f
            ? ['neutral_01', 'neutral_02', 'relaxed_01', 'waiting_01']
            : ['neutral_01', 'neutral_02', 'relaxed_01', 'waiting_01', 'waiting_02', 'nervous_01']
        ),
      { at: st ? Math.random() * 9 : 0, fade: st ? 0 : 0.7 }
    );
    m.nx = 6 + Math.random() * 14;
  },
  fit() {
    const h = $('#pr3');
    if (!h || !this.S) return;
    const w = h.clientWidth,
      H = h.clientHeight;
    if (!w || !H) return;
    this.S.size(Math.round(w * this.q), Math.round(H * this.q));
    this.S.cv.style.cssText = `width:${w}px;height:${H}px;display:block`;
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) {
      this.close();
      return;
    }
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t),
      dt = clamp(raw / 1000, 0, 0.06);
    this.last = t;
    // keeps the picture smooth on weak devices
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 45) {
        const m = this.ft / 45;
        this.ft = this.fn = 0;
        if (m > 27 && this.q > 0.6) {
          this.q = Math.max(0.6, this.q * 0.84);
          this.fit();
        }
      }
    }
    for (const m of this.m)
      if (m !== this.me && m !== this.rv) {
        m.nx -= dt;
        if (m.nx < 0 && !m.up0) this.idle(m);
      }
    if (this.pf > 0 && Math.random() < dt * this.pf) this.shot();
    const c = this.cm;
    if (c) {
      c.t += dt;
      const u = c.d ? Math.min(1, c.t / c.d) : 1,
        e = u * u * (3 - 2 * u),
        z = c.dyn ? c.dyn() : null,
        to = z || c.b;
      S.view(
        c.a[0] + (to[0] - c.a[0]) * e,
        c.a[1] + (to[1] - c.a[1]) * e,
        c.a[2] + (to[2] - c.a[2]) * e,
        c.a[3] + (to[3] - c.a[3]) * e
      );
      if (c.z) S.cam.f *= 1 - Math.min(0.09, c.t * c.z);
    }
    S.render(dt);
  },
  // camera: d seconds of move, 0 is a cut; dyn follows somebody
  cam(b, d = 0, o = {}) {
    if (!this.S) return;
    const c = this.S.cam;
    const a = d ? [c.y, c.p, c.f, c.b] : b;
    if (!d && !o.dyn) this.S.view(...b);
    this.cm = { a, b, d, t: 0, ...o };
  },
  // person on the left third of the screen
  on3(m, f, dx = 0.44, up = 0.02, bl = 0.6) {
    const h = m.head(m.hv || (m.hv = m.g.position.clone())),
      [y, p] = this.S.aim(h),
      t = Math.tan((f * Math.PI) / 360);
    let yy = y + Math.atan(dx * t * this.S.c.aspect);
    return [yy, p - t * up * 2 - 0.0, f, bl];
  },
  shot() {
    const S = this.S;
    if (!S) return;
    const L = this.m.filter(m => m.z.ph),
      m = pick(L.length ? L : this.m),
      h = m.head(m.hv || (m.hv = m.g.position.clone()));
    const cam = S.cam,
      back = Math.cos(cam.y) < 0;
    if (back) S.pop(h.x, h.y + 0.02, h.z - 0.12, 0.9);
    S.flash = 0.7 + Math.random() * 0.5;
    SFX.shut(0.05 + Math.random() * 0.08);
  },
  photo(on, t = 0) {
    for (const m of this.m || [])
      if (m.z.ph && m !== this.me) {
        if (on)
          m.upper((m.id.includes('Female') ? 'f' : 'm') + '_take_picture', { at: Math.random() * 2, w: 1 });
        else if (m.un === 'p') m.upper(null);
        m.un = on ? 'p' : '';
      }
  },
  notes(n) {
    const L = this.m.filter(m => m.z.j != null || (m.z.s && !m.z.ph && !m.z.st));
    for (const m of shuffle(L.slice()).slice(0, n)) {
      m.upper(pick(['m_documents_note', 'm_cell_phone_textmessage']), { at: Math.random() * 3, w: 0.9 });
      setTimeout(
        () => {
          if (this.S && m.un !== 'p') m.upper(null);
        },
        3500 + Math.random() * 4000
      );
    }
  },
  eyes(v) {
    for (const m of this.m)
      if (m !== this.me && m !== v) m.lk = v ? v.hv || (v.hv = v.g.position.clone()) : null;
    if (v) v.head(v.hv || (v.hv = v.g.position.clone()));
  },
  low(n, s) {
    const e = $('#prl');
    if (e) e.innerHTML = n ? `<b class="wd">${esc(n)}</b><span>${esc(s)}</span>` : '';
  },
  flat() {
    this.S = null;
    const h = $('#pr3');
    if (h) h.classList.add('fl');
  },
  // ---------- scenario ----------
  async run(a) {
    const k = ++this.k;
    this.hold = 0;
    this.log = [];
    this.m = [];
    this.me = this.rv = null;
    this.cm = null;
    this.pf = 0;
    SFX.on();
    SFX.lvl(0.012);
    this.gauge();
    try {
      await this.load(a);
      const w = $('#prw');
      if (w) {
        w.classList.add('off');
        setTimeout(() => w.remove(), 500);
      }
      if (!this.on()) throw PRS;
      if (this.S) await this.enter(a);
      await this.talk(a);
    } catch (e) {
      if (e !== PRS) {
        console.error('press', e);
        if (this.on()) this.quit();
      }
    }
  },
  async enter(a) {
    const S = this.S,
      me = this.me,
      V = S.V;
    const sk = $('#prsk');
    if (sk) sk.style.display = '';
    this.intro = 1;
    try {
      if (this.rv) {
        const rv = this.rv,
          o = C(G.fx[a.f].h === G.u.club ? G.fx[a.f].a : G.fx[a.f].h);
        rv.at(0, -4.42, 0);
        rv.play('m_sit_table_idle_neutral_01', { fade: 0 });
        rv.lk = S.V(0, 1.5, 0);
        rv.tick(0.1);
        this.eyes(rv);
        this.cam(this.on3(rv, 24, 0, 0.1, 0.35), 0, { z: 0.012 });
        this.low(`Тренер «${cn(o)}»`, 'уже ответил на вопросы и уходит');
        rv.upper('m_gestic_talk_relaxed_01', { w: 0.7 });
        rv.speak('Спасибо всем, до встречи на матче.');
        this.pf = 1.5;
        await this.wait(2600);
        rv.upper(null);
        rv.rise(() =>
          rv.go(
            [
              [0.55, -4.17],
              [1.3, -4.4],
              [1.75, -3.9],
              [1.9, -2.7],
            ],
            {
              fade: 0.3,
              done: () => {
                rv.g.visible = rv.bl.visible = false;
              },
            }
          )
        );
        this.cam([0.1, -0.07, 40, 0.1], 1.6);
        await this.wait(3400);
        this.pf = 0;
      }
      me.g.visible = me.bl.visible = false;
      this.low('', '');
      this.cam([-1.53, -0.115, 44, 0], 0, { z: 0.02 });
      await this.wait(350);
      let d = 0;
      const od = () => {
        if (S !== this.S) return;
        d = Math.min(1, d + 0.045);
        S.openDoor(d * d * (3 - 2 * d));
        if (d < 1) requestAnimationFrame(od);
      };
      od();
      me.at(-5.4, 0, Math.PI / 2);
      me.walk = 0;
      me.go(
        [
          [-5.3, 0],
          [-3.4, -0.02],
          [-2.35, -0.95],
          [-1.82, -2.35],
          [-1.74, -3.65],
          [-1.38, -4.28],
          [-0.65, -4.42],
        ],
        {
          done: () =>
            me.sit(0, -4.42, () => {
              me.st = 1;
            }),
        }
      );
      this.eyes(me);
      this.pf = 2.2;
      await this.wait(1500);
      const hd = me.hv || (me.hv = me.g.position.clone());
      const follow = (f, p, lead) => () => {
        me.head(hd);
        const [y] = S.aim(hd);
        return [y + lead, p, f, 0];
      };
      this.cam([0, 0, 40, 0], 0.9, { dyn: follow(42, -0.115, 0.14) });
      this.low(G.u.nm, `главный тренер «${cn(uc())}»`);
      await this.wait(2300);
      // reporters, then back to the table
      this.photo(1);
      this.cam([3.08, -0.165, 40, 0], 0, { z: 0.02 });
      this.pf = 7;
      await this.wait(2100);
      S.openDoor(0);
      this.photo(0);
      this.pf = 2.5;
      this.cam([-0.16, -0.085, 33, 0], 0);
      this.cam([-0.02, -0.085, 27, 0], 3.6);
      await this.wait(4600);
    } finally {
      if (S === this.S) {
        this.intro = 0;
        this.pf = 0;
        S.openDoor(0);
        if (this.rv) {
          this.rv.g.visible = this.rv.bl.visible = false;
          this.rv.path = null;
        }
        if (!me.st) {
          me.path = null;
          me.walk = 0;
          me.at(0, -4.42, 0);
          me.play('m_sit_table_idle_neutral_01', { fade: 0 });
          me.st = 1;
        }
        me.lk = null;
        me.head(me.hv || (me.hv = me.g.position.clone()));
        me.lk = S.V(0, 1.45, 0);
        this.photo(0);
      }
    }
  },
  async talk(a) {
    const sk = $('#prsk');
    if (sk) sk.style.display = 'none';
    this.low('', '');
    for (; a.i < a.q.length; a.i++) {
      await this.one(a, PQI[a.q[a.i]], a.i);
    }
    await this.fin(a);
  },
  async one(a, q, i, x0) {
    const X = this.X,
      x = x0 ? { ...X, P: x0.P } : X,
      j = x0 ? x0.j : (q.j ?? i % 6),
      J = JR[j],
      jm = this.J && this.J[j],
      S = this.S,
      me = this.me,
      tx = q.q(x),
      An = q.a(x).filter(Boolean),
      big = $('#prb');
    if (S && jm) {
      for (const m of this.m) if (m !== me) m.lk = null;
      jm.head(jm.hv || (jm.hv = jm.g.position.clone()));
      jm.lk = S.V(0, 1.4, -2);
      this.eyes(jm);
      jm.lk = S.V(0, 1.4, -2);
      me.lk = jm.hv;
      this.cam(this.on3(jm, jm.z.j === 5 ? 17 : 15, 0.46, 0.1, 0.55), 0, { z: 0.012 });
      jm.upper(
        (jm.id.includes('Female') ? 'f_gestic_talk_neutral_0' : 'm_gestic_talk_neutral_0') + (1 + (i % 2)),
        { w: 0.75 }
      );
      jm.speak(tx, 14);
      jm.mood = j === 0 ? -0.6 : j === 4 ? 0.4 : 0;
    }
    this.low(J.n, `«${J.m}»`);
    big.innerHTML = `<div class="prq"><span class="sm">${x0 ? 'Уточняющий вопрос' : `Вопрос ${a.i + 1} из ${a.q.length}`}</span><h2 id="prqt"></h2></div>`;
    await this.type('#prqt', tx, 26);
    if (S && jm) {
      await this.wait(500);
      jm.upper(null);
      jm.say = null;
      this.eyes(me);
      jm.lk = me.hv;
      this.cam(this.on3(me, 16.5, 0.46, 0.13, 0.75), 0, { z: 0.006 });
      me.lk = S.V(Math.sign(jm.g.position.x) * 0.4, 1.45, 1);
    }
    this.low(G.u.nm, `главный тренер «${cn(uc())}»`);
    const qh = big.querySelector('.prq').outerHTML;
    big.innerHTML =
      qh +
      `<div class="pra">${An.map((z, n) => `<button data-a="prA:${n}" ${n ? '' : 'class="pri"'}>${esc(z.t)}</button>`).join('')}<button class="no" data-a="prA:-1">Без комментариев</button></div>`;
    let th = S
      ? setInterval(() => {
          if (this.S && !me.say && me.n === 'm_sit_table_idle_neutral_01') {
            me.play(
              pick([
                'm_sit_table_gestic_thoughtful',
                'm_sit_table_idle_touch_face',
                'm_sit_table_idle_look_around',
                'm_sit_table_breathe_01',
              ]),
              { loop: false, fade: 0.5, done: () => me.play('m_sit_table_idle_neutral_01', { fade: 0.6 }) }
            );
          }
        }, 9000)
      : 0;
    this.hold = 1;
    const k = this.k;
    let n;
    try {
      n = await new Promise((r, z) => {
        this.ans = r;
        this.rej = z;
      });
    } finally {
      clearInterval(th);
      this.hold = 0;
      this.ans = null;
    }
    if (k !== this.k) throw PRS;
    const no = n < 0,
      A = no ? { t: 'Без комментариев.', s: 'evade', e: { r: -4 } } : An[n],
      R = prApply(no ? {} : q, A, x, j);
    this.log.push({
      j,
      h: A.h,
      t: '«' + A.t + '»',
      w: Object.values(A.e || {}).reduce(
        (s, v) => s + Math.abs(typeof v === 'number' ? v : (v && v[1]) || 0),
        0
      ),
      o: R.o,
    });
    big.innerHTML =
      qh +
      `<div class="prr"><p class="b6">«<span id="prat"></span>»</p><div class="chips" id="pre"></div></div>`;
    if (S) {
      const g = {
        calm: ['m_gestic_talk_neutral_01', 'm_gestic_talk_neutral_02', 'm_gestic_talk_neutral_03'],
        bold: ['m_gestic_talk_self_assured_01', 'm_gestic_talk_excited_01'],
        angry: ['m_gestic_talk_angry_01'],
        joke: ['m_gestic_talk_relaxed_01'],
        sad: ['m_gestic_talk_nervous_01'],
        evade: ['m_gestic_talk_relaxed_01'],
      }[A.s || 'calm'];
      if (!me.n.includes('neutral_01')) me.play('m_sit_table_idle_neutral_01', { fade: 0.4 });
      me.upper(pick(g), { w: 0.8, at: Math.random() });
      me.mood = { joke: 0.85, bold: 0.35, angry: -1, sad: -0.7, evade: -0.2 }[A.s] || 0;
      me.speak(A.t, 15);
      if (A.s === 'angry' || A.s === 'bold') this.pf = 3;
      if (/[бдв]/.test('')) {
      }
    }
    await this.type('#prat', A.t, 30);
    const e = $('#pre');
    if (e)
      e.innerHTML =
        R.o
          .map(([t, s]) => `<span class="ch ${s > 0 ? 'gd' : s < 0 ? 'bd' : ''}">${esc(t)}</span>`)
          .join('') || '<span class="sm mut">Ответ прошёл незаметно</span>';
    this.gauge();
    if (S) {
      me.upper(null);
      this.notes(5);
      await this.wait(900);
      if (A.s === 'joke') for (const m of this.m) if (m !== me) m.mood = 0.9;
      if (R.o.length && (A.s === 'angry' || A.s === 'bold' || A.s === 'joke')) {
        this.photo(1);
        this.pf = 6;
        this.cam([3.06, -0.165, 37, 0], 0, { z: 0.02 });
        this.low('', '');
        await this.wait(1900);
        this.photo(0);
        this.pf = 0;
        this.cam(this.on3(me, 18, 0.44, 0.13, 0.6), 0);
      }
      for (const m of this.m) m.mood = 0;
    }
    this.pf = 0;
    const last = !R.fu && a.i + 1 >= a.q.length;
    const b = $('.prr');
    if (b)
      b.insertAdjacentHTML(
        'beforeend',
        `<button class="b p pri" data-a="prN">${last ? 'Закончить' : R.fu ? 'Дальше' : 'Следующий вопрос'}</button>`
      );
    this.hold = 1;
    await new Promise((r, z) => {
      this.nx = r;
      this.rej = z;
    }).finally(() => {
      this.hold = 0;
      this.nx = null;
    });
    if (k !== this.k) throw PRS;
    if (R.fu && !x0) await this.one(a, PQI[R.fu], i, { j, P: q.P ? q.P(x) : null });
  },
  type(s, t, v) {
    const e = $(s),
      k = this.k;
    if (!e) return Promise.resolve();
    return new Promise((r, z) => {
      let i = 0,
        l = performance.now();
      const end = () => {
        e.textContent = t;
        this.wt = null;
        r();
      };
      this.wt = end;
      const f = n => {
        if (k !== this.k) return z(PRS);
        if (this.wt !== end) return;
        i += ((n - l) / 1000) * v;
        l = n;
        if (i >= t.length) return end();
        e.textContent = t.slice(0, i | 0);
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
  },
  async fin(a) {
    const p = prS(),
      big = $('#prb');
    p.n++;
    p.last = [...a.q, ...p.last].slice(0, 16);
    if (a.w === 'new') p.nw = 0;
    if (a.q.includes('fail')) p.fail = null;
    const h = prNews(this.log);
    await saveGame();
    if (this.S) {
      this.low('', '');
      this.photo(1);
      this.pf = 4;
      this.cam([0.06, -0.09, 46, 0], 0, { z: 0.015 });
      this.me.lk = null;
    }
    const T = {};
    for (const l of this.log)
      for (const [t, s] of l.o) {
        const m = t.match(/^(Мораль команды|Болельщики|Руководство|Пресса) ([+−])(\d+)$/);
        if (m) T[m[1]] = (T[m[1]] || 0) + (m[2] === '+' ? 1 : -1) * m[3];
      }
    const ot = [
      ...new Set(
        this.log
          .flatMap(l => l.o.map(z => z[0]))
          .filter(t => !/^(Мораль команды|Болельщики|Руководство|Пресса) [+−]|^(Команда|Соперник) /.test(t))
      ),
    ].slice(0, TN(4, 7));
    if (a.w === 'pre' && G.prm) {
      const m = G.prm;
      if (Math.abs(m.u) >= 0.2) ot.push(m.u > 0 ? 'Команда заряжена на матч' : 'Команда расслабилась');
      if (Math.abs(m.o) >= 0.2) ot.push(m.o > 0 ? 'Соперник завёлся' : 'Соперник успокоился');
    }
    big.innerHTML = `<div class="prq"><span class="sm">Итоги</span><h2>${h ? esc(h) : 'Спокойная пресс-конференция'}</h2></div><div class="prr"><div class="chips">${Object.entries(
      T
    )
      .filter(z => z[1])
      .map(([n, v]) => `<span class="ch ${v > 0 ? 'gd' : 'bd'}">${n} ${sg(v)}</span>`)
      .join(
        ''
      )}${ot.map(t => `<span class="ch">${esc(t)}</span>`).join('')}</div><button class="b p pri" data-a="prEnd">${a.w === 'pre' ? 'К матчу' : 'Выйти'}</button></div>`;
    this.hold = 1;
    setTimeout(() => {
      if (this.S) this.pf = 0.6;
    }, 2500);
  },
  quit() {
    this.close();
    NAV.pop();
    if (!NAV.length || cur().s === 'post') home();
    else render();
  },
  free() {
    if (this.S) {
      const s = this.S;
      this.S = null;
      try {
        s.free();
      } catch (e) {}
    }
  },
  close() {
    this.k++;
    this.free();
    SFX.off();
    const r = this.rej;
    this.rej = null;
    if (r) r(PRS);
    if (this.wt) this.wt();
  },
};
SCR.press = a => PRS.html(a);
SCR.press.after = a => {
  if (a.go) return;
  a.go = 1;
  PRS.run(a);
};
ACT.prA = i => {
  if (PRS.ans) PRS.ans(+i);
};
ACT.prN = () => {
  if (PRS.nx) PRS.nx();
};
ACT.prEnd = () => PRS.quit();
ACT.prSkip = () => {
  const p = PRS;
  if (!p.intro) return;
  const S = p.S,
    me = p.me;
  const o = p.wait;
  p.wait = () => Promise.resolve();
  if (p.wt) p.wt();
  setTimeout(() => {
    p.wait = o;
  }, 60);
};
document.addEventListener('pointerdown', e => {
  if (cur().s === 'press' && !e.target.closest('button')) PRS.tap();
});
window.addEventListener('resize', () => {
  if (PRS.S) PRS.fit();
});
// ---------- starting a conference ----------
function prOpen(w, f, res, rep_) {
  const x = prCtx(w, f, res),
    big = x.big || w === 'new',
    q = prPick(w, x, w === 'new' ? 4 : w === 'pre' ? (big ? 4 : 3) : 2);
  if (!q.length) return false;
  PRS.X = x;
  const a = { w, f: f ? f.id : null, q, i: 0, rv: w === 'pre' && f && !isFr(f.k) && (big || chance(0.35)) };
  const st = () => {
    if (rep_)
      NAV = [
        { s: 'hub', a: { t: 'main' } },
        { s: 'press', a },
      ];
    else NAV.push({ s: 'press', a });
    render();
  };
  if (!SET.look && SET.p3 !== 0) {
    PRS.nxS = st;
    go('look');
    return true;
  }
  st();
  return true;
}
ACT.pressPre = () => {
  const f = userFx();
  if (!f || f.pr) return;
  f.pr = 1;
  if (!prOpen('pre', f)) toast('Сегодня вопросов нет.');
};
ACT.prNew = () => {
  prS().nw = 0;
  if (!prOpen('new', null, null, 1)) home();
};
// ---------- looks of the coach ----------
SCR.look = () =>
  `<div class="scr">${top_('Внешность тренера')}<div class="main"><div class="pan g"><div class="sc pd" data-k="look" style="padding-top:.8rem"><p style="margin-bottom:.7rem">Так вы будете выглядеть на пресс-конференциях.</p><div class="lkg">${COACH.map(id => `<button data-a="lookS:${id}" class="${SET.look === id ? 'on' : ''}"><img alt="" src="img/press/c/${id}.webp"></button>`).join('')}</div></div></div></div></div>`;
ACT.lookS = id => {
  SET.look = id;
  saveSet();
  const f = PRS.nxS;
  PRS.nxS = null;
  if (f) {
    NAV.pop();
    f();
  } else {
    render(1);
    toast('Внешность сохранена');
  }
};
