'use strict';
// ---------- the summer tournament: three invitations in the first days of July, four teams, own cup ----------
// Classes start with ps-. Everything lives in G.pst (this summer) and G.psh (winners of the past years);
// both may be missing in an old career. The key of a match is PST_<number in PSL>, do not change the order.
// n name, p city, v stadium, g latitude and longitude, k picture, t colours: a main, b light, d dark
const PSL = [
  {
    n: 'Кубок Белых парусов',
    p: 'Лиссабон',
    v: 'Стадион у маяка, Лиссабон',
    g: [38.7, -9.1],
    k: 'sea',
    t: { a: '#0B63B8', b: '#FFC46B', d: '#04162E' },
  },
  {
    n: 'Кубок Северного солнца',
    p: 'Осло',
    v: 'Стадион у фьорда, Осло',
    g: [59.9, 10.7],
    k: 'fjord',
    t: { a: '#1C5F8C', b: '#FFD9A0', d: '#061826' },
  },
  {
    n: 'Кубок Горных озёр',
    p: 'Инсбрук',
    v: 'Альпийский стадион, Инсбрук',
    g: [47.3, 11.4],
    k: 'alps',
    t: { a: '#1F7A6B', b: '#FFE3B0', d: '#04201C' },
  },
  {
    n: 'Кубок Южного ветра',
    p: 'Афины',
    v: 'Стадион на холме, Афины',
    g: [37.9, 23.7],
    k: 'port',
    t: { a: '#1769C2', b: '#FFE2A8', d: '#05183A' },
  },
  {
    n: 'Кубок Двух берегов',
    p: 'Стамбул',
    v: 'Стадион у пролива, Стамбул',
    g: [41, 28.9],
    k: 'city',
    t: { a: '#8A2F5D', b: '#FFB07A', d: '#22091C' },
  },
  {
    n: 'Кубок Красных стен',
    p: 'Марракеш',
    v: 'Стадион у старых ворот, Марракеш',
    g: [31.6, -8],
    k: 'desert',
    t: { a: '#B4462A', b: '#FFD08A', d: '#2A0D08' },
  },
  {
    n: 'Кубок Большой реки',
    p: 'Каир',
    v: 'Речной стадион, Каир',
    g: [30, 31.2],
    k: 'desert',
    t: { a: '#A8641A', b: '#FFE0A0', d: '#251405' },
  },
  {
    n: 'Кубок Океанского бриза',
    p: 'Сан-Диего',
    v: 'Стадион у бухты, Сан-Диего',
    g: [32.7, -117.2],
    k: 'palm',
    t: { a: '#C2497A', b: '#FFC98F', d: '#2A0C22' },
  },
  {
    n: 'Кубок Большой гавани',
    p: 'Сидней',
    v: 'Портовый стадион, Сидней',
    g: [-33.9, 151.2],
    k: 'city',
    t: { a: '#2453B0', b: '#FFCF9A', d: '#071433' },
  },
  {
    n: 'Кубок Утренней зари',
    p: 'Токио',
    v: 'Стадион на заливе, Токио',
    g: [35.7, 139.7],
    k: 'cone',
    t: { a: '#B23A48', b: '#FFD5C2', d: '#2A0913' },
  },
  {
    n: 'Кубок Залива огней',
    p: 'Сингапур',
    v: 'Стадион на набережной, Сингапур',
    g: [1.35, 103.8],
    k: 'city',
    t: { a: '#5A3FB0', b: '#FFB98A', d: '#140B33' },
  },
  {
    n: 'Кубок Высоких пальм',
    p: 'Майами',
    v: 'Пляжный стадион, Майами',
    g: [25.8, -80.2],
    k: 'palm',
    t: { a: '#0E8C8C', b: '#FFB48F', d: '#042626' },
  },
  {
    n: 'Кубок Южных звёзд',
    p: 'Кейптаун',
    v: 'Стадион под горой, Кейптаун',
    g: [-33.9, 18.4],
    k: 'mesa',
    t: { a: '#A3502C', b: '#FFD9A6', d: '#260F07' },
  },
  {
    n: 'Кубок Высокого плато',
    p: 'Мехико',
    v: 'Стадион на плато, Мехико',
    g: [19.4, -99.1],
    k: 'cone',
    t: { a: '#2E7D4F', b: '#FFD98A', d: '#06210F' },
  },
  {
    n: 'Кубок Зелёных холмов',
    p: 'Дублин',
    v: 'Стадион на лугу, Дублин',
    g: [53.3, -6.3],
    k: 'hills',
    t: { a: '#2F8F3E', b: '#FFF0B8', d: '#07240C' },
  },
  {
    n: 'Кубок Серебряной реки',
    p: 'Монтевидео',
    v: 'Стадион на мысе, Монтевидео',
    g: [-34.9, -56.2],
    k: 'port',
    t: { a: '#2C74A8', b: '#FFDDB0', d: '#07202F' },
  },
  {
    n: 'Кубок Жемчужного залива',
    p: 'Манама',
    v: 'Стадион на острове, Манама',
    g: [26.2, 50.6],
    k: 'city',
    t: { a: '#0E7F86', b: '#FFE0B8', d: '#032527' },
  },
];
PSL.forEach((x, i) => (VEN['PST_' + i] = x.v));
const PSC = {
  ENG: [52, -1],
  ESP: [40.4, -3.7],
  ITA: [42.5, 12.5],
  GER: [51, 10],
  FRA: [47, 2.5],
  NED: [52.2, 5],
  POR: [39.5, -8.2],
  TUR: [40.5, 30],
  BEL: [50.8, 4.4],
  KSA: [24.7, 46.7],
  BRA: [-22, -46],
  ARG: [-34.6, -58.4],
  USA: [39, -95],
  MEX: [19.5, -99],
};
// what a long trip takes after every match and what it gives: freshness, readiness
const PSW = [
  ['лёгкая', 2, 2],
  ['средняя', 5, 4],
  ['высокая', 9, 7],
];
// share of the prize for the places
const PSP = [1, 0.5, 0.25, 0.15];
const psKey = () =>
    'PST_' + ((cur().s === 'psi' ? G.pst?.L[U.ps || 0]?.i : G.pst?.i) ?? G.pst?.L?.[0].i ?? 0),
  psHrs = (a, b) => {
    const r = Math.PI / 180,
      h =
        Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
        Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
    return Math.max(1, Math.round((12742 * Math.asin(Math.sqrt(h))) / 830 + 0.4));
  },
  // the friendly matches of the summer that are still ahead
  psFr = () => {
    const u = G.u.club;
    return [D(G.y, 7, 23), D(G.y, 7, 31)].map(d =>
      fxOn(d).find(f => f.k === 'FR' && !f.s && (f.h === u || f.a === u))
    );
  },
  psOn = () => !!(G && G.pst && G.pst.y === G.y),
  // the coach has not answered yet
  psAsk = () =>
    psOn() &&
    G.pst.st === 'q' &&
    G.pst.u === G.u.club &&
    !G.u.sacked &&
    G.d <= G.pst.x &&
    psFr().every(Boolean);
// three offers: near and calm with modest opponents, a middle one, far away with strong ones
function psNew() {
  const u = uc(),
    fr = psFr();
  if (G.ch || G.u.sacked || fr.some(f => !f)) return;
  const me = PSC[cc3(u.lg)] || PSC.ENG,
    A = PSL.map((x, i) => ({ i, h: psHrs(me, x.g) })).sort((a, b) => a.h - b.h),
    was = (G.psh || []).slice(0, 2).map(x => x.i),
    n = Math.ceil(A.length / 3),
    used = new Set([u.i]),
    busy = new Set(fr.flatMap(f => fxOn(f.d).flatMap(x => [x.h, x.a])));
  const L = [0, 1, 2].map(l => {
    const q = A.slice(l * n, (l + 1) * n).filter(x => !was.includes(x.i)),
      s = pick(l ? q : q.slice(0, 5)),
      tg = clamp(u.r + [-5, 0, 6][l], 58, 89),
      lg = new Set([u.lg]),
      c = [];
    for (const [x] of G.clubs
      .filter(x => !used.has(x.i) && !busy.has(x.i) && LG[x.lg] && !RESV.includes(x.n))
      .map(x => [x, Math.abs(x.r - tg) + Math.random() * 4])
      .sort((a, b) => a[1] - b[1])) {
      if (c.length === 3) break;
      if (lg.has(x.lg)) continue;
      lg.add(x.lg);
      used.add(x.i);
      c.push(x.i);
    }
    const y = Math.pow(10, interp([58, 65, 70, 75, 80, 85, 90], [5.9, 6.4, 6.85, 7.35, 7.8, 8.18, 8.4], u.r)),
      v = y * [0.012, 0.024, 0.045][l] * rf(0.9, 1.15),
      e = Math.pow(10, Math.floor(Math.log10(v)) - 1);
    return { i: s.i, h: s.h, c, v: Math.round(v / e) * e, l };
  });
  if (L.some(x => x.c.length < 3)) return;
  G.pst = { y: G.y, st: 'q', u: u.i, L, x: D(G.y, 7, 10) };
  msg(
    'Спортивный директор',
    'Приглашение на предсезонный турнир',
    `Нас зовут сразу три турнира: ${L.map(x => `${PSL[x.i].p}`).join(', ')}. Полуфинал 23 июля, финал 31 июля. Можно поехать на один из них или отказаться и дать команде отдохнуть. Ответ ждут до 10 июля.`,
    { t: 'pst' }
  );
}
// the coach says yes: two friendly matches become the semi-finals, the final appears after them
function psYes(j) {
  const T = G.pst,
    o = T.L[j],
    fr = psFr(),
    k = 'PST_' + o.i,
    u = G.u.club,
    c = shuffle(o.c);
  if (!psAsk() || !o) return false;
  const put = (f, h, a) => {
    Object.assign(f, { k, r: 'SF', d: D(G.y, 7, 23), h, a, ko: 1, n: 1 });
    delete f.wx;
  };
  put(fr[0], u, c[0]);
  put(fr[1], c[1], c[2]);
  G.sc[k] = {};
  Object.assign(T, { st: 'on', i: o.i, c: [u, ...o.c], v: o.v, l: o.l, h: o.h, sf: fr.map(f => f.id) });
  idx();
  psDone();
  msg(
    'Спортивный директор',
    PSL[o.i].n + ': мы едем',
    `Полуфинал 23 июля, соперник ${cn(c[0])}. Во второй паре ${cn(c[1])} и ${cn(c[2])}. Победитель турнира получит ${money(o.v)}, половина суммы пойдёт в трансферный бюджет.`,
    { t: 'psg' }
  ).r = 1;
  return true;
}
// rest: one match less, the players are glad
function psNo() {
  const fr = psFr();
  if (!psAsk()) return false;
  const u = G.u.club,
    q = shuffle(
      G.clubs.filter(x => x.i !== u && LG[x.lg] && !fxOn(fr[0].d).some(f => f.h === x.i || f.a === x.i))
    ),
    op = fr[0].h === u ? fr[0].a : fr[0].h;
  // the opponent finds another partner, so the numbers of the matches stay as they are
  Object.assign(fr[0], { h: op, a: q.find(x => x.i !== op).i });
  delete fr[0].wx;
  uc().sq.forEach(i => (P(i).mor = clamp((P(i).mor ?? 65) + 5, 20, 95)));
  G.pst.st = 'no';
  idx();
  psDone();
  return true;
}
// the letter with the invitation is answered
function psDone() {
  for (const m of G.inbox)
    if (m.a && m.a.t === 'pst') {
      m.a.dn = 1;
      m.r = 1;
    }
}
const psF = id => (id == null ? null : G.fx[id]);
// after every day: invitation, final, places, money
function psDay() {
  if (!G || G.ch) return;
  const T = G.pst,
    d1 = D(G.y, 7, 2) + (hash('ps' + G.y + G.u.club) % 2);
  if (!psOn()) {
    if (G.d >= d1 && G.d <= D(G.y, 7, 5)) psNew();
    return;
  }
  if (T.st === 'q' && G.d > T.x) {
    T.st = 'no';
    psDone();
  }
  if (T.st !== 'on') return;
  const u = T.u,
    k = 'PST_' + T.i,
    sf = T.sf.map(psF),
    lose = f => (winnerOf(f) === f.h ? f.a : f.h);
  if (T.f == null) {
    if (sf.some(f => !f.s)) return;
    const d = D(G.y, 7, 31),
      w = sf.map(winnerOf),
      l = sf.map(lose),
      top = w.includes(u);
    T.t = addFx(k, 'TP', d, l[0], l[1], { ko: 1, n: 1 }).id;
    T.f = addFx(k, 'F', d, w[0], w[1], { ko: 1, n: 1 }).id;
    if (u === G.u.club)
      msg(
        'Спортивный директор',
        top ? 'Мы в финале турнира!' : 'Сыграем за третье место',
        `${PSL[T.i].n}: 31 июля соперник ${cn((top ? w : l).find(x => x !== u))}. ${top ? 'Победителю достанется кубок.' : 'Последняя проверка перед стартом сезона.'}`,
        { t: 'psg' }
      );
    return;
  }
  const f = psF(T.f),
    t = psF(T.t);
  if (!f.s || !t.s) return;
  T.st = 'end';
  T.pl = [winnerOf(f), lose(f), winnerOf(t), lose(t)];
  G.psh = [{ y: G.y, i: T.i, p: T.pl.slice(), u }, ...(G.psh || [])].slice(0, 12);
  const n = T.pl.indexOf(G.u.club);
  onTrophy(k, T.pl[0]);
  if (n > 0) {
    const v = T.v * PSP[n];
    fin('prize', v);
    uc().tb += v / 2;
    msg(
      'Спортивный директор',
      `${PSL[T.i].n}: ${n + 1}-е место`,
      `Турнир выиграл клуб ${cn(T.pl[0])}. Призовые ${money(v)} уже на счету, половина ушла в трансферный бюджет.`,
      { t: 'psg' }
    );
  }
}
// called by onTrophy: a summer cup goes to the cabinet, but the board does not take it for a big one
function psWin(k, c) {
  if (c !== G.u.club) return;
  const v = G.pst?.v || 0;
  (G.cer = G.cer || []).push(k);
  G.cy = G.y;
  G.u.troph.push({ k, y: G.y, c });
  conf(4);
  G.u.rep = clamp(G.u.rep + 0.5, 30, 99);
  fin('prize', v);
  uc().tb += v / 2;
  msg(
    'Президент клуба',
    'Трофей: ' + kName(k),
    `Хорошее начало сезона. Призовые ${money(v)} уже на счету, половина ушла в трансферный бюджет.`
  );
}
{
  const e = endDay;
  endDay = () => {
    e();
    psDay();
  };
  // a long trip: more tired after the match, but closer to the best shape
  const r = applyResult;
  applyResult = (f, res) => {
    r(f, res);
    if (!isPst(f.k) || !psOn() || (f.h !== G.u.club && f.a !== G.u.club)) return;
    const i = f.h === G.u.club ? 0 : 1,
      [, a, b] = PSW[G.pst.l ?? 1];
    for (const id of [...res.xi[i], ...res.sub[i].map(s => s.in)]) {
      const p = id != null && P(id);
      if (!p) continue;
      setFit(p, Math.max(20, fitNow(p) - a));
      p.shp = clamp((p.shp ?? 70) + b, 0, 100);
    }
  };
}

// ---------- pictures of the cities, drawn here ----------
const PSA = {};
function psArt(i, W, H) {
  const key = i + '|' + W + '|' + H;
  if (PSA[key]) return PSA[key];
  const o = PSL[i],
    { a, b, d } = o.t,
    r = seeded(hash('ps' + o.n)),
    v = document.createElement('canvas'),
    x = v.getContext('2d'),
    R = (p, q) => p + r() * (q - p),
    S = Math.min(W, H * 1.2),
    hz = H * 0.5; // the horizon
  v.width = W;
  v.height = H;
  const grad = (y0, y1, ...c) => {
      const g = x.createLinearGradient(0, y0, 0, y1);
      c.forEach((q, n) => g.addColorStop(n / (c.length - 1), q));
      return g;
    },
    poly = (P_, c) => {
      x.fillStyle = c;
      x.beginPath();
      P_.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.closePath();
      x.fill();
    },
    // a mountain line: the middle point is moved up and down again and again
    line = (y, amp, n, rough = 0.52) => {
      let L = [
        [0, y - R(0.2, 1) * amp],
        [W, y - R(0.2, 1) * amp],
      ];
      for (let k = 0, m = amp; k < n; k++, m *= rough) {
        const q = [L[0]];
        for (let j = 1; j < L.length; j++)
          q.push([(L[j - 1][0] + L[j][0]) / 2, (L[j - 1][1] + L[j][1]) / 2 + R(-1, 0.8) * m], L[j]);
        L = q;
      }
      return L;
    },
    ridge = (L, c, base = H) => poly([[0, base], ...L, [W, base]], c),
    // a peak: the lit side, the dark side and a cap of snow with an uneven edge
    peak = (X, top, base, w, c1, c2) => {
      const at = (q, k) => [X + q * w * k, top + (base - top) * k],
        cap = [0.3, 0.22, 0.34, 0.25, 0.36].map((k, n) => {
          const q = -1 + n * 0.5;
          return [X + q * w * (n % 4 ? k * 0.55 : k), top + (base - top) * k];
        });
      poly([at(0, 0), at(-1, 1), at(0.12, 1), at(0.1, 0.5)], c1);
      poly([at(0, 0), at(0.1, 0.5), at(0.12, 1), at(1, 1)], c2);
      poly([[X, top], cap[0], cap[1], cap[2]], '#FFFFFF');
      poly([[X, top], cap[2], cap[3], cap[4]], mixc('#FFFFFF', a, 0.22));
    },
    sun = (X, Y, q) => {
      WL.glow(x, X, Y, q * 4.6, b, 0.5);
      x.fillStyle = mixc(b, '#FFFFFF', 0.55);
      x.beginPath();
      x.arc(X, Y, q, 0, 7);
      x.fill();
    },
    // water with a track of light under the sun
    water = (y, X, c1, c2) => {
      x.fillStyle = grad(y, H, c1, c2);
      x.fillRect(0, y, W, H - y);
      for (let n = 0; n < 150; n++) {
        const q = r() ** 1.4,
          Y = y + 2 + q * (H - y),
          w = S * (0.02 + q * 0.09) * R(0.5, 1.4),
          s = S * (0.03 + q * 0.16),
          on = n % 3;
        x.fillStyle = on
          ? rgba(mixc(b, '#FFFFFF', 0.35), R(0.12, 0.5) * (1 - q * 0.6))
          : rgba('#FFFFFF', R(0.03, 0.1));
        x.fillRect((on ? X + R(-1, 1) * s : r() * W) - w / 2, Y, w, Math.max(1, S * 0.004 * (0.4 + q)));
      }
    },
    sail = (X, Y, s) => {
      poly(
        [
          [X, Y],
          [X, Y - s],
          [X + s * 0.5, Y],
        ],
        '#FFFFFF'
      );
      poly(
        [
          [X - s * 0.05, Y],
          [X - s * 0.05, Y - s * 0.84],
          [X - s * 0.36, Y],
        ],
        mixc(b, '#FFFFFF', 0.6)
      );
      poly(
        [
          [X - s * 0.4, Y + s * 0.03],
          [X + s * 0.56, Y + s * 0.03],
          [X + s * 0.38, Y + s * 0.15],
          [X - s * 0.26, Y + s * 0.15],
        ],
        mixc(a, d, 0.75)
      );
      x.fillStyle = 'rgba(255,255,255,.2)';
      x.fillRect(X - s * 0.3, Y + s * 0.2, s * 0.7, Math.max(1, s * 0.03));
    },
    palm = (X, Y, s, c, lean) => {
      const tx = X + lean * s * 0.3,
        ty = Y - s;
      x.strokeStyle = c;
      x.lineCap = 'round';
      x.lineWidth = s * 0.045;
      x.beginPath();
      x.moveTo(X, Y);
      x.quadraticCurveTo(X + lean * s * 0.03, Y - s * 0.55, tx, ty);
      x.stroke();
      x.fillStyle = c;
      for (let n = 0; n < 9; n++) {
        const q = -Math.PI * (0.02 + (n / 8) * 0.96) + R(-0.08, 0.08),
          l = s * R(0.4, 0.5),
          ex = tx + Math.cos(q) * l,
          ey = ty + Math.sin(q) * l * 0.55 + s * 0.17;
        x.beginPath();
        x.moveTo(tx, ty);
        x.quadraticCurveTo(tx + Math.cos(q) * l * 0.55, ty + Math.sin(q) * l * 0.75 - s * 0.05, ex, ey);
        x.quadraticCurveTo(tx + Math.cos(q) * l * 0.45, ty + Math.sin(q) * l * 0.45 + s * 0.05, tx, ty);
        x.fill();
      }
    },
    fir = (X, Y, s, c) => {
      for (let n = 0; n < 4; n++)
        poly(
          [
            [X, Y - s + n * s * 0.17],
            [X - s * (0.09 + n * 0.055), Y - s * 0.62 + n * s * 0.205],
            [X + s * (0.09 + n * 0.055), Y - s * 0.62 + n * s * 0.205],
          ],
          c
        );
    },
    // houses with lit windows and their dark reflection
    town = (y, hm, c, lit) => {
      for (let X = -S * 0.02; X < W;) {
        const w = S * R(0.035, 0.085),
          m = 0.45 + 0.55 * Math.sin((Math.PI * (X + w / 2)) / W),
          h = hm * R(0.3, 1) * m;
        x.fillStyle = c;
        x.fillRect(X, y - h, w, h + 1);
        if (r() < 0.25)
          poly(
            [
              [X, y - h],
              [X + w / 2, y - h - w * R(0.4, 1.6)],
              [X + w, y - h],
            ],
            c
          );
        else if (r() < 0.3) x.fillRect(X + w * 0.46, y - h - w * 0.8, Math.max(1, w * 0.07), w * 0.8);
        if (lit) {
          x.fillStyle = rgba(b, 0.75);
          const u = Math.max(1.6, S * 0.0052);
          for (let Y = y - h + u * 2; Y < y - u * 2; Y += u * 2.7)
            for (let q = X + u * 1.4; q < X + w - u * 1.6; q += u * 2.4)
              if (r() < 0.36) x.fillRect(q, Y, u, u * 1.3);
        }
        X += w + S * R(0, 0.012);
      }
    };
  const sx = W * R(0.3, 0.7),
    far = mixc(a, b, 0.45),
    mid = mixc(a, d, 0.25),
    near = mixc(a, d, 0.72);
  x.fillStyle = grad(0, hz * 1.12, mixc(a, d, 0.35), a, mixc(a, b, 0.55), b);
  x.fillRect(0, 0, W, H);
  // thin clouds
  for (let n = 0; n < 9; n++) {
    const Y = R(0.08, 0.42) * H,
      w = W * R(0.25, 0.7),
      X = R(-0.2, 0.9) * W,
      g = x.createLinearGradient(X, 0, X + w, 0);
    g.addColorStop(0, rgba('#FFFFFF', 0));
    g.addColorStop(0.5, rgba(mixc(b, '#FFFFFF', 0.5), R(0.1, 0.32)));
    g.addColorStop(1, rgba('#FFFFFF', 0));
    x.fillStyle = g;
    x.fillRect(X, Y, w, S * R(0.004, 0.016));
  }
  const K = o.k;
  if (K === 'sea') {
    sun(sx, hz * 0.72, S * 0.1);
    ridge(line(hz * 0.99, S * 0.05, 5), far, hz);
    water(hz, sx, mixc(a, b, 0.4), mixc(a, d, 0.7));
    poly(
      [
        [W, hz * 0.8],
        [W * 0.86, hz * 0.86],
        [W * 0.74, hz * 1.0],
        [W * 0.7, hz * 1.03],
        [W, hz * 1.05],
      ],
      mid
    );
    [
      [0.16, 1.07, 0.09],
      [0.52, 1.05, 0.07],
      [0.34, 1.22, 0.19],
      [0.74, 1.3, 0.25],
    ].forEach(q => sail(W * q[0], hz * q[1], S * q[2]));
  } else if (K === 'fjord' || K === 'alps') {
    sun(W * (sx > W / 2 ? 0.84 : 0.16), hz * 0.3, S * 0.07);
    const c1 = mixc(a, b, 0.42),
      c2 = mixc(a, d, 0.05);
    [
      [0.1, 0.5, 0.3],
      [0.93, 0.46, 0.34],
      [0.3, 0.34, 0.42],
      [0.72, 0.4, 0.4],
      [0.5, 0.2, 0.52],
    ].forEach(([q, y, w], n) =>
      peak(W * q, hz * y, hz * 1.08, S * w, mixc(c1, d, n * 0.03), mixc(c2, d, n * 0.04))
    );
    ridge(line(hz * 1.0, S * 0.08, 6), mixc(a, d, 0.3), hz * 1.1);
    if (K === 'fjord') {
      water(hz * 1.05, sx, mixc(a, b, 0.34), mixc(a, d, 0.72));
      poly(
        [
          [0, hz * 0.42],
          [W * 0.1, hz * 0.55],
          [W * 0.17, hz * 0.8],
          [W * 0.3, hz * 1.02],
          [W * 0.36, hz * 1.09],
          [0, hz * 1.14],
        ],
        mid
      );
      poly(
        [
          [W, hz * 0.3],
          [W * 0.9, hz * 0.5],
          [W * 0.82, hz * 0.72],
          [W * 0.72, hz * 0.96],
          [W * 0.62, hz * 1.09],
          [W, hz * 1.2],
        ],
        near
      );
      sail(W * 0.46, hz * 1.22, S * 0.12);
    } else {
      water(hz * 1.08, sx, mixc(a, b, 0.3), mixc(a, d, 0.6));
      for (let n = 0; n < 26; n++) {
        const q = n / 25;
        fir(
          W * q + R(-1, 1) * S * 0.02,
          hz * (1.12 + 0.1 * Math.abs(Math.sin(q * 9))),
          S * R(0.1, 0.17),
          mixc(a, d, 0.55)
        );
      }
      ridge(line(H * 0.86, S * 0.06, 5), near);
    }
  } else if (K === 'cone') {
    sun(sx, hz * 0.62, S * 0.13);
    const X = W * 0.52,
      Y = hz * 0.36,
      M = [];
    for (let q = -1; q <= 1.001; q += 0.05)
      M.push([
        X + q * S * 0.72,
        Y + (hz * 1.02 - Y) * Math.pow(Math.min(1, Math.max(0, Math.abs(q) - 0.05) / 0.95), 0.62),
      ]);
    ridge(M, mixc(a, d, 0.05), hz * 1.02);
    x.save();
    x.beginPath();
    M.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.clip();
    x.fillStyle = 'rgba(255,255,255,.88)';
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(W, 0);
    for (let q = W, n = 0; q > -S * 0.05; q -= S * 0.04, n++) x.lineTo(q, hz * (n % 2 ? 0.66 : 0.57));
    x.fill();
    x.restore();
    ridge(line(hz * 1.02, S * 0.07, 5), mixc(a, d, 0.35));
    town(hz * 1.14, S * 0.3, mixc(a, d, 0.62), 1);
    water(hz * 1.14, sx, mixc(a, b, 0.26), mixc(a, d, 0.8));
  } else if (K === 'city') {
    sun(sx, hz * 0.6, S * 0.12);
    town(hz, S * 0.62, mixc(a, b, 0.22), 0);
    town(hz * 1.04, S * 0.44, mixc(a, d, 0.45), 1);
    water(hz * 1.04, sx, mixc(a, b, 0.3), mixc(a, d, 0.8));
    sail(W * 0.22, hz * 1.24, S * 0.13);
    sail(W * 0.76, hz * 1.4, S * 0.2);
  } else if (K === 'desert') {
    sun(sx, hz * 0.56, S * 0.13);
    ridge(line(hz * 0.98, S * 0.1, 6), far);
    if (o.p === 'Каир')
      [
        [0.3, 0.42],
        [0.62, 0.56],
        [0.88, 0.3],
      ].forEach(([q, s]) => {
        const X = W * q,
          w = S * s;
        poly(
          [
            [X, hz * 1.06 - w * 0.62],
            [X - w / 2, hz * 1.06],
            [X + w * 0.14, hz * 1.06],
          ],
          mixc(a, b, 0.32)
        );
        poly(
          [
            [X, hz * 1.06 - w * 0.62],
            [X + w * 0.14, hz * 1.06],
            [X + w / 2, hz * 1.06],
          ],
          mixc(a, d, 0.3)
        );
      });
    else {
      x.fillStyle = mixc(a, d, 0.22);
      for (let q = -0.02; q < 1; q += 0.16) {
        const w = S * 0.1,
          h = S * R(0.2, 0.42),
          X = W * q;
        x.fillRect(X, hz * 1.06 - h, w, h);
        for (let n = 0; n < 4; n++)
          x.fillRect(X + (w / 4) * n + w * 0.04, hz * 1.06 - h - w * 0.13, w * 0.14, w * 0.14);
      }
      x.fillRect(0, hz * 1.06 - S * 0.14, W, S * 0.15);
    }
    [
      [1.05, 0.16],
      [1.2, 0.42],
      [1.42, 0.74],
    ].forEach(([y, m], n) => {
      x.fillStyle = mixc(mixc(a, b, 0.4 - n * 0.16), d, m * 0.8);
      x.beginPath();
      x.moveTo(0, hz * y);
      x.bezierCurveTo(W * 0.3, hz * (y - 0.14 + n * 0.05), W * 0.55, hz * (y + 0.16), W, hz * (y - 0.06));
      x.lineTo(W, H);
      x.lineTo(0, H);
      x.fill();
    });
    palm(W * 0.13, hz * 1.24, S * 0.42, near, 1);
    palm(W * 0.24, hz * 1.26, S * 0.3, near, -0.7);
    palm(W * 0.9, hz * 1.3, S * 0.5, near, -1);
  } else if (K === 'palm') {
    sun(sx, hz * 0.78, S * 0.17);
    water(hz, sx, mixc(a, b, 0.5), mixc(a, d, 0.55));
    town(hz, S * 0.13, mixc(a, d, 0.2), 0);
    x.fillStyle = mixc(a, d, 0.7);
    x.beginPath();
    x.moveTo(0, hz * 1.36);
    x.bezierCurveTo(W * 0.35, hz * 1.2, W * 0.6, hz * 1.52, W, hz * 1.34);
    x.lineTo(W, H);
    x.lineTo(0, H);
    x.fill();
    [
      [0.1, 1.42, 0.8, 0.9],
      [0.21, 1.38, 0.5, 0.5],
      [0.93, 1.42, 0.86, -0.9],
      [0.8, 1.44, 0.5, -0.5],
    ].forEach(q => palm(W * q[0], hz * q[1], S * q[2], mixc(a, d, 0.86), q[3]));
  } else if (K === 'mesa') {
    sun(sx, hz * 0.4, S * 0.08);
    poly(
      [
        [0, hz],
        [W * 0.02, hz * 0.86],
        [W * 0.14, hz * 0.62],
        [W * 0.18, hz * 0.52],
        [W * 0.5, hz * 0.5],
        [W * 0.78, hz * 0.52],
        [W * 0.82, hz * 0.6],
        [W * 0.92, hz * 0.8],
        [W, hz * 0.7],
        [W, hz],
      ],
      mixc(a, b, 0.15)
    );
    for (let n = 0; n < 24; n++) {
      const X = W * R(0.17, 0.8);
      x.fillStyle = rgba(d, R(0.08, 0.22));
      x.fillRect(X, hz * R(0.53, 0.6), S * R(0.006, 0.02), hz * R(0.16, 0.34));
    }
    town(hz * 1.05, S * 0.2, mixc(a, d, 0.5), 1);
    water(hz * 1.05, sx, mixc(a, b, 0.32), mixc(a, d, 0.8));
    sail(W * 0.3, hz * 1.28, S * 0.17);
  } else if (K === 'hills') {
    sun(sx, hz * 0.6, S * 0.1);
    [0.86, 1, 1.16, 1.38].forEach((y, n) => {
      const c = mixc(mixc(a, b, 0.42 - n * 0.14), d, n * 0.14);
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(0, hz * (y + 0.05 * Math.sin(n * 2)));
      x.bezierCurveTo(
        W * 0.3,
        hz * (y - 0.2 + (n % 2) * 0.24),
        W * 0.65,
        hz * (y + 0.14 - (n % 2) * 0.3),
        W,
        hz * (y - 0.02)
      );
      x.lineTo(W, H);
      x.lineTo(0, H);
      x.fill();
      x.fillStyle = mixc(c, d, 0.45);
      for (let q = 0; q < 12; q++) {
        const s = S * (0.012 + n * 0.007);
        x.beginPath();
        x.arc(R(0, 1) * W, hz * (y + 0.12) + R(0, 0.06) * H, s, 0, 7);
        x.fill();
      }
    });
  } else {
    // a harbour with a lighthouse
    sun(sx, hz * 0.62, S * 0.11);
    ridge(line(hz * 0.99, S * 0.14, 6), far, hz);
    water(hz, sx, mixc(a, b, 0.4), mixc(a, d, 0.72));
    town(hz, S * 0.12, mixc(a, b, 0.2), 0);
    const X = W * 0.8,
      Y = hz * 1.12,
      s = S * 0.62;
    poly(
      [
        [W * 0.58, hz * 1.22],
        [W * 0.7, hz * 1.1],
        [W, hz * 1.06],
        [W, hz * 1.3],
        [W * 0.64, hz * 1.28],
      ],
      near
    );
    poly(
      [
        [X - s * 0.09, Y],
        [X - s * 0.055, Y - s * 0.72],
        [X + s * 0.055, Y - s * 0.72],
        [X + s * 0.09, Y],
      ],
      '#FFFFFF'
    );
    poly(
      [
        [X - s * 0.078, Y - s * 0.24],
        [X - s * 0.066, Y - s * 0.46],
        [X + s * 0.066, Y - s * 0.46],
        [X + s * 0.078, Y - s * 0.24],
      ],
      a
    );
    x.fillStyle = near;
    x.fillRect(X - s * 0.075, Y - s * 0.75, s * 0.15, s * 0.035);
    x.fillStyle = b;
    x.fillRect(X - s * 0.04, Y - s * 0.84, s * 0.08, s * 0.09);
    poly(
      [
        [X - s * 0.06, Y - s * 0.84],
        [X, Y - s * 0.93],
        [X + s * 0.06, Y - s * 0.84],
      ],
      near
    );
    WL.glow(x, X, Y - s * 0.8, s * 0.3, b, 0.6);
    sail(W * 0.2, hz * 1.16, S * 0.13);
    sail(W * 0.42, hz * 1.36, S * 0.22);
  }
  // the bottom goes into the dark colour: names of the clubs stand there
  x.fillStyle = grad(H * 0.42, H, rgba(d, 0), rgba(d, 0.55), rgba(d, 0.94));
  x.fillRect(0, H * 0.42, W, H * 0.58);
  const L = Object.keys(PSA);
  if (L.length > 7) delete PSA[L[0]];
  return (PSA[key] = v);
}
function psMount() {
  document.querySelectorAll('canvas[data-ps]').forEach(c => {
    if (c._p) return;
    c._p = 1;
    const k = Math.min(window.devicePixelRatio || 1, 2) * (TBL() ? 1 : 0.85),
      q = psArt(
        +c.dataset.ps,
        Math.max(2, Math.round((c.clientWidth || 200) * k)),
        Math.max(2, Math.round((c.clientHeight || 300) * k))
      );
    c.width = q.width;
    c.height = q.height;
    c.getContext('2d').drawImage(q, 0, 0);
  });
}
{
  const f = mountTro;
  mountTro = () => {
    f();
    psMount();
  };
}

// ---------- screens ----------
const psDots = l =>
    `<span class="ps-d">${[0, 1, 2].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`,
  psHr = h => `${h} ${plural(h, 'час', 'часа', 'часов')} в пути`;
uReg('psi', () => {
  if (!psAsk()) return SCR.pst({});
  const T = G.pst,
    j = clamp(U.ps || 0, 0, 2),
    s = T.L[j],
    w = PSW[s.l];
  return uPage({
    t: TBL() ? 'Приглашение на предсезонный турнир' : 'Предсезонный турнир',
    k: 'psi',
    cls: 'ps-i',
    r: `<button class="u-bt w pri" data-a="psY">Принять</button>`,
    b: `<div class="ps-g">${T.L.map((o, n) => {
      const q = PSL[o.i];
      return `<button class="ps-c ${n === j ? 'on' : ''}" data-a="psP:${n}"><canvas class="ps-a" data-ps="${o.i}"></canvas><span class="ps-n"><b class="wd" style="${uFit(q.n.replace('Кубок ', ''), TN(12.6, 14.6), TN(1.05, 1.45))}"><i>Кубок</i>${q.n.replace('Кубок ', '')}</b><small>${q.p}, ${psHr(o.h)}</small></span><span class="ps-o">${o.c.map(c => `<span>${badge(C(c))}<span class="ell">${esc(cn(c))}</span><b>${Math.round(C(c).r)}</b></span>`).join('')}</span><span class="ps-f"><span><small>Победителю</small><b>${money(o.v)}</b></span><span><small>Нагрузка</small>${psDots(o.l)}</span></span></button>`;
    }).join(
      ''
    )}</div><p class="ps-x">${TBL() ? `Полуфинал 23 июля, финал 31 июля. Нагрузка ${w[0]}: после матча свежесть ниже на ${w[1]}, зато готовность выше на ${w[2]}.` : `23 и 31 июля. Нагрузка ${w[0]}: свежесть −${w[1]}, готовность +${w[2]} за матч.`}</p>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Без турнира', 'psR'],
    ],
  });
});
ACT.psP = n => {
  U.ps = +n;
  render();
};
ACT.psY = () => {
  const o = G.pst?.L[U.ps || 0];
  if (!o || !psYes(U.ps || 0)) return home();
  saveGame();
  NAV.pop();
  go('pst');
};
ACT.psR = () =>
  uSheet(
    'Отказаться от турниров?',
    [
      {
        n: 'Отказаться и отдохнуть',
        f: () => {
          if (!psNo()) return;
          saveGame();
          home();
          toast('Команда отдыхает: мораль игроков выше на 5');
        },
      },
      { n: 'Ещё подумаю', f: () => {} },
    ],
    'Матч 23 июля отменят. Останутся две товарищеские встречи: 15 и 31 июля.'
  );
// the bracket: two semi-finals, the cup between them, the final and the match for the third place
const psBox = (t, f, d, o = '') => {
  const u = G.u.club,
    c = f ? [f.h, f.a] : [null, null],
    w = f && f.s ? winnerOf(f) : null;
  return `<div class="ps-m ${o}"><small>${t}, ${fds(d)}</small>${c
    .map(
      (i, n) =>
        `<span class="${i === u ? 'me' : ''} ${w != null && w !== i ? 'out' : ''}">${i == null ? '<i class="ps-e"></i><span class="ell">Определится 23 июля</span>' : `${badge(C(i))}<span class="ell">${esc(cn(i))}</span><b>${f.s ? f.s[n] + (f.p ? `<em>${f.p[n]}</em>` : '') : ''}</b>`}</span>`
    )
    .join('')}</div>`;
};
uReg('pst', () => {
  const T = G.pst;
  if (psAsk()) return SCR.psi({});
  if (!T || T.i == null)
    return uPage({
      t: 'Предсезонный турнир',
      k: 'pst',
      cls: 'ps-t',
      b: `<div class="ps-no">${tro('PST', '', 'data-flat="1"')}<p>${psOn() && T.st === 'no' ? 'Этим летом команда отдыхает.' : 'Приглашения приходят в первых числах июля.'}</p></div>`,
    });
  const q = PSL[T.i],
    sf = T.sf.map(psF),
    d = [D(T.y, 7, 23), D(T.y, 7, 31)],
    old = T.y !== G.y, // the matches of the last summer are not kept
    me = T.pl ? T.pl.indexOf(T.u) : -1;
  return uPage({
    t: q.n,
    k: 'pst',
    cls: 'ps-t',
    r: `<span class="u-n">${q.p}, ${uSea(T.y)}</span>`,
    back: `<canvas class="ps-bk" data-ps="${T.i}"></canvas>`,
    b: old
      ? `<div class="ps-no">${tro('PST_' + T.i, '', 'data-flat="1"')}<p>${T.pl ? `Победитель: ${esc(cn(T.pl[0]))}` : ''}</p></div>`
      : `<div class="ps-b"><div class="ps-s">${psBox('Полуфинал', sf[0], d[0])}${psBox('Полуфинал', sf[1], d[0])}</div><div class="ps-q">${tro('PST_' + T.i, '', 'data-flat="1"')}<b class="wd">${T.pl ? esc(cn(T.pl[0])) : money(T.v)}</b><small>${T.pl ? 'победитель турнира' : 'победителю турнира'}</small></div><div class="ps-s">${psBox('Финал', psF(T.f), d[1], 'f')}${psBox('За 3-е место', psF(T.t), d[1])}</div></div><p class="ps-x">${
          me >= 0
            ? dot(`Ваш клуб занял ${me + 1}-е место, призовые ${money(T.v * PSP[me])}`)
            : dot(`Призовые: ${PSP.map((v, n) => `${n + 1}-е место ${money(T.v * v)}`).join(', ')}`)
        }</p>`,
  });
});
// the centre: the invitation stands where the next match usually is, and its picture is the first card
const PSE =
  '<svg class="ps-ev" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M20 6h24v4h7c0 9-4 14-10 15-2 4-4 6-7 7v5h6v5H24v-5h6v-5c-3-1-5-3-7-7-6-1-10-6-10-15h7zm-3 8c.6 3 2 5 4 6l-1-6zm30 0h-3l-1 6c2-1 3.400-3 4-6z"/><path fill="none" stroke="currentColor" stroke-width="3.400" stroke-linejoin="round" d="M11 30 4 36v22h56V36l-7-6M4 37l28 14 28-14"/></svg>';
function psCard() {
  const T = G.pst;
  return `<button class="u-cd ps-h" data-a="go:psi"><canvas class="ps-a" data-ps="${T.L[2].i}"></canvas><span class="ps-hc">${tro('PST', '', 'data-flat="1"')}</span><span class="ps-hb"><b class="wd" style="${uFit('Три приглашения', TN(13.6, 15.8), TN(1.2, 1.5))}">Три приглашения</b><small>${T.L.map(o => PSL[o.i].p).join(', ')}. ${dot('Призовые до ' + money(Math.max(...T.L.map(o => o.v))))}</small></span></button>`;
}
{
  const c = uCenL;
  uCenL = () => {
    const h = c();
    if (!psAsk()) return h;
    const n = G.pst.x - G.d,
      e = document.createElement('div');
    e.innerHTML = h;
    const a = e.querySelector('.u-nx'),
      b = e.querySelector('.u-bs');
    if (!a || !b) return h;
    while (a.nextElementSibling && a.nextElementSibling !== b) a.nextElementSibling.remove();
    a.textContent =
      n > 0 ? `Ответ ждут ещё ${n} ${plural(n, 'день', 'дня', 'дней')}` : 'Последний день для ответа';
    a.insertAdjacentHTML(
      'afterend',
      `<div class="ps-l">${PSE}<b class="wd">Приглашение на предсезонный турнир</b></div>`
    );
    // on a phone only two tasks fit under the invitation
    if (!TBL()) e.querySelectorAll('.u-tl .u-rw')[2]?.remove();
    if (!ADV.on)
      b.innerHTML = `<button class="u-bt w pri" data-a="go:psi">Выбрать турнир</button><button class="u-bt" data-a="adv">Продолжить</button>`;
    return e.innerHTML;
  };
  const u = uCards;
  uCards = () => (psAsk() ? [psCard(), ...u()] : u());
}
