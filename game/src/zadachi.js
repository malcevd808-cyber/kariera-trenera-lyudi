'use strict';
// ---------- tasks of the season: three at a time, each asked by a person of the club, each with a reward to take by hand.
// Every fifth one gives a gift to choose. G.zd = { y, id, n: taken, g: gifts that wait, L: [{ id, k, w, lv, ...own, r: [kind, value] }] }.
// A task counts itself from the matches and the players, nothing has to tell it anything ----------
const ZW = {
  prez: ['Президент', 'l_prezident'],
  fan: ['Болельщики', 'l_fanat'],
  as: ['Помощник', 'l_pomoshnik'],
  spon: ['Спонсор', 'l_sponsor'],
  dir: ['Директор', 'l_direktor'],
  doc: ['Врач', 'l_vrach'],
  pr: ['Пресса', 'l_press'],
};
// own dice: the world must not change because of a task
const zR = () => Math.random(),
  zI = (a, b) => a + Math.floor(zR() * (b - a + 1)),
  zP = L => L[Math.floor(zR() * L.length)];
const zOk = f => f.s && !isFr(f.k),
  zMe = f => (f.h === G.u.club ? 0 : 1),
  zGd = f => f.s[zMe(f)] - f.s[1 - zMe(f)],
  // the matches since the task was given
  zL = t =>
    cFx(G.u.club)
      .filter(zOk)
      .slice(t.n0, t.m ? t.n0 + t.m : undefined);
const zCnt = f => t => zL(t).filter(f).length;
const zM = n => `${n} ${plural(n, 'матч', 'матча', 'матчей')}`,
  zIn = n => (n === 1 ? 'в следующем матче' : `за ${zM(n)}`);
// mk: a new task or null, t: the words, v: how much is done, n: how much is needed (own field n when there is no function), bad: it can not be done any more
const ZK = {
  win: {
    mk: x => (x.left > 3 ? { w: 'prez', n: x.top ? 3 : 2, m: 4, lv: 2 } : null),
    t: t => `Победить ${t.n} ${plural(t.n, 'раз', 'раза', 'раз')} ${zIn(t.m)}`,
    v: zCnt(f => zGd(f) > 0),
  },
  row: {
    mk: x => (x.left > 3 ? { w: 'fan', n: 4, m: 4, lv: 2 } : null),
    t: t => `Не проиграть ${zM(t.n)} подряд`,
    v: zCnt(f => zGd(f) >= 0),
    bad: t => zL(t).some(f => zGd(f) < 0),
  },
  dry: {
    mk: x => (x.left > 3 ? { w: 'as', n: 2, m: 4, lv: 2 } : null),
    t: t => `${zM(t.n)} без пропущенных голов`,
    v: zCnt(f => !f.s[1 - zMe(f)]),
  },
  gol: {
    mk: x => (x.left > 2 ? { w: 'fan', n: x.top ? 8 : 5, m: 4, lv: 2 } : null),
    t: t => `Забить ${t.n} ${plural(t.n, 'гол', 'гола', 'голов')} ${zIn(t.m)}`,
    v: t => sum(zL(t), f => f.s[zMe(f)]),
  },
  big: {
    mk: x => (x.left > 3 ? { w: 'spon', n: 1, m: 5, lv: 2 } : null),
    t: () => 'Выиграть с разницей в 3 мяча',
    v: zCnt(f => zGd(f) >= 3),
  },
  away: {
    mk: x =>
      x.next.slice(0, 5).filter(f => f.a === G.u.club).length > 1 ? { w: 'prez', n: 1, m: 5, lv: 1 } : null,
    t: () => 'Победить на чужом поле',
    v: zCnt(f => zMe(f) === 1 && zGd(f) > 0),
  },
  beat: {
    mk: x => {
      const f = x.next.slice(0, 3).find(f => isDrb(f) || C(f.h === G.u.club ? f.a : f.h).r >= uc().r - 3);
      return f ? { w: 'fan', n: 1, f: f.id, c: f.h === G.u.club ? f.a : f.h, lv: 3 } : null;
    },
    t: t => `Обыграть «${cn(t.c)}»`,
    v: t => (G.fx[t.f] && G.fx[t.f].s && zGd(G.fx[t.f]) > 0 ? 1 : 0),
    bad: t => !G.fx[t.f] || (!!G.fx[t.f].s && zGd(G.fx[t.f]) <= 0),
  },
  yng: {
    mk: x => {
      const L = x.sq.filter(p => ageOf(p, G.d) < 22 && !p.loan && !inj(p) && !x.best.includes(p));
      const p = zP(L.sort((a, b) => b.pt - a.pt).slice(0, 5));
      return p && x.left > 3 ? { w: 'dir', p: p.id, b: p.s[0], n: 2, m: 5, lv: 1 } : null;
    },
    t: t => `Выпустить молодого ${sn(P(t.p))} в ${t.n} матчах`,
    v: t => P(t.p).s[0] - t.b,
    bad: t => !P(t.p) || P(t.p).c !== G.u.club,
  },
  scr: {
    mk: x => {
      const p = zP(x.sq.filter(p => /^(ST|CF|LW|RW|CAM)$/.test(p.pos[0]) && x.best.includes(p) && !inj(p)));
      return p && x.left > 3 ? { w: 'pr', p: p.id, b: p.s[1], n: 2, m: 4, lv: 2 } : null;
    },
    t: t => `${t.n} гола от ${sn(P(t.p))} ${zIn(t.m)}`,
    v: t => P(t.p).s[1] - t.b,
    bad: t => !P(t.p) || P(t.p).c !== G.u.club,
  },
  tab: {
    mk: x =>
      x.pos > 3 && x.left > 5 && x.played > 4
        ? { w: 'prez', n: 1, to: Math.max(1, x.pos - zI(2, 3)), m: 6, lv: 3 }
        : null,
    t: t => `Подняться на ${t.to}-е место`,
    v: t => (posIn(uc().lg, G.u.club) <= t.to && zL(t).length ? 1 : 0),
  },
  mor: {
    mk: x => {
      const a = zMor();
      return a < 72 && x.left > 3
        ? { w: 'as', b: Math.round(a), n: Math.min(85, Math.round(a) + 5), m: 5, lv: 1 }
        : null;
    },
    t: t => `Поднять настроение до ${t.n}`,
    v: () => Math.round(zMor()),
  },
  con: {
    mk: x => {
      const p = x.best.find(p => p.ctr - G.d < 420 && !p.loan);
      return p ? { w: 'dir', p: p.id, b: p.ctr, n: 1, m: 6, lv: 1 } : null;
    },
    t: t => `Продлить контракт: ${sn(P(t.p))}`,
    v: t => (P(t.p).ctr > t.b + 200 ? 1 : 0),
    bad: t => !P(t.p) || P(t.p).c !== G.u.club,
  },
};
const zMor = () => {
  const L = uc()
    .sq.map(P)
    .filter(p => !p.loan);
  return sum(L, p => p.mor) / Math.max(1, L.length);
};
// what is given. t: short words for the row
const ZRW = {
  mon: [v => '+' + money(v), 'на трансферы', v => ((uc().tb += v), fin('prize', v))],
  conf: [v => '+' + v, 'доверие', v => conf(v)],
  fan: [v => '+' + v, 'трибуны', v => (G.u.fans = clamp(G.u.fans + v, 0, 100))],
  mor: [
    v => '+' + v,
    'настроение',
    v =>
      uc()
        .sq.map(P)
        .forEach(p => (p.mor = clamp(p.mor + v, 5, 99))),
  ],
};
const zRw = (w, lv) => {
  const m = ['mon', kRnd(kVal(uc()) * [0, 0.14, 0.26, 0.45][lv])],
    k = {
      prez: zP(['mon', 'mon', 'conf']),
      spon: 'mon',
      dir: 'mon',
      fan: zP(['fan', 'fan', 'mor']),
      as: 'mor',
      doc: 'mor',
      pr: zP(['fan', 'conf']),
    }[w];
  return k === 'mon' ? m : [k, [0, 4, 6, 9][lv]];
};
function zNew(st) {
  const c = uc(),
    A = cFx(c.i).filter(f => !isFr(f.k)),
    sq = c.sq.map(P).filter(Boolean),
    x = {
      next: A.filter(f => !f.s && f.d >= G.d),
      sq,
      best: sq
        .slice()
        .sort((a, b) => b.o - a.o)
        .slice(0, 14),
      pos: G.tb[c.lg] ? posIn(c.lg, c.i) : 9,
      played: G.tb[c.lg] ? G.tb[c.lg][c.i][0] : 0,
      top: G.tb[c.lg] ? LGS().length && table(c.lg).filter(r => C(r.c).r > c.r).length < 4 : false,
    };
  x.left = x.next.length;
  const has = st.L.map(t => t.k),
    who = st.L.map(t => t.w),
    // not the same as the last ones, and people take turns
    K = Object.keys(ZK).filter(k => !has.includes(k) && !(st.ls || []).includes(k)),
    O = [];
  for (const k of K) {
    const t = ZK[k].mk(x);
    if (t) O.push({ k, ...t, s: zR() + (who.includes(t.w) ? 0 : 1) + (t.lv === 3 ? 0.35 : 0) });
  }
  const t = O.sort((a, b) => b.s - a.s)[0];
  if (!t) return null;
  delete t.s;
  t.id = ++st.id;
  t.n0 = A.filter(f => f.s).length;
  t.d = G.d;
  t.r = zRw(t.w, t.lv);
  st.ls = [...(st.ls || []), t.k].slice(-4);
  return t;
}
// how the task stands: { v, n, ok, bad, left: matches that remain }
function zSt(t) {
  const K = ZK[t.k];
  if ((t.p != null && !P(t.p)) || (K.bad && K.bad(t))) return { v: 0, n: t.n, bad: 1, left: 0 };
  const v = Math.max(0, K.v(t)),
    left = t.m ? t.m - zL(t).length : null,
    ok = v >= t.n;
  return { v: Math.min(v, t.n), n: t.n, ok, bad: !ok && left === 0, left };
}
function zd() {
  const o = G.zd;
  if (o && o.y === G.y && o.c === G.u.club) return o;
  // a new season or a new club: only what is done already stays
  return (G.zd = { id: 0, n: 0, g: 0, ...o, y: G.y, c: G.u.club, L: ((o && o.L) || []).filter(t => t.ok) });
}
// fresh tasks in place of those that failed. A finished one waits for the hand
function zTick() {
  if (!G || !G.u || G.u.sacked) return [];
  const s = zd();
  for (const t of s.L) if (!t.ok && zSt(t).ok) t.ok = 1;
  s.L = s.L.filter(t => t.ok || !zSt(t).bad);
  for (let i = 0; i < 6 && s.L.length < 3; i++) {
    const t = zNew(s);
    if (!t) break;
    s.L.push(t);
  }
  return s.L;
}
const zWait = () => (G && G.zd && G.zd.y === G.y ? zTick().filter(t => t.ok).length + (G.zd.g || 0) : 0);

// ---------- rows ----------
const zFace = w => `<img class="zd-f" alt="" src="img/nw/${ZW[w][1]}.webp">`;
function zRow(t, i, an, v0) {
  const s = zSt(t),
    r = ZRW[t.r[0]],
    mor = t.k === 'mor',
    v = mor ? s.v - t.b : s.v,
    n = mor ? t.n - t.b : t.n,
    from = v0 === undefined ? v : mor ? v0 - t.b : v0;
  return `<button class="zd-r ${t.ok ? 'ok' : ''} ${an === t.id ? 'nw' : ''}" data-a="${t.ok ? 'zdG' : 'zdI'}:${t.id}">${zFace(t.w)}<b class="zd-t">${esc(ZK[t.k].t(t))}</b><span class="zd-w"><b>${t.r[0] === 'mon' ? '' : r[1][0].toUpperCase() + r[1].slice(1) + ' '}${r[0](t.r[1])}</b><small>${
    t.ok
      ? 'Забрать'
      : n > 1
        ? `${Math.max(0, v)} из ${n}`
        : s.left === null
          ? 'один матч'
          : `ещё ${zM(s.left)}`
  }</small></span>${t.ok ? '' : `<i class="zd-b"><i style="width:${clamp((from / n) * 100, 0, 100)}%" data-w="${clamp((v / n) * 100, 0, 100).toFixed(0)}"></i></i>`}</button>`;
}
function zList(an) {
  const L = zTick(),
    s = zd(),
    k = s.n % 5;
  return `<h3 class="zd-h"><span>Задачи</span>${
    s.g
      ? '<button class="zd-gf" data-a="zdP">Выбрать подарок</button>'
      : `<span class="zd-p" aria-label="До подарка ${5 - k}">${[0, 1, 2, 3, 4].map(i => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}<small>до подарка ${5 - k}</small></span>`
  }</h3><div class="zd-l">${L.map((t, i) => zRow(t, i, an)).join('') || '<p class="u-em">Новые задачи появятся с началом сезона.</p>'}</div>`;
}
ACT.zdI = id => {
  const t = zd().L.find(t => t.id === +id);
  if (!t) return;
  const s = zSt(t),
    r = ZRW[t.r[0]];
  modal(
    `<div class="zd-m">${zFace(t.w)}<div><small>${ZW[t.w][0]}</small><h2>${esc(ZK[t.k].t(t))}</h2><p>Награда: <b>${r[0](t.r[1])}</b> ${r[1]}. ${s.left === null ? 'Всё решит один матч.' : `Осталось: ${zM(s.left)}.`} За неудачу не накажут, придёт новая задача.</p><button class="u-bt w" data-a="closeM">Понятно</button></div></div>`
  );
  $('.modal').classList.add('u-md');
};

// ---------- after the match: what has moved ----------
function zPost(f) {
  const b = U.pb;
  if (!b || b.f !== f.id || G.u.sacked) return '';
  const lk = uc().lg,
    p = G.tb[lk] && G.tb[lk][G.u.club][0] ? posIn(lk, G.u.club) : 0,
    dl = (n, a, z) => {
      const d = Math.round(z) - Math.round(a);
      return `<div><small>${n}</small><b class="wd">${Math.round(z)}</b>${d ? `<em class="${d > 0 ? 'up' : 'bad'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</div>`;
    },
    T = zTick()
      .map(t => [t, b.zd.find(x => x.id === t.id)])
      .filter(([t, o]) => o && !o.ok && (t.ok || zSt(t).v !== o.v));
  return `<div class="zp"><h3>Что изменилось</h3><div class="zp-n">${
    p && LG[f.k]
      ? `<div><small>Место</small><b class="wd">${p}</b>${b.pos && b.pos !== p ? `<em class="${p < b.pos ? 'up' : 'bad'}">${p < b.pos ? '▲' : '▼'} было ${b.pos}</em>` : ''}</div>`
      : ''
  }${dl('Руководство', b.conf, G.u.conf)}${dl('Трибуны', b.fans, G.u.fans)}</div>${T.length ? `<div class="zd-l">${T.map(([t, o]) => zRow(t, 0, 0, o.v)).join('')}</div>` : ''}</div>`;
}

// ---------- the moment of the reward ----------
SFX.win = function (n = 4) {
  if (!SET.snd) return;
  try {
    const x = this.ctx(),
      t0 = x.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, n).forEach((f, i) => {
      const o = x.createOscillator(),
        p = x.createOscillator(),
        g = x.createGain(),
        t = t0 + i * 0.085;
      o.type = 'triangle';
      p.type = 'sine';
      o.frequency.value = f;
      p.frequency.value = f * 2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === n - 1 ? 1.1 : 0.4));
      o.connect(g);
      p.connect(g);
      g.connect(x.destination);
      for (const q of [o, p]) {
        q.start(t);
        q.stop(t + 1.2);
      }
    });
  } catch (e) {}
};
const zConf = () =>
  `<span class="zd-c" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(zR() * 100).toFixed(0)}%;--d:${(zR() * 0.5).toFixed(2)}s;--r:${(zR() * 720 - 360).toFixed(0)}deg;--k:${['#fff', '#e6f24b', 'var(--a)', '#7fe0a4'][i % 4]}"></i>`).join('')}</span>`;
function zShow(h, next) {
  document.querySelector('.zd-v')?.remove();
  app().insertAdjacentHTML(
    'beforeend',
    `<div class="zd-v" data-a="zdX">${zConf()}<div class="zd-o">${h}</div></div>`
  );
  U.zx = next;
}
ACT.zdX = () => {
  const e = document.querySelector('.zd-v'),
    f = U.zx;
  if (!e) return;
  U.zx = null;
  e.classList.add('off');
  setTimeout(() => e.remove(), 220);
  if (f) f();
};
ACT.zdG = id => {
  const s = zd(),
    t = s.L.find(t => t.id === +id);
  if (!t || !t.ok) return;
  const r = ZRW[t.r[0]];
  r[2](t.r[1]);
  s.L = s.L.filter(x => x !== t);
  s.n++;
  if (s.n % 5 === 0) s.g = (s.g || 0) + 1;
  zTick();
  saveGame();
  SFX.win(4);
  zShow(
    `${zFace(t.w)}<small>${ZW[t.w][0]}</small><b class="wd zd-1">${r[0](t.r[1])}</b><span>${r[1]}</span><p>${esc(ZK[t.k].t(t))}: готово</p>${s.g ? '<p class="zd-y">Пять задач! Вас ждёт подарок</p>' : ''}<button class="u-bt w" data-a="zdX">${s.g ? 'К подарку' : 'Отлично'}</button>`,
    () => (s.g ? ACT.zdP() : render())
  );
};

// ---------- the gift: one of three ----------
const ZGF = {
  mon: {
    n: 'Чемодан денег',
    ok: () => 1,
    t: () => `${money(kRnd(kVal(uc()) * 1.1))} на трансферы`,
    f: () => ZRW.mon[2](kRnd(kVal(uc()) * 1.1)),
  },
  doc: {
    n: 'Чудо-врач',
    ok: () => uc().sq.map(P).filter(inj).length > 1,
    t: () => 'Все травмы проходят вдвое быстрее',
    f: () =>
      uc()
        .sq.map(P)
        .filter(inj)
        .forEach(p => (p.inj.u = G.d + Math.ceil((p.inj.u - G.d) / 2))),
  },
  par: {
    n: 'Общий праздник',
    ok: () => zMor() < 88,
    t: () => 'Настроение всей команды +12',
    f: () => ZRW.mor[2](12),
  },
  fan: {
    n: 'Песня трибун',
    ok: () => G.u.fans < 88,
    t: () => 'Трибуны полюбят вас сильнее: +12',
    f: () => ZRW.fan[2](12),
  },
  up: {
    n: 'Личный тренер',
    ok: () => zYoung(),
    t: () => `${esc(sn(zYoung()))} сразу прибавит 2 к рейтингу`,
    f: () => zUp(zYoung(), 2),
  },
  eq: {
    n: 'Подарок спонсора',
    ok: () => zEq(),
    t: () => `${KEQ[zEq()].n}: бесплатно на базу`,
    f: () => {
      const s = kl();
      (s.eq = s.eq || {})[zEq()] = 1;
    },
  },
  tal: {
    n: 'Находка скаута',
    ok: () => G.u.prosp && G.u.prosp.length < 12,
    t: () => 'Талантливый юниор приедет на просмотр',
    f: () => {
      const L = Array.from({ length: 5 }, () => prospect(zP(Object.keys(REG)), 5)),
        y = L.sort((a, b) => b.pt - a.pt)[0];
      y.x = G.d + 60;
      G.u.prosp.push(y);
      msg('Скаут академии', 'Находка', `Юниор ${y.n} приехал на просмотр. Посмотрите на него в академии.`);
    },
  },
};
const zYoung = () =>
    uc()
      .sq.map(P)
      .filter(p => ageOf(p, G.d) < 23 && !p.loan && p.pt - p.o > 2)
      .sort((a, b) => b.o - a.o || a.id - b.id)[0],
  zEq = () => Object.keys(KEQ).find(k => !(kl().eq || {})[k] && !(kl().eo || []).some(x => x.k === k));
// the rating goes up the same way as in training
function zUp(p, d) {
  const w = AW[p.pos[0]];
  p.of = (p.of ?? p.o) + d;
  p.pt = Math.max(p.pt, p.of);
  while (p.o < Math.round(p.of)) {
    p.o++;
    for (let i = 0; i < 6; i++) if (w[i] > 0.05) p.at[i] = clamp(p.at[i] + 1, 18, 98);
  }
  (G.u.dv = G.u.dv || []).push([p.id, d]);
  if (typeof gwPut === 'function') gwPut(p, p.o - d);
}
ACT.zdP = () => {
  const s = zd();
  if (!s.g) return;
  // the three stay the same until one is taken
  s.gk = (s.gk || []).filter(k => ZGF[k].ok());
  while (s.gk.length < 3) {
    const k = zP(Object.keys(ZGF).filter(k => !s.gk.includes(k) && ZGF[k].ok()));
    if (!k) break;
    s.gk.push(k);
  }
  zShow(
    `<b class="wd zd-2">Выберите подарок</b><div class="zd-g">${s.gk
      .map(
        (k, i) =>
          `<button data-a="zdT:${k}" style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${ZGI[k]}</svg><b class="wd">${ZGF[k].n}</b><span>${ZGF[k].t()}</span></button>`
      )
      .join('')}</div>`,
    null
  );
  document.querySelector('.zd-v').removeAttribute('data-a');
};
const ZGI = {
  mon: '<path d="M4 8h16v11H4zM9 8V5h6v3M12 11v5M10 12.300c0-1.500 4-1.500 4 0s-4 1.200-4 2.600 4 1.500 4 0"/>',
  doc: '<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9.500"/>',
  par: '<path d="M4 20 9 8l7 7zM13 5c1-2 3-2 4-1M17 10c2-1 3 0 4 1M14 3v1M20 6l-1 1"/>',
  fan: '<path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/>',
  up: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>',
  eq: '<path d="M4 10h16v10H4zM3 6.500h18V10H3zM12 6.500V20M12 6.500C9 6.500 7 5 8 3.500s4 0 4 3c0-3 3-4.500 4-3s-1 3-4 3"/>',
  tal: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',
};
ACT.zdT = k => {
  const s = zd();
  if (!s.g || !ZGF[k]) return;
  const n = ZGF[k].n,
    t = ZGF[k].t();
  ZGF[k].f();
  s.g--;
  s.gk = [];
  saveGame();
  SFX.win(5);
  zShow(
    `<svg class="zd-i" viewBox="0 0 24 24" aria-hidden="true">${ZGI[k]}</svg><b class="wd zd-2">${n}</b><p>${t}</p><button class="u-bt w" data-a="zdX">Спасибо</button>`,
    () => (s.g ? ACT.zdP() : render())
  );
};
// the bars run to their new length
const zBars = () =>
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      document.querySelectorAll('.zd-b [data-w]').forEach(e => (e.style.width = e.dataset.w + '%'))
    )
  );
{
  // before a match we remember how things stood: the page of the result shows what has moved
  const a = applyResult;
  applyResult = (f, r) => {
    const me = G && G.u && !G.u.sacked && (f.h === G.u.club || f.a === G.u.club);
    if (me)
      U.pb = {
        f: f.id,
        pos: G.tb[uc().lg] && G.tb[uc().lg][G.u.club][0] ? posIn(uc().lg, G.u.club) : 0,
        conf: G.u.conf,
        fans: G.u.fans,
        zd: zTick().map(t => ({ id: t.id, v: zSt(t).v, ok: t.ok })),
      };
    const q = a(f, r);
    if (me) for (const t of zd().L) if (!t.ok && zSt(t).ok) t.ok = 1;
    return q;
  };
}
