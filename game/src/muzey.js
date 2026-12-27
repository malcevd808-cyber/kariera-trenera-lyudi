'use strict';
// ---------- the museum of the coach: the panorama of the owner, cups on the shelves, legends and records. Nothing new in the save ----------
// the last cup stands in the middle, the others on the boards of the shelves: place and size
const MZT = { m0: [0.5, 0.608] },
  MZZ = [8.4];
[0.488, 0.577].forEach(v =>
  [
    [0.372, 4.2],
    [0.628, 4.2],
    [0.401, 3],
    [0.599, 3],
    [0.337, 4.9],
    [0.663, 4.9],
    [0.293, 5.2],
    [0.707, 5.2],
  ].forEach(([u, z]) => {
    MZT['m' + MZZ.length] = [u, v];
    MZZ.push(z);
  })
);
KPX.muz = ['muzey', MZT];
// cups by kind, the newest first
const mzL = () => {
  const M = new Map();
  for (const x of (G.u.troph || []).slice().reverse()) M.set(x.k, [...(M.get(x.k) || []), x]);
  return [...M].map(([k, L]) => ({ k, L }));
};
// everything a player did for the club, seasons before and this one
function mzP() {
  const c = G.u.club,
    R = [];
  for (const p of G.pl) {
    if (!p) continue;
    const o = [0, 0, 0, 0];
    let b = [0, 0];
    for (const x of p.h || [])
      if (x.c === c) {
        o[0] += x.s[0];
        o[1] += x.s[1];
        o[2] += x.s[2];
        o[3]++;
        if (x.s[1] > b[0]) b = [x.s[1], x.y];
      }
    if (p.c === c && p.s[0]) {
      o[0] += p.s[0];
      o[1] += p.s[1];
      o[2] += p.s[2];
      o[3]++;
      if (p.s[1] > b[0]) b = [p.s[1], G.y];
    }
    if (o[0]) R.push({ p, o, b, v: o[0] + o[1] * 2.5 + o[2] * 1.5 });
  }
  return R;
}
const mzS = y => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
const MZ = {
  tr() {
    const L = mzL(),
      x = L[+(U.mzi || 0)];
    if (!x)
      return '<b class="wd">Полки ждут</b><p>Здесь встанет каждый кубок, который вы выиграете. Последний займёт место в центре зала.</p>';
    const n = x.L.length;
    return `<b class="wd">${kName(x.k)}</b><p>${n} ${plural(n, 'победа', 'победы', 'побед')}</p><div class="sc" data-k="mzt">${x.L.map(t => `<div class="mz-r"><span>${mzS(t.y)}</span><b class="ell">${esc(cn(t.c))}</b></div>`).join('')}</div>`;
  },
  le() {
    const L = mzP()
      .sort((a, b) => b.v - a.v)
      .slice(0, 10);
    return `<b class="wd">Легенды</b><p>Матчи и голы за клуб при вас</p><div class="sc" data-k="mzl">${
      L.map(
        (x, i) =>
          `<button class="mz-p" data-a="go:pl:${x.p.id}"><i>${i + 1}</i>${face(x.p)}<span><b class="ell">${esc(sn(x.p))}</b><small>${x.o[0]} ${plural(x.o[0], 'матч', 'матча', 'матчей')}, ${x.o[1]} ${plural(x.o[1], 'гол', 'гола', 'голов')}</small></span></button>`
      ).join('') || '<p>Первый матч сезона ещё впереди.</p>'
    }</div>`;
  },
  re() {
    const L = mzP(),
      top = f => L.slice().sort((a, b) => f(b) - f(a))[0],
      c = G.u.club,
      W = cFx(c)
        .filter(f => f.s && f.k !== 'FR')
        .map(f => ({ f, d: f.h === c ? f.s[0] - f.s[1] : f.s[1] - f.s[0] }))
        .sort((a, b) => b.d - a.d)[0],
      R = [];
    if (L.length) {
      const a = top(x => x.o[0]),
        g = top(x => x.o[1]),
        s = top(x => x.o[2]),
        b = top(x => x.b[0]);
      R.push(['Больше всех матчей', sn(a.p), a.o[0]]);
      if (g.o[1]) R.push(['Больше всех голов', sn(g.p), g.o[1]]);
      if (s.o[2]) R.push(['Больше всех передач', sn(s.p), s.o[2]]);
      if (b.b[0]) R.push([`Голы за сезон, ${mzS(b.b[1])}`, sn(b.p), b.b[0]]);
    }
    if (W && W.d > 0)
      R.push([
        'Крупная победа сезона',
        cn(W.f.h === c ? W.f.a : W.f.h),
        W.f.h === c ? W.f.s.slice(0, 2).join(':') : W.f.s.slice(0, 2).reverse().join(':'),
      ]);
    R.push(['Трофеи за карьеру', 'Все клубы', (G.u.troph || []).length]);
    return `<b class="wd">Рекорды</b><p>Всё, что случилось при вас</p><div class="sc" data-k="mzr">${R.map(x => `<div class="mz-r"><span><small>${x[0]}</small><b class="ell">${esc(x[1])}</b></span><b class="wd">${x[2]}</b></div>`).join('')}</div>`;
  },
};
USS.muz = 'club';
uReg(
  'muz',
  () => {
    const t = (U.mz = MZ[U.mz] ? U.mz : 'tr');
    return uPage({
      t: 'Музей',
      cls: 'kb-ba mz',
      tabs: [
        ['Трофеи', 'mzT:tr', t === 'tr'],
        ['Легенды', 'mzT:le', t === 'le'],
        ['Рекорды', 'mzT:re', t === 're'],
      ],
      back: `<div class="kb-pan" id="kbPan"><canvas></canvas>${mzL()
        .slice(0, MZZ.length)
        .map(
          (x, i) =>
            `<button class="kb-pin mz-c" style="--z:${MZZ[i]}rem" data-p="m${i}" data-a="mzI:${i}" aria-label="${kName(x.k)}">${tro(x.k, '', 'data-flat="1" data-still="1"')}</button>`
        )
        .join('')}</div>`,
      b: `<div class="kb-card mz-k">${MZ[t]()}</div>`,
      foot: [['B', 'Назад', 'back']],
    });
  },
  () => KPA.mount()
);
ACT.mzT = t => {
  U.mz = t;
  render();
};
ACT.mzI = i => {
  U.mz = 'tr';
  U.mzi = +i;
  $('.mz-k').innerHTML = MZ.tr();
  KPA.go = (MZT['m' + i][0] - 0.5) * 2 * Math.PI;
};

// ---------- the medical room on the panorama of the owner ----------
const MDT = { la: [0.5, 0.5], mas: [0.915, 0.6], mrt: [0.715, 0.4], cryo: [0.21, 0.4] };
KPX.mdp = ['med', MDT];
const mdHurt = () =>
  squad(G.u.club)
    .filter(p => p.inj && p.inj.u > G.d)
    .sort((a, b) => a.inj.u - b.inj.u);
function mdCard() {
  const k = (U.md = MDT[U.md] ? U.md : 'la'),
    s = kl();
  if (k === 'mrt' || k === 'cryo') {
    const q = KEQ[k],
      own = (s.eq || {})[k],
      w = (s.eo || []).find(x => x.k === k);
    return `<b class="wd">${q.n}</b><p>${q.s}</p>${own ? '<p class="g">Уже работает</p>' : w ? `<p>Привезут ${fd(w.u)}</p>` : `<div class="u-bs"><button class="u-bt w" data-a="tlEqI:${k}">Попросить, ${money(tlEqC(k))}</button></div>`}`;
  }
  if (k === 'mas') {
    const L = squad(G.u.club)
      .filter(p => !(p.inj && p.inj.u > G.d) && fitNow(p) < 96)
      .sort((a, b) => fitNow(a) - fitNow(b))
      .slice(0, 5);
    return `<b class="wd">Самые уставшие</b><p>${L.length ? 'Им сегодня нужен массаж и отдых' : 'Все свежие, массаж подождёт'}</p><div class="sc">${L.map(p => mdRow(p, `Свежесть ${Math.round(fitNow(p))}%`)).join('')}</div>`;
  }
  const L = mdHurt();
  return `<b class="wd">Лазарет</b><p>${L.length ? `Лечатся: ${L.length}` : 'Все здоровы, кушетки свободны'}</p><div class="sc">${L.map(p => mdRow(p, `До ${fd(p.inj.u)}, ${esc(p.inj.n.toLowerCase())}`)).join('')}</div>`;
}
const mdRow = (p, t) =>
  `<button class="mz-p" data-a="go:pl:${p.id}">${face(p)}<span><b class="ell">${esc(sn(p))}</b><small class="ell">${t}</small></span></button>`;
USS.mdp = 'club';
uReg(
  'mdp',
  () => {
    const card = mdCard(),
      n = mdHurt().length;
    return uPage({
      t: 'Медпункт',
      cls: 'kb-ba mdz',
      back: `<div class="kb-pan" id="kbPan"><canvas></canvas>${[
        ['la', 'Лазарет', n],
        ['mas', 'Массаж', ''],
        ['mrt', 'МРТ', ''],
        ['cryo', 'Криокамера', ''],
      ]
        .map(
          x =>
            `<button class="kb-pin ${x[0] === U.md ? 'on' : ''}" data-p="${x[0]}" data-a="mdP:${x[0]}"><span${x[2] === '' ? ' class="no"' : ''}>${x[2] !== '' ? `<b>${x[2]}</b>` : ''}${x[1]}</span></button>`
        )
        .join('')}</div>`,
      b: `<div class="kb-card mz-k">${card}</div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['X', 'Весь лазарет', 'go:med'],
      ],
    });
  },
  () => KPA.mount()
);
ACT.mdP = k => {
  U.md = k;
  $('.mz-k').innerHTML = mdCard();
  mountKl(); // the faces of the new list
  document.querySelectorAll('.kb-pin').forEach(e => e.classList.toggle('on', e.dataset.p === k));
  KPA.go = (MDT[k][0] - 0.5) * 2 * Math.PI;
};
