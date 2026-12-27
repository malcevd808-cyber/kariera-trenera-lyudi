'use strict';
// ---------- July without the summer cup: a tour abroad or a camp at the base ----------
// G.lt (may be missing in an old career): { y, u club, k 'tour' / 'camp', w the country in words, fx ids of the matches, dn paid, v money,
//   ch { v, u } team play: points of rating until the day, ft { v, u } tiredness a day }
const LTK = {
  tour: {
    n: 'Турне',
    s: 'Деньги, но усталость в августе',
    m: 1.6,
    fans: 4,
    ch: -0.35,
    ft: -1.3,
  },
  camp: {
    n: 'Сбор на базе',
    s: 'Команда сильнее до октября',
    m: -0.2,
    fans: -1,
    ch: 0.7,
    ft: 0.4,
  },
};
const LTR = [
  ['по США', c => c.lg === 'USA1'],
  ['по Мексике', c => c.lg === 'MEX1'],
  ['по Бразилии', c => c.lg === 'BRA1'],
  ['по Аргентине', c => c.lg === 'ARG1'],
  ['по Турции', c => c.lg === 'TUR1'],
  ['по Японии и Корее', c => c.dn === 'JPN' || c.dn === 'KOR'],
  ['по странам Залива', c => c.lg === 'KSA1' || c.dn === 'UAE' || c.dn === 'QAT'],
];
// what a home match with a usual crowd brings: the sums come from it
const ltH = c => c.cap * 0.72 * kPrice(c),
  ltFr = () =>
    G.fx
      .filter(f => f.k === 'FR' && !f.s && mo(f.d) === 7 && (f.h === G.u.club || f.a === G.u.club))
      .sort((a, b) => a.d - b.d);
function ltSet(k) {
  if (!psAsk()) return false;
  const c = uc(),
    F = ltFr(),
    used = new Set([c.i]),
    all = G.clubs.filter(x => x.i !== c.i && LG[x.lg] && !RESV.includes(x.n)),
    R = k === 'tour' ? pick(LTR.filter(r => all.filter(r[1]).length > 5 && !r[1](c))) : null,
    v = k === 'tour' ? Math.min(c.r - 2, 76) : c.r - 11,
    near = k === 'tour' ? all.filter(R[1]) : all.filter(x => x.dn === c.dn && x.r < c.r - 3),
    L = shuffle(
      (near.length > 4 ? near : all)
        .slice()
        .sort((a, b) => Math.abs(a.r - v) - Math.abs(b.r - v))
        .slice(0, 9)
    );
  if (!F.length) return false;
  for (const f of F) {
    const old = f.h === c.i ? f.a : f.h,
      t = L.find(x => !used.has(x.i));
    if (!t) break;
    used.add(t.i);
    if (t.i !== old) {
      // the new opponent leaves his match of that day to the old one
      const g = fxOn(f.d).find(x => x !== f && (x.h === t.i || x.a === t.i));
      if (g && g.k !== 'FR') continue;
      if (g) {
        if (g.h === t.i) g.h = old;
        else g.a = old;
        delete g.wx;
      }
    }
    Object.assign(f, k === 'tour' ? { h: t.i, a: c.i } : { h: c.i, a: t.i });
    delete f.wx;
  }
  G.pst.st = 'no';
  G.lt = { y: G.y, u: c.i, k, w: R ? R[0] : '', fx: F.map(f => f.id), dn: 0, ch: null, ft: null };
  idx();
  psDone();
  return true;
}
let LTX = 0; // team play now, points of rating for every player of the coach
function ltTune() {
  const x = G && G.lt && G.lt.u === G.u.club && G.lt.ch;
  LTX = x && G.d < x.u ? x.v * Math.min(1, (x.u - G.d) / 45) : 0;
}
function ltDay() {
  const z = G.lt;
  if (z && z.u === G.u.club && z.y === G.y) {
    const q = LTK[z.k],
      c = uc();
    if (!z.dn && z.fx.every(i => G.fx[i] && G.fx[i].s)) {
      z.dn = 1;
      z.v = Math.round((q.m * ltH(c)) / 1e4) * 1e4;
      fin('prize', z.v);
      G.u.fans = clamp((G.u.fans ?? 50) + q.fans, 0, 100);
      z.ch = { v: q.ch, u: D(G.y, 9, 30) };
      z.ft = { v: q.ft, u: D(G.y, 8, 25) };
      if (z.k === 'tour')
        msg(
          'Спортивный директор',
          `Турне ${z.w} закончилось`,
          `${dot('Клуб заработал ' + money(z.v))} Нас увидели новые болельщики. Перелёты дались тяжело: до конца августа игроки будут уставать быстрее.`
        );
      else
        msg(
          'Спортивный директор',
          'Сбор на базе закончился',
          `${dot('Расходы ' + money(-z.v))} Команда заметно сыгралась, в начале сезона это поможет.`
        );
    }
    if (z.ft && G.d <= z.ft.u) for (const i of c.sq) P(i).fit = clamp(P(i).fit + z.ft.v, 20, 100);
  }
  ltTune();
}
{
  const e = endDay;
  endDay = () => {
    e();
    if (G && G.u && !G.u.sacked) ltDay();
  };
  const f = eff;
  eff = (p, pos) => (LTX && p.c === G.u.club ? f(p, pos) + LTX : f(p, pos));
  const r = rName;
  rName = x => (G.lt && x.k === 'FR' && G.lt.y === G.y && G.lt.fx.includes(x.id) ? LTK[G.lt.k].n : r(x));
  const l = loadGame;
  loadGame = async s => {
    const o = await l(s);
    if (o) ltTune();
    return o;
  };
  const n = newGame;
  newGame = o => {
    const g = n(o);
    LTX = 0;
    return g;
  };
  const t = takeJob;
  takeJob = c => {
    t(c);
    ltTune();
  };
}
// the card in «Клуб»: what July will be
function ltTile() {
  if (psAsk())
    return uTc(
      'go:psi',
      fds(G.pst.x),
      'Предсезонка',
      '<span class="warn">Выберите: турнир, турне или сбор</span>'
    );
  const z = G.lt;
  if (!z || z.y !== G.y || z.u !== G.u.club || G.d > D(G.y, 8, 5)) return '';
  const n = z.fx.filter(i => G.fx[i].s).length;
  return uTc('go:cal', `${n}/${z.fx.length}`, 'Предсезонка', z.k === 'tour' ? `Турне ${z.w}` : LTK.camp.n);
}
ACT.psR = () =>
  uSheet(
    'Без турнира',
    [
      ...Object.keys(LTK).map(k => ({
        n: LTK[k].n,
        s: LTK[k].s,
        f: () => {
          if (!ltSet(k)) return toast('Сейчас это не получится');
          saveGame();
          home();
          toast(k === 'tour' ? `Летим в турне ${G.lt.w}` : 'Готовимся на базе');
        },
      })),
      {
        n: 'Отдохнуть',
        s: 'Мораль +5, на матч меньше',
        f: () => {
          if (!psNo()) return;
          saveGame();
          home();
          toast('Команда отдыхает: мораль игроков выше на 5');
        },
      },
      { n: 'Ещё подумаю', f: () => {} },
    ],
    ''
  );
