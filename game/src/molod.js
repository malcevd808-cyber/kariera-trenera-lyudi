'use strict';
// ---------- a young player: his last matches, moments on a small pitch, the report of the scout ----------
// Nothing about the matches is saved: they are counted from the number of the boy and of the week, so they are the same every time.
// y.vs: day of the last visit to his match (the report becomes more exact), y.vn: how many visits
const YMS = [
    'Север',
    'Звезда',
    'Заря',
    'Порт',
    'Спартак',
    'Молния',
    'Старт',
    'Восход',
    'Арсенал',
    'Река',
    'Олимп',
    'Квартал',
  ],
  // moments by line: [kind, what happened, weight, change of the mark]
  YMK = {
    GK: [
      ['save', 'тащит мяч из угла', 5, 0.35],
      ['save', 'спасает команду в ближнем бою', 4, 0.4],
      ['high', 'уверенно снимает навес', 3, 0.15],
      ['miss', 'ошибается на выходе', 2, -0.6],
    ],
    1: [
      ['tkl', 'чисто отбирает мяч', 5, 0.2],
      ['cut', 'читает передачу и перехватывает', 5, 0.25],
      ['long', 'отдаёт точный длинный пас', 3, 0.2],
      ['lose', 'проигрывает единоборство', 3, -0.35],
      ['goal', 'забивает после углового', 1, 1],
    ],
    2: [
      ['key', 'отдаёт пас вразрез', 4, 0.3],
      ['drib', 'уходит от двоих', 3, 0.3],
      ['long', 'переводит игру на другой фланг', 3, 0.15],
      ['shot', 'бьёт издали, вратарь спасает', 3, 0.1],
      ['ast', 'отдаёт голевую передачу', 2, 0.8],
      ['goal', 'забивает ударом из-за штрафной', 1.4, 1],
      ['lose', 'теряет мяч в центре', 2.4, -0.35],
    ],
    3: [
      ['goal', 'забивает из штрафной', 3, 1],
      ['drib', 'обыгрывает защитника на скорости', 4, 0.3],
      ['shot', 'бьёт, вратарь отбивает', 4, 0.1],
      ['ast', 'отдаёт голевую передачу', 2, 0.8],
      ['key', 'скидывает мяч под удар', 2, 0.25],
      ['wide', 'не попадает в пустой угол', 2.4, -0.35],
    ],
  },
  YMT = [
    'слушает тренера с первого раза',
    'тренируется больше всех',
    'спокоен в любой ситуации',
    'лидер среди ровесников',
    'обижается на замены',
    'любит играть красиво',
    'не боится сильных соперников',
    'пока быстро устаёт',
  ],
  YMG = [
    ['скорость', 'удар', 'пас', 'техника', 'оборона', 'сила'],
    ['прыжок', 'ловля', 'ввод мяча', 'реакция', 'скорость', 'выбор места'],
  ];
const ymAt = y => y.at || mkAttrs(y.o, y.pos[0], y.sd || y.id, uAge0(y)),
  uAge0 = y => (G.d - y.b) / 365.25,
  ymMine = y => G.u.acad.includes(y),
  ymGet = id => [...G.u.prosp, ...G.u.acad].find(y => y.id === +id);
// two best sides and the weakest one
function ymSide(y) {
  const a = ymAt(y),
    n = YMG[y.pos[0] === 'GK' ? 0 + 1 : 0],
    b = AB[y.pos[0]],
    L = a.map((v, i) => [v - y.o - b[i] * 0.6, n[i], v]).sort((p, q) => q[0] - p[0]);
  return { up: [L[0][1], L[1][1]], dn: L[5][1] };
}
const ymWord = y => {
  const s = ymSide(y);
  return `${PF[y.pos[0]].toLowerCase()}, ${uYr(y)}, сильные стороны: ${s.up.join(' и ')}`;
};
function ymTeam(y) {
  if (ymMine(y)) return `${cn(uc())} U-19`;
  return `«${YMS[hash('т' + y.id) % YMS.length]}» U-17`;
}
// a match of week w
function ymGame(y, w) {
  const r = seeded(hash(y.id + '|' + w)),
    d = w * 7 + 2, // Saturday
    age = uAge0(y) - (G.d - d) / 365.25,
    g = PG[y.pos[0]],
    K = YMK[g === 0 || y.pos[0] === 'GK' ? 'GK' : g],
    q = clamp((y.pt - 74) / 16, -0.6, 1.2) * 0.7 + clamp((y.o - 58) / 12, -0.8, 1) * 0.5,
    n = 3 + (r() < 0.45 ? 1 : 0),
    E = [],
    ours = ymMine(y),
    near = G.clubs.filter(c => LG[c.lg] && c.i !== G.u.club && (ours ? c.lg === uc().lg : c.dn === y.nat));
  let mk = 6.1 + q + (r() - 0.5) * 0.7,
    used = {};
  for (let i = 0; i < n; i++) {
    let T = K.map(k => k[2] * (k[3] < 0 ? 1.1 - q * 0.6 : 1 + q * 0.4) * (used[k[1]] ? 0.05 : 1)),
      z = r() * sum(T),
      k = 0;
    while (k < K.length - 1 && (z -= T[k]) > 0) k++;
    used[K[k][1]] = 1;
    mk += K[k][3];
    E.push({ k: K[k][0], t: K[k][1], m: 4 + Math.floor((i + r()) * (84 / n)), s: Math.floor(r() * 1e6) });
  }
  const go = E.filter(e => e.k === 'goal').length,
    as = E.filter(e => e.k === 'ast').length,
    a = go + as + Math.floor(r() * 2.2),
    b = Math.floor(r() * 3 + (E.some(e => e.k === 'miss' || e.k === 'lose') ? 0.6 : 0)),
    o =
      near.length > 3
        ? `${cn(near[Math.floor(r() * near.length)])} ${ours ? 'U-19' : 'U-17'}`
        : `«${YMS[(hash('т' + y.id) + 1 + Math.floor(r() * 10)) % YMS.length]}» U-17`;
  return {
    w,
    d,
    o,
    h: r() < 0.5,
    s: [a, b],
    go,
    as,
    mk: clamp(mk + (a > b ? 0.15 : a < b ? -0.15 : 0), 4.8, 9.8),
    E,
    min: r() < 0.8 ? 90 : 60 + Math.floor(r() * 28),
    age,
  };
}
const ymWeek = () => Math.floor((G.d - 3) / 7),
  ymL = y => [0, 1, 2, 3, 4].map(i => ymGame(y, ymWeek() - i));
const ymC = v => (v >= 7.5 ? 'hi' : v >= 6.5 ? 'ok' : 'lo'),
  ymF = v => v.toFixed(1).replace('.', ',');

// ---------- the moment on the pitch: a scheme with the way of the ball ----------
// everything in shares of the pitch, he attacks to the right
function ymPlan(e, pos) {
  const r = seeded(e.s),
    J = (a, b) => a + r() * (b - a),
    y0 = pos[0] === 'L' ? J(0.12, 0.3) : pos[0] === 'R' ? J(0.7, 0.88) : J(0.35, 0.65),
    S = { me: [], ball: [], sh: null, end: '' }; // points [t, x, y]
  const mv = (t, x, y) => S.me.push([t, x, y]),
    bl = (t, x, y) => S.ball.push([t, x, y]);
  if (e.k === 'goal' || e.k === 'shot' || e.k === 'wide') {
    const x1 = J(0.8, 0.88),
      y1 = J(0.36, 0.64),
      gy = e.k === 'wide' ? (r() < 0.5 ? 0.41 : 0.59) : J(0.46, 0.54);
    (mv(0, 0.58, y0), mv(1.5, 0.72, lerp(y0, y1, 0.6)), mv(2.3, x1, y1), mv(4, x1 + 0.03, y1));
    (bl(0, 0.44, 1 - y0),
      bl(1.3, 0.72, lerp(y0, y1, 0.6)),
      bl(2.3, x1 + 0.012, y1),
      bl(2.8, e.k === 'shot' ? 0.975 : 0.998, gy),
      bl(4, e.k === 'shot' ? 0.9 : 1.0, e.k === 'shot' ? gy + 0.2 : gy));
    S.end = e.k === 'goal' ? 'Гол!' : e.k === 'shot' ? 'Сейв' : 'Мимо';
  } else if (e.k === 'ast' || e.k === 'key') {
    const y2 = J(0.4, 0.6);
    (mv(0, 0.5, y0), mv(1.6, 0.68, y0), mv(4, 0.76, lerp(y0, 0.5, 0.3)));
    (bl(0, 0.512, y0),
      bl(1.6, 0.692, y0),
      bl(2.4, 0.87, y2),
      bl(3, e.k === 'ast' ? 0.998 : 0.975, J(0.47, 0.53)),
      bl(4, e.k === 'ast' ? 1 : 0.92, e.k === 'ast' ? 0.5 : 0.7));
    S.sh = [
      [0, 0.62, y2 + 0.1],
      [2.4, 0.86, y2],
      [4, 0.88, y2],
    ];
    S.end = e.k === 'ast' ? 'Голевой пас' : 'Острый пас';
  } else if (e.k === 'drib') {
    (mv(0, 0.46, y0),
      mv(1, 0.58, y0),
      mv(1.6, 0.64, y0 + (y0 > 0.5 ? -0.12 : 0.12)),
      mv(2.4, 0.74, y0),
      mv(4, 0.84, lerp(y0, 0.5, 0.25)));
    for (const p of S.me) bl(p[0], p[1] + 0.012, p[2]);
    S.end = 'Обыграл';
  } else if (e.k === 'long') {
    (mv(0, 0.3, y0), mv(1.4, 0.38, y0), mv(4, 0.44, y0));
    (bl(0, 0.312, y0), bl(1.4, 0.392, y0), bl(2.8, 0.74, 1 - y0), bl(4, 0.8, 1 - y0));
    S.sh = [
      [0, 0.6, 1 - y0],
      [2.8, 0.74, 1 - y0],
      [4, 0.79, 1 - y0],
    ];
    S.end = 'Точный пас';
  } else if (e.k === 'save' || e.k === 'high' || e.k === 'miss') {
    const gy = J(0.44, 0.56),
      a = J(0.25, 0.75);
    (mv(0, 0.03, 0.5),
      mv(1.9, e.k === 'save' ? 0.025 : 0.07, 0.5),
      mv(2.4, e.k === 'save' ? 0.02 : 0.09, gy),
      mv(4, 0.04, gy));
    (bl(0, 0.34, a),
      bl(1.7, e.k === 'save' ? 0.17 : 0.2, e.k === 'save' ? 0.5 : a > 0.5 ? 0.9 : 0.1),
      bl(2.4, e.k === 'miss' ? 0.08 : 0.028, gy),
      bl(4, e.k === 'miss' ? 0 : e.k === 'save' ? 0.12 : 0.05, e.k === 'save' ? gy + 0.25 : gy));
    S.end = e.k === 'save' ? 'Сейв' : e.k === 'high' ? 'Поймал' : 'Ошибка';
  } else {
    // defence: the ball comes to him
    const x1 = J(0.22, 0.34),
      ok = e.k !== 'lose';
    (mv(0, x1 - 0.08, 0.5), mv(1.7, x1, y0), mv(4, ok ? x1 + 0.16 : x1 - 0.03, y0));
    (bl(0, x1 + 0.3, y0 + 0.06), bl(1.7, x1 + 0.012, y0), bl(4, ok ? x1 + 0.172 : 0.06, ok ? y0 : 0.5));
    S.end = e.k === 'cut' ? 'Перехват' : e.k === 'tkl' ? 'Отбор' : 'Потеря';
  }
  // the others keep to their places and move a little with the ball
  S.a = [...Array(7)].map((_, i) => [
    0.3 + (i % 3) * 0.2 + J(-0.04, 0.04),
    0.12 + ((i * 0.31) % 0.8) + J(-0.03, 0.03),
  ]);
  S.b = [...Array(8)].map((_, i) => [
    0.5 + (i % 4) * 0.12 + J(-0.03, 0.03),
    0.14 + ((i * 0.27) % 0.76) + J(-0.03, 0.03),
  ]);
  S.b.push([0.975, 0.5]);
  S.a.push([0.03, 0.5]);
  if (pos === 'GK') S.a.pop();
  return S;
}
const ymPt = (L, t) => {
  let i = 0;
  while (i < L.length - 1 && L[i + 1][0] <= t) i++;
  const a = L[i],
    b = L[i + 1] || a,
    u = b === a ? 0 : (t - a[0]) / (b[0] - a[0]),
    k = u * u * (3 - 2 * u);
  return [lerp(a[1], b[1], lerp(u, k, 0.5)), lerp(a[2], b[2], lerp(u, k, 0.5))];
};
const YV = { raf: 0, i: 0, g: 0, t: 0, y: null };
function ymDraw(cv, y, e, t) {
  const c = cv.getContext('2d'),
    W = cv.width,
    H = cv.height,
    S = (e.S = e.S || ymPlan(e, y.pos[0])),
    m = H * 0.05,
    // a little perspective: the far side is narrower
    P2 = (x, y) => {
      const k = 0.82 + 0.18 * y;
      return [W / 2 + (x - 0.5) * (W - 2 * m) * k, m + (H - 2 * m) * (y * 0.86 + 0.07 + 0.07 * y * y), k];
    },
    ln = (...L) => {
      c.beginPath();
      L.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P2(...p).slice(0, 2)));
      c.stroke();
    };
  c.clearRect(0, 0, W, H);
  // grass
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#2f7a3b' : '#2a7036';
    c.beginPath();
    for (const [x, q] of [
      [i / 12, 0],
      [(i + 1) / 12, 0],
      [(i + 1) / 12, 1],
      [i / 12, 1],
    ])
      c.lineTo(...P2(x, q).slice(0, 2));
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineWidth = H / 190;
  ln([0, 0], [1, 0], [1, 1], [0, 1], [0, 0]);
  ln([0.5, 0], [0.5, 1]);
  for (const s of [0, 1]) {
    const X = v => (s ? 1 - v : v);
    ln([X(0), 0.2], [X(0.157), 0.2], [X(0.157), 0.8], [X(0), 0.8]);
    ln([X(0), 0.365], [X(0.052), 0.365], [X(0.052), 0.635], [X(0), 0.635]);
    c.save();
    c.lineWidth = H / 80;
    c.strokeStyle = '#fff';
    ln([X(0), 0.446], [X(0), 0.554]);
    c.restore();
  }
  c.beginPath();
  for (let i = 0; i <= 40; i++)
    c.lineTo(
      ...P2(0.5 + Math.cos((i / 20) * Math.PI) * 0.087, 0.5 + Math.sin((i / 20) * Math.PI) * 0.135).slice(
        0,
        2
      )
    );
  c.stroke();
  const [bx, by] = ymPt(S.ball, t),
    me = ymPt(S.me, t),
    R = H * 0.021,
    dot = (x, q, f, r = 1, st) => {
      const [X, Y, k] = P2(x, q),
        z = R * r * k;
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.beginPath();
      c.ellipse(X, Y + z * 0.75, z, z * 0.42, 0, 0, 7);
      c.fill();
      c.fillStyle = f;
      c.beginPath();
      c.arc(X, Y - z * 0.35, z, 0, 7);
      c.fill();
      if (st) {
        c.strokeStyle = st;
        c.lineWidth = H / 130;
        c.stroke();
      }
      return [X, Y, z];
    };
  // the way of the ball
  c.strokeStyle = 'rgba(255,255,255,.55)';
  c.lineWidth = H / 110;
  c.setLineDash([H / 46, H / 60]);
  c.beginPath();
  for (let u = Math.max(0, t - 1.6); u <= t; u += 0.05) c.lineTo(...P2(...ymPt(S.ball, u)).slice(0, 2));
  c.stroke();
  c.setLineDash([]);
  const L = [];
  S.a.forEach(([x, q], i) =>
    L.push([q, x + (bx - 0.5) * 0.24 + Math.sin(t * 1.3 + i) * 0.006, q + (by - q) * 0.1, '#7fb2ff'])
  );
  S.b.forEach(([x, q], i) => {
    const g = i === S.b.length - 1;
    L.push([
      q,
      g ? x : x + (bx - 0.6) * 0.26,
      g ? lerp(0.5, by, 0.18) : q + (by - q) * 0.16 + Math.cos(t * 1.5 + i) * 0.006,
      g ? '#ffb347' : '#e5484d',
    ]);
  });
  if (S.sh) {
    const s = ymPt(S.sh, t);
    L.push([s[1], s[0], s[1], '#7fb2ff']);
  }
  L.sort((a, b) => a[0] - b[0]).forEach(x => dot(clamp(x[1], 0.01, 0.99), clamp(x[2], 0.02, 0.98), x[3]));
  const [X, Y, z] = dot(me[0], me[1], '#fff36b', 1.35, '#111');
  dot(bx, by, '#fff', 0.5, '#111');
  c.font = `700 ${H * 0.05}px sans-serif`;
  c.textAlign = 'center';
  c.fillStyle = '#fff36b';
  c.strokeStyle = 'rgba(0,0,0,.65)';
  c.lineWidth = H / 90;
  const nm = y.n.split(' ').slice(-1)[0];
  c.strokeText(nm, X, Y - z * 2);
  c.fillText(nm, X, Y - z * 2);
  if (t > 2.7) {
    c.globalAlpha = clamp((t - 2.7) * 4, 0, 1);
    c.font = `800 ${H * 0.11}px sans-serif`;
    c.fillStyle = '#fff';
    c.strokeText(S.end, W / 2, H * 0.24);
    c.fillText(S.end, W / 2, H * 0.24);
    c.globalAlpha = 1;
  }
}
function ymRun() {
  cancelAnimationFrame(YV.raf);
  const cv = $('#yvc');
  if (!cv || !YV.y) return;
  const b = cv.getBoundingClientRect(),
    k = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(b.width * k);
  cv.height = Math.round(b.height * k);
  const M = ymL(YV.y)[YV.g];
  let last = 0;
  YV.t = 0;
  const f = n => {
    if (!cv.isConnected) return;
    YV.raf = requestAnimationFrame(f);
    YV.t += last ? Math.min(0.05, (n - last) / 1000) : 0;
    last = n;
    ymDraw(cv, YV.y, M.E[YV.i], Math.min(4, YV.t));
    if (YV.t > 4.9) {
      YV.i = (YV.i + 1) % M.E.length;
      YV.t = 0;
      ymMark();
    }
  };
  YV.raf = requestAnimationFrame(f);
}
const ymMark = () =>
  document.querySelectorAll('.yv-e button').forEach((e, i) => e.classList.toggle('on', i === YV.i));
ACT.yv = id => {
  U.close && U.close();
  YV.g = YV.i = 0;
  go('yv', { id: +id });
};
ACT.yvG = g => {
  YV.g = +g;
  YV.i = 0;
  render();
};
ACT.yvM = i => {
  YV.i = +i;
  YV.t = 0;
  ymMark();
};
const ymTrip = () => Math.max(3e3, Math.round((uc().tb * 0.0004) / 1e3) * 1e3 || 3e3);
// a visit to his match: the report becomes more exact
ACT.yvS = id => {
  const y = ymGet(id),
    k = Math.min(4e4, ymTrip());
  if (!y) return;
  if (y.vs && G.d - y.vs < 14) return toast(`Следующий матч можно посмотреть ${fd(y.vs + 14)}.`);
  if (uc().tb < k) return toast('Не хватает бюджета.');
  ask(
    'Поехать на матч?',
    `Поездка стоит ${money(k)}. Вы увидите ${esc(y.n)} своими глазами, и оценка потолка станет точнее.`,
    'Поехать',
    () => {
      uc().tb -= k;
      fin('youth', -k);
      y.vs = G.d;
      y.vn = (y.vn || 0) + 1;
      y.er = Math.max(1, y.er - 2);
      toast(`Оценка точнее: потолок ${uCei(y)}`);
      render();
    }
  );
};
USS.yv = 'team';
uReg(
  'yv',
  a => {
    const y = ymGet(a.id);
    if (!y)
      return uPage({ t: 'Отчёт скаута', b: '<p class="u-em">Этого игрока больше нет на просмотре.</p>' });
    const L = ymL(y),
      M = L[YV.g],
      s = ymSide(y),
      A = ymAt(y),
      mine = ymMine(y),
      nm = y.pos[0] === 'GK' ? GKN : ATN,
      c = uc(),
      rk = c.sq.map(P).filter(p => p.pos.includes(y.pos[0]) && p.o > y.o).length + 1,
      top = Math.min(95, y.pt + Math.round(y.er / 2)),
      low = Math.max(y.o, y.pt - y.er),
      v =
        low >= c.r + 2
          ? 'Подписывайте сразу: может вырасти сильнее нынешней основы.'
          : top >= c.r - 1
            ? 'Может дорасти до основы. Стоит взять и подождать.'
            : top >= c.r - 6
              ? 'Скорее игрок запаса. Решать вам.'
              : 'Для нашего уровня, вероятно, слабоват.',
      go_ = sum(L, x => x.go),
      as = sum(L, x => x.as);
    YV.y = y;
    return uPage({
      t: 'Отчёт скаута',
      cls: 'yv',
      r: `<span class="u-n">${mine ? 'Академия' : `Решить до ${fds(y.x)}`}</span>`,
      b: `<div class="yv-l"><div class="yv-i">${face(uYp(y), 'm')}<div><b class="u-ps">${y.pos.map(x => PN[x]).join(' · ')}</b><b class="wd" style="${uFit(y.n, TN(9.5, 11.5), TN(1.1, 1.45))}">${esc(y.n)}</b><span class="m ell">${uYr(y)}, ${natN(y.nat)}</span></div></div><div class="yv-n"><span><b class="wd">${y.o}</b>сейчас</span><span><b class="wd">${uCei(y)}</b>потолок</span><span><b class="wd">${rk}</b>на позиции у нас</span></div><div class="sc" data-k="yvl"><p>${v}</p><p class="m">Сильные стороны: ${s.up.join(', ')}. Слабая: ${s.dn}. По характеру ${YMT[hash('х' + y.id) % YMT.length]}.</p><div class="yv-a">${A.map((q, i) => `<div><span>${nm[i]}</span><i><u style="width:${clamp(q, 5, 99)}%"></u></i><b>${y.er > 3 ? '≈' : ''}${Math.round(q)}</b></div>`).join('')}</div>${y.vn ? `<p class="m">Вы видели его вживую: ${y.vn} ${plural(y.vn, 'раз', 'раза', 'раз')}.</p>` : ''}</div></div><div class="yv-r"><div class="yv-g">${L.map((x, i) => `<button class="${i === YV.g ? 'on' : ''}" data-a="yvG:${i}"><small>${fds(x.d)}</small><b class="${ymC(x.mk)}">${ymF(x.mk)}</b><small>${x.s[0]}:${x.s[1]}</small></button>`).join('')}<p><b>${ymF(avg(L, x => x.mk))}</b><small>средняя</small></p>${go_ + as ? `<p><b>${go_}+${as}</b><small>голы, пасы</small></p>` : ''}</div><div class="yv-t"><b class="ell">${esc(ymTeam(y))} – ${esc(M.o)} <em>${M.s[0]}:${M.s[1]}</em></b><small>${M.min} мин${M.go ? `, голы ${M.go}` : ''}${M.as ? `, передачи ${M.as}` : ''}</small></div><canvas id="yvc"></canvas><div class="yv-e">${M.E.map((e, i) => `<button class="${i === YV.i ? 'on' : ''}" data-a="yvM:${i}"><b>${e.m}'</b><span>${e.t[0].toUpperCase() + e.t.slice(1)}</span></button>`).join('')}</div></div>`,
      foot: mine
        ? [
            ['B', 'Назад', 'back'],
            ['A', 'В основу', 'acP:' + y.id],
            ['', 'Поехать на матч', 'yvS:' + y.id],
          ]
        : [
            ['B', 'Назад', 'back'],
            ['A', `Подписать, ${money(uYk(y))}`, 'prS:' + y.id],
            ['', 'Поехать на матч', 'yvS:' + y.id],
          ],
    });
  },
  () => ymRun()
);
// from the list: the second tap opens the report
{
  const s = uAcS;
  uAcS = y =>
    y
      ? s(y).replace(
          /(<div class="u-pr">)/,
          `<button class="u-bt yv-b" data-a="yv:${y.id}">${uSv('<path d="M8 5.500v13l10.500-6.500Z"/>')}Последние матчи и отчёт</button>$1`
        )
      : '';
  U.act.ac = () => U.sel.ac && ACT.yv(U.sel.ac);
}
