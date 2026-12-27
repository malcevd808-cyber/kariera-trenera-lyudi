'use strict';
// ---------- the new look: team tab, tactics, training, academy, infirmary ----------

// ---------- pitch and players on it: thin light lines on the colour of the section ----------
const UPIT = (() => {
  const L = (...p) => {
      let d = '';
      for (let i = 0; i < p.length - 1; i++)
        for (let k = i ? 1 : 0; k <= 8; k++) {
          const u = p[i][0] + ((p[i + 1][0] - p[i][0]) * k) / 8,
            t = p[i][1] + ((p[i + 1][1] - p[i][1]) * k) / 8;
          d += (d ? 'L' : 'M') + pjx(u, t).toFixed(2) + ' ' + pjy(t).toFixed(2);
        }
      return d;
    },
    A = (cu, ct, ru, rt, a, b) => {
      let d = '';
      for (let k = 0; k <= 40; k++) {
        const q = a + ((b - a) * k) / 40,
          t = ct + rt * Math.sin(q);
        d += (k ? 'L' : 'M') + pjx(cu + ru * Math.cos(q), t).toFixed(2) + ' ' + pjy(t).toFixed(2);
      }
      return d;
    },
    m = 0.012,
    n = 0.01;
  let s = '';
  for (let i = 0; i < 12; i += 2)
    s += `<path d="M${pjx(0, i / 12)} ${pjy(i / 12)}H${pjx(1, i / 12)}L${pjx(1, (i + 1) / 12)} ${pjy((i + 1) / 12)}H${pjx(0, (i + 1) / 12)}Z"/>`;
  return `<svg class="u-pi2" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100 14 0H86L100 100Z" fill="#000" opacity=".22"/><g fill="#fff" opacity=".045">${s}</g><g fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.300">${[
    L([m, n], [1 - m, n], [1 - m, 1 - n], [m, 1 - n], [m, n]),
    L([m, 0.5], [1 - m, 0.5]),
    A(0.5, 0.5, 0.135, 0.087, 0, 6.2832),
    L([0.2, n], [0.2, 0.17], [0.8, 0.17], [0.8, n]),
    L([0.2, 1 - n], [0.2, 0.83], [0.8, 0.83], [0.8, 1 - n]),
    L([0.365, n], [0.365, 0.07], [0.635, 0.07], [0.635, n]),
    L([0.365, 1 - n], [0.365, 0.93], [0.635, 0.93], [0.635, 1 - n]),
    A(0.5, 0.11, 0.135, 0.087, 0.76, 2.38),
    A(0.5, 0.89, 0.135, 0.087, 3.9, 5.52),
  ]
    .map(d => `<path vector-effect="non-scaling-stroke" d="${d}"/>`)
    .join('')}</g></svg>`;
})();
// what a player can do in this place today
const uNow = (p, pen) => Math.round(p.o - (pen || 0) + (TX && TX.m ? 0 : dynD(p)));
const uEn = v => (v >= 68 ? '' : v >= 45 ? 'warn' : 'bad');
// one player on the pitch: place, head, rating, energy, name
function uPp(p, o) {
  const n = sn(p),
    e = o.e;
  return `<button class="u-pp ${o.on ? 'on' : ''}" style="${o.st}" data-a="${o.a}"><span class="u-ph1"><i class="${o.pen > 6 ? 'bad' : o.pen > 2 ? 'warn' : ''}">${PN[o.pos]}</i><img class="fc" alt="" ${bustLazy(p, 's', { c: uc(), w: 92, kw: 260, k: o.pos === 'GK' ? GKK(uc()) : o.ks })}><b>${uNow(p, o.pen)}</b></span><span class="u-pe ${uEn(e)}"><i style="transform:scaleX(${e / 100})"></i></span><span class="u-pn wd" style="${uFit(n, TN(4.4, 5) - (o.cap ? 0.9 : 0), TN(0.58, 0.6))}">${o.cap ? '<u>К</u>' : ''}${esc(n)}</span></button>`;
}
const uMinF = f =>
  `<svg class="u-mf" viewBox="0 0 60 44" aria-hidden="true"><path d="M1 1H59V43H1ZM18 1V9H42V1M18 43V35H42V43M1 22H59" fill="none" stroke="currentColor" stroke-opacity=".34" stroke-width=".8"/>${FORM[
    f
  ]
    .map(
      s =>
        `<circle cx="${(30 + (s[2] - 0.5) * 52).toFixed(1)}" cy="${(40 - s[1] * 44).toFixed(1)}" r="2.3" fill="currentColor"/>`
    )
    .join('')}</svg>`;

// ---------- tactics. The same body is shown in the pause of a match, there TX.m is the match ----------
const UIN = [
  ['mnt', 'Настрой', ['Оборона', 'Осторожно', 'Баланс', 'Атака', 'Штурм']],
  ['prs', 'Прессинг', ['Низкий', 'Средний', 'Высокий']],
  ['lin', 'Линия обороны', ['Глубокая', 'Средняя', 'Высокая']],
  ['tmp', 'Темп', ['Спокойный', 'Обычный', 'Быстрый']],
  ['wid', 'Ширина атаки', ['Узко', 'Обычно', 'Широко']],
  ['pas', 'Передачи', ['Короткие', 'Разные', 'Длинные']],
];
const URO = [
  ['cap', 'Капитан', p => `рейтинг ${p.o}`],
  ['pen', 'Пенальти', p => `удар ${p.at[1]}`],
  ['fk', 'Штрафные', p => `удар ${p.at[1]}, пас ${p.at[2]}`],
  ['cor', 'Угловые', p => `пас ${p.at[2]}, техника ${p.at[3]}`],
];
const uTxE = id => {
  const a = TX.m && TX.m.ag.find(x => x.id === id);
  return Math.round(a ? a.en : fitNow(P(id)));
};
// the player whose numbers are on the right: the chosen one or the captain
function uTxP() {
  const t = TX.t,
    s = TX.sel,
    id = s ? (s[0] === 'x' ? t.xi[+s.slice(1)] : +s.slice(1)) : null;
  return P(id ?? t.cap ?? t._cap ?? t.xi.find(x => x != null));
}
function uTxC(p) {
  const e = uTxE(p.id),
    nm = p.pos[0] === 'GK' ? GKS : ATS;
  return `<div class="u-cd1">${uId(p, {
    d: TX.m ? 0 : dynD(p),
    w: TN(13.4, 12.6),
    s: `${uAge(p)}, ${HTN(p)} см${p.e & 16 ? '' : ', ' + FTN[p.ft].toLowerCase() + (p.ft === 'B' ? ' ноги' : ' нога')}`,
  })}<div class="u-6">${p.at.map((v, i) => `<span><b>${v}</b><small>${nm[i]}</small></span>`).join('')}</div><div class="u-b3">${uBar('Свежесть', e)}${uBar('Готовность', p.shp ?? 70)}${uBar('Мораль', p.mor)}</div></div>`;
}
function uTxL() {
  const t = TX.t,
    m = TX.m,
    rest = m
      ? []
      : uc()
          .sq.map(P)
          .filter(p => !t.xi.includes(p.id) && !t.sub.includes(p.id))
          .sort((a, b) => b.o - a.o)
          .map(p => p.id),
    w = TN(18.4, 18.3) - TN(12.4, 11.2),
    row = (id, k) => {
      const p = P(id),
        us = m && m.used.has(id),
        off = us || (!m && !avail(p));
      return `<button class="u-rw ${TX.sel === k + id ? 'on' : ''} ${off ? 'off' : ''}" ${off ? 'disabled' : ''} data-a="txT:${k}${id}"><span>${PN[p.pos[0]]}</span>${face(p)}<span class="u-nm">${uNm(sn(p), w, us ? '<small>уже выходил</small>' : m ? '' : uNote(p, w))}</span><span class="c"><b>${uNow(p)}</b></span><span class="c">${uLow(uTxE(id), 68, 45)}</span></button>`;
    },
    in_ = [
      ...t.sub.map(i => row(i, 'b')),
      ...(rest.length ? ['<p class="u-gh">Вне заявки</p>', ...rest.map(i => row(i, 'r'))] : []),
    ];
  return `<div class="u-rh"><span></span><span></span><span>${m ? `Осталось замен: ${m.subsLeft[TX.i]}` : 'Запасные'}</span><span class="c">Рейт.</span><span class="c">Свеж.</span></div><div class="sc u-sl" data-k="txb">${uRows(in_)}</div>`;
}
function uTacB() {
  const t = TX.t,
    m = TX.m,
    k = uc(),
    ks = m ? MV.v.k[TX.i] : kitOf(k),
    cap = t.cap ?? t._cap,
    f = FORM[t.f];
  const pit = `<div class="u-pit">${UPIT}${f
    .map((s, i) => {
      const id = t.xi[i],
        p = id != null ? P(id) : null,
        y = ppY(s[1]),
        q = PRT + ((1 - PRT) * y) / 100,
        st = `left:${(50 + (s[2] - 0.5) * 97 * q).toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${Math.round(y)}`,
        on = TX.sel === 'x' + i;
      return p
        ? uPp(p, {
            a: 'txT:x' + i,
            pos: s[0],
            pen: posPen(p, s[0]),
            e: uTxE(id),
            ks,
            cap: id === cap,
            st,
            on,
          })
        : `<button class="u-pp ${on ? 'on' : ''}" style="${st}" data-a="txT:x${i}"><span class="u-ph1"><i>${PN[s[0]]}</i></span><span class="u-pn wd" style="font-size:.6rem">пусто</span></button>`;
    })
    .join('')}</div>`;
  let b;
  if (TX.tab === 'form')
    b = `<div class="sc" data-k="txform"><div class="u-fg">${FKEYS.map(x => `<button class="${x === t.f ? 'on' : ''}" data-a="txF:${x}">${uMinF(x)}<b>${x}</b></button>`).join('')}</div></div>`;
  else if (TX.tab === 'ins')
    b = `<div class="sc u-ins" data-k="txins">${UIN.map(
      ([k, n, L]) =>
        `<div><span class="m">${n}</span>${uSeg(
          L.map((x, i) => [i + 1, x]),
          'txI:' + k,
          t[k]
        )}</div>`
    ).join('')}</div>`;
  else if (TX.tab === 'role') {
    const on = t.xi.filter(x => x != null).map(P);
    b = `<div class="sc u-ros" data-k="txrole">${URO.map(([k, n, g]) => {
      const p = P(t[k] ?? t['_' + k]);
      U.sl['r' + k] = {
        t: n,
        v: t[k] ?? '',
        L: () => [
          ['', 'Автоматически'],
          ...on
            .slice()
            .sort((a, b) => b.o - a.o)
            .map(q => [q.id, `${esc(sn(q))}, ${PN[q.pos[0]]}`, g(q)]),
        ],
        f: v => ACT.txR(k, v),
      };
      return `<button data-a="uSl:r${k}">${p ? face(p) : '<span></span>'}<span><small>${n}</small><b class="ell">${p ? esc(sn(p)) : '–'}</b><small>${t[k] == null ? 'автоматически' : ''}${p ? (t[k] == null ? ', ' : '') + g(p) : ''}</small></span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.500 6 6l4.500-4.500" fill="none" stroke="currentColor" stroke-width="1.800"/></svg></button>`;
    }).join('')}</div>`;
  } else b = uTxC(uTxP()) + uTxL();
  return `${pit}<div class="u-tx t-${TX.tab}">${b}</div>`;
}
uReg(
  'tac',
  () => {
    if (!TX || TX.m) txOpen();
    return uPage({
      t: 'Тактика',
      cls: 'u-tac',
      tabs: TXT.map(([k, n]) => [n, 'txTab:' + k, TX.tab === k]),
      r: `<span class="u-n">${TX.tab === 'sub' ? (TX.sel ? 'Теперь того, на кого поменять' : TBL() ? 'Выберите игрока, затем замену' : '') : `${TX.t.f}, ${MNT[TX.t.mnt - 1].toLowerCase()}`}</span>`,
      b: uTacB(),
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Лучший состав', 'txAuto'],
        ['X', 'Весь состав', 'go:squad'],
        TX.tab === 'sub' && ['', 'Профиль', 'uTxP'],
      ],
    });
  },
  () => uMvAll()
);
ACT.uTxP = () => go('pl', { id: uTxP().id });
{
  const o = ACT.txTab;
  ACT.txTab = k => {
    if (!TX.m)
      uDir(
        TXT.map(x => x[0]),
        TX.tab,
        k
      );
    o(k);
  };
}

// ---------- training ----------
const UTN = [
  ['Лёгкая', 'Силы возвращаются быстрее, готовность и рост ниже, травм меньше.'],
  ['Обычная', 'Поровну восстановления и развития.'],
  ['Высокая', 'Рост быстрее, готовность держится, но игроки устают и чаще травмируются.'],
];
const uFocL = p => (p.pos[0] === 'GK' ? ['Равномерно', ...GKN] : FOC),
  uFocN = p => uFocL(p)[G.u.foc[p.id] || 0],
  uRtL = p => POS.filter(x => x !== 'GK' && !p.pos.includes(x) && posPen(p, x) <= 11);
const uWeeks = n => `${n} ${plural(n, 'неделю', 'недели', 'недель')}`;
const TRS = { s: 'g', r: 0 };
const TRF = {
  g: (a, b) => b.pt - b.o - (a.pt - a.o) || b.o - a.o,
  pos: (a, b) => POS.indexOf(a.pos[0]) - POS.indexOf(b.pos[0]) || b.o - a.o,
  a: (a, b) => b.b - a.b,
  o: (a, b) => b.o - a.o,
  p: (a, b) => b.pt - a.pt,
  f: (a, b) => (G.u.foc[b.id] || 0) - (G.u.foc[a.id] || 0) || b.o - a.o,
};
function uTrnS(p) {
  const gk = p.pos[0] === 'GK',
    i = p.id;
  return `${uId(p, { d: dynD(p), s: `${uAge(p)}, ${potTxt(p).toLowerCase()}` })}<div class="u-dd">${uSel(
    'trF',
    'Упор',
    G.u.foc[i] || 0,
    () => uFocL(p).map((x, n) => [n, x, n ? p.at[n - 1] : '']),
    v => {
      ACT.trF(i, v);
      render();
    }
  )}${
    gk
      ? '<p class="u-l3"><span>Новая позиция</span><b>только ворота</b></p>'
      : p.rt
        ? `<p class="u-l3"><span>Учит ${PF[p.rt.pos].toLowerCase()}</span><b>ещё ${uWeeks(p.rt.w)}</b></p>`
        : uSel(
            'trP',
            'Новая позиция',
            '',
            () => [
              ['', 'Не учить'],
              ...uRtL(p).map(x => [x, PF[x], uWeeks(4 + Math.round(posPen(p, x) * 0.9))]),
            ],
            v => ACT.trP(i, v),
            { n: 'нет' }
          )
  }${TBL() ? `<div class="u-b2">${uBar('Готовность', p.shp ?? 70)}${uBar('Свежесть', fitNow(p))}</div>` : ''}</div>`;
}
const uTrnA = uLink('trn', id => uTrnS(P(id)));
uReg(
  'train',
  () => {
    const u = G.u,
      L = uc().sq.map(P).sort(TRF[TRS.s]),
      o = {
        lead: [
          [TN(2.3, 2.3), p => `<span>${PN[p.pos[0]]}</span>`],
          [2.3, p => face(p)],
        ],
        c: [
          ['a', 'Возр.', p => ageOf(p, G.d), TN(2.6, 2.5)],
          ['o', 'Рейт.', p => `<b>${p.o}</b>`, TN(2.7, 2.6)],
          ['p', 'Пот.', p => `<span class="${p.pt - p.o >= 2 ? '' : 'm'}">${p.pt}</span>`, TN(2.5, 2.5)],
          [
            'f',
            'Упор',
            p => `<span class="${u.foc[p.id] ? '' : 'm'}">${uFocN(p)}</span>`,
            TN(5.6, 5.2),
            'c e',
          ],
        ],
      };
    if (TRS.r) L.reverse();
    uKeep('trn', L);
    const w = uNw(o);
    o.nm = [
      'Игрок',
      p => uNm(sn(p), w, p.rt ? `<small class="ell">учит ${PN[p.rt.pos]}, ${p.rt.w} нед.</small>` : ''),
    ];
    return uPage({
      t: 'Тренировки',
      cls: 'u-sq u-trn',
      r: `<span class="u-n">Нагрузка</span>${uSeg(
        UTN.map((x, i) => [i, x[0]]),
        'trI',
        u.train
      )}`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `<div class="u-lw"><p class="u-nt">${UTN[u.train][1]}</p>${uTab({ ...o, k: 'trn', sk: 'trn' + TRS.s + TRS.r, L, s: TRS.s, r: TRS.r, a: 'uTrS' })}</div><div class="u-sd" id="uSd">${L.length ? uTrnS(P(U.sel.trn)) : ''}</div>`,
      foot: [
        ['A', 'Действия', 'uActs'],
        ['B', 'Назад', 'back'],
        ['Y', 'Профиль', 'uPl'],
      ],
    });
  },
  uTrnA
);
ACT.uTrS = k => {
  TRS.r = TRS.s === k && !TRS.r ? 1 : 0;
  TRS.s = k;
  U.sel.trn = null;
  render();
};

// ---------- infirmary: who cannot play, then who is close to it ----------
const uMis = p => {
  let n = 0;
  if (inj(p))
    for (let d = G.d; d < p.inj.u; d++) if (fxOn(d).some(f => !f.s && (f.h === p.c || f.a === p.c))) n++;
  return inj(p) ? n : p.ban || 0;
};
const uMedN = p =>
  inj(p) ? p.inj.n[0].toUpperCase() + p.inj.n.slice(1) : p.ban ? 'Дисквалификация' : 'Устал';
const uDaysN = p =>
  inj(p) ? uDays(p.inj.u - G.d) : p.ban ? `${p.ban} ${plural(p.ban, 'матч', 'матча', 'матчей')}` : '';
function uMedS(p) {
  const n = uMis(p),
    t = !inj(p) && !p.ban;
  return `${uId(p, { s: `<span class="${t ? 'warn' : 'bad'}">${esc(uMedN(p))}</span>` })}<div class="u-dd">${
    t
      ? `<div class="u-b3">${uBar('Свежесть', fitNow(p))}${uBar('Готовность', p.shp ?? 70)}</div><p class="m">${TN('Дайте отдых.', 'Дайте отдохнуть матч: усталые игроки чаще получают травмы.')}</p>`
      : uF3([
          inj(p) ? ['Вернётся', fd(p.inj.u)] : ['Пропустит матчей', p.ban],
          inj(p) && ['Осталось', uDaysN(p)],
          inj(p) && ['Пропустит матчей', n],
        ])
  }</div>`;
}
const uMedA = uLink('med', id => uMedS(P(id)));
uReg(
  'med',
  () => {
    const all = uc().sq.map(P),
      L = [
        ...all.filter(p => inj(p)).sort((a, b) => a.inj.u - b.inj.u),
        ...all.filter(p => !inj(p) && p.ban),
        ...all.filter(p => avail(p) && fitNow(p) < 60).sort((a, b) => fitNow(a) - fitNow(b)),
      ],
      out = L.filter(p => !avail(p)).length,
      o = {
        lead: [
          [2.3, p => `<span>${PN[p.pos[0]]}</span>`],
          [2.3, p => face(p)],
        ],
        c: [
          ['', 'Рейт.', p => `<b>${p.o}</b>`, 2.6],
          [
            '',
            'Когда вернётся',
            p => (inj(p) ? fd(p.inj.u) : p.ban ? 'через ' + uDaysN(p) : `свежесть ${Math.round(fitNow(p))}`),
            TN(7.4, 7.2),
            'c e',
          ],
        ],
      };
    uKeep('med', L);
    const w = uNw(o);
    o.nm = [
      'Игрок',
      p => uNm(sn(p), w, `<small class="ell ${avail(p) ? 'warn' : 'bad'}">${esc(uMedN(p))}</small>`),
    ];
    return uPage({
      t: 'Лазарет',
      cls: 'u-sq u-med',
      r: `<span class="u-n">${out ? `Не могут играть: ${out}` : 'Все здоровы'}</span>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'med', L, e: 'Все здоровы и готовы играть.' })}<div class="u-sd" id="uSd">${L.length ? uMedS(P(U.sel.med)) : ''}</div>`,
      foot: [['B', 'Назад', 'back'], ['X', 'Тренировки', 'go:train'], L.length && ['Y', 'Профиль', 'uPl']],
    });
  },
  uMedA
);

// ---------- academy ----------
const UAT = [
  ['ac', 'Воспитанники'],
  ['pr', 'На просмотре'],
  ['sc', 'Скауты'],
];
const uAcT = () => U.ac || 'ac',
  uYL = () => (uAcT() === 'pr' ? G.u.prosp : G.u.acad),
  uY = i => uYL().find(y => y.id === i),
  uYr = y => ((G.d - y.b) / 365.25).toFixed(1).replace('.', ','),
  uCei = y => `${Math.max(y.o, y.pt - y.er)}–${Math.min(95, y.pt + Math.round(y.er / 2))}`,
  uYk = y => Math.round((y.o * 900 + Math.max(0, y.pt - 70) * 9000) / 1e3) * 1e3,
  // a youth player has no club yet, but he already trains in our kit
  uYp = y => (y ? { ...y, c: uc().i } : null);
let uAcS = y => {
  const ac = uAcT() === 'ac';
  return `<div class="u-id">${uDm(y.o)}<div><b class="u-ps">${y.pos.map(x => PN[x]).join(' · ')}</b><div class="wd" style="${uFit(y.n, uIw(), TN(1.15, 1.6))}">${esc(y.n)}</div><span class="m ell">${uYr(y)}, ${natN(y.nat)}</span></div></div><div class="u-dd">${
    TBL()
      ? uF3([
          [
            'Может прибавить',
            `+${Math.max(0, y.pt - y.er - y.o)}–${Math.min(95, y.pt + Math.round(y.er / 2)) - y.o}`,
          ],
          ac ? ['Место на поле', PF[y.pos[0]].toLowerCase()] : ['Подъёмные', money(uYk(y))],
        ])
      : `<p class="m">Потолок ${uCei(y)}${ac ? '' : `, подъёмные ${money(uYk(y))}`}</p>`
  }<div class="u-pr">${TBL() ? `<span><small>Потолок</small><b class="wd">${uCei(y)}</b></span>` : ''}${
    ac
      ? `<button class="u-bt w" data-a="acP:${y.id}">В основу</button><button class="u-bt bad" data-a="acX:${y.id}">Отчислить</button>`
      : `<button class="u-bt w" data-a="prS:${y.id}">Подписать</button>`
  }</div></div>`;
};
const uAcA = uLink(
  'ac',
  id => uAcS(uY(id)),
  id => uYp(uY(id))
);
U.open.ac = () => {};
U.act.ac = () => {
  const y = uY(U.sel.ac);
  if (!y) return;
  uSheet(
    esc(y.n),
    uAcT() === 'ac'
      ? [
          { n: 'Перевести в основу', f: () => ACT.acP(y.id) },
          { n: 'Отчислить', bad: 1, f: () => ACT.acX(y.id) },
        ]
      : [{ n: 'Подписать в академию', f: () => ACT.prS(y.id) }],
    `Потолок ${uCei(y)}`
  );
};
// three places for scouts
function uScs() {
  const u = G.u;
  return `<div class="u-scs">${[0, 1, 2]
    .map(i => {
      const s = u.scouts[i];
      if (!s)
        return `<div class="no"><div><b class="wd">Место свободно</b><p class="m">Скаут ищет молодых игроков. Отчёты приходят в начале и середине месяца.</p></div>${i === u.scouts.length ? '<button class="u-bt" data-a="scH">Нанять скаута</button>' : ''}</div>`;
      return `<div><div><span class="u-lv"><b class="wd">${s.l}</b><small>уровень<br>из 5</small></span><b class="wd nm" style="${uFit(s.n, TN(12.4, 13.4), TN(0.95, 1.1))}">${esc(s.n)}</b>${
        s.r
          ? `<p>${REG[s.r]}</p><p class="m">Вернётся ${fd(s.u)}, через ${uDays(s.u - G.d)}</p>`
          : '<p>Свободен</p><p class="m">Отправьте его в регион на 3, 6 или 9 месяцев.</p>'
      }</div>${s.r ? `<button class="u-bt" data-a="scB:${i}">Отозвать</button>` : `<button class="u-bt w" data-a="uScG:${i}">Отправить</button>`}</div>`;
    })
    .join('')}</div>`;
}
uReg(
  'acad',
  () => {
    const u = G.u,
      t = uAcT(),
      L = uYL()
        .slice()
        .sort((a, b) => b.pt - a.pt),
      fr = u.scouts.filter(s => !s.r).length,
      o = {
        lead: [
          [TN(2.3, 2.3), y => `<span>${PN[y.pos[0]]}</span>`],
          [2.3, y => face(uYp(y))],
        ],
        c: [
          ['', t === 'pr' ? 'Возр.' : 'Возраст', uYr, t === 'pr' ? 2.6 : TN(3.4, 3.2)],
          ['', t === 'pr' ? 'Рейт.' : 'Рейтинг', y => `<b>${y.o}</b>`, t === 'pr' ? 2.6 : TN(3.4, 3.2)],
          ['', 'Потолок', uCei, TN(3.8, 3.6)],
          ...(t === 'pr' ? [['', 'Решить до', y => fds(y.x), TN(3.9, 3.8)]] : []),
        ],
      };
    const h = {
      t: 'Академия',
      tabs: UAT.map(([k, n]) => [n, 'uAcT:' + k, k === t, k === 'pr' ? u.prosp.length : k === 'sc' ? fr : 0]),
      r: `<span class="u-n">${t === 'ac' ? `${u.acad.length} из 16` : t === 'pr' ? 'Решение за 45 дней' : `Бюджет ${money(uc().tb)}`}</span>`,
    };
    if (t === 'sc') return uPage({ ...h, cls: 'u-acs', b: uScs() });
    uKeep('ac', L);
    const w = uNw(o);
    o.nm = ['Игрок', y => uNm(y.n, w, `<small class="ell">${natN(y.nat)}</small>`)];
    return uPage({
      ...h,
      cls: 'u-sq u-aca',
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({
        ...o,
        k: 'ac',
        sk: 'ac' + t,
        L,
        e:
          t === 'ac'
            ? 'Пока никого нет. Подпишите игроков с просмотра.'
            : 'На просмотре никого нет. Отправьте скаута в регион.',
      })}<div class="u-sd" id="uSd">${L.length ? uAcS(uY(U.sel.ac)) : ''}</div>`,
    });
  },
  () => {
    if (uAcT() !== 'sc') uAcA();
  }
);
ACT.uAcT = t => {
  uDir(
    UAT.map(x => x[0]),
    uAcT(),
    t
  );
  U.ac = t;
  U.sel.ac = null;
  render();
};
// where to go, then for how long
ACT.uScG = i => {
  const s = G.u.scouts[+i];
  uSheet(
    'Куда отправить',
    Object.entries(REG).map(([k, n]) => ({
      n,
      f: () =>
        uSheet(
          n,
          [3, 6, 9].map(m => ({
            n: `${m} ${plural(m, 'месяц', 'месяца', 'месяцев')}`,
            s: money(scoutCost(s.l, m)),
            f: () => scSend(+i, k, m),
          })),
          esc(s.n)
        ),
    })),
    esc(s.n)
  );
};

// ---------- hub: team ----------
UHT.team = () => {
  fixTac();
  const c = uc(),
    pl = c.sq.map(P),
    t = G.u.tac,
    u = G.u,
    on = t.xi.filter(x => x != null).map(P),
    ij = pl.filter(p => !avail(p)),
    best = pl.slice().sort((a, b) => b.o - a.o),
    ac = u.acad.slice().sort((a, b) => b.pt - a.pt),
    R = v => Math.round(v);
  return `<div class="u-big" data-hero="${best[0].id}"><span class="u-hr"></span><button class="u-bh pri" data-a="go:squad"><b class="wd">Состав</b><span>${pl.length} ${plural(pl.length, 'игрок', 'игрока', 'игроков')}, средний возраст ${uR1(avg(pl, p => ageOf(p, G.d)))}</span></button><div class="u-bf"><span class="m">Самые сильные</span>${best
    .slice(0, 3)
    .map(
      p =>
        `<button data-a="go:pl:${p.id}"><b>${p.o}</b><span class="ell">${esc(sn(p))}</span><i>${PN[p.pos[0]]}</i><em>${uAge(p)}</em></button>`
    )
    .join('')}</div></div><div class="u-tcs">${[
    uTc('go:tac', t.f, 'Тактика', `${MNT[t.mnt - 1]}, капитан ${esc(sn(P(t.cap ?? t._cap)))}`, {
      i: `<span class="u-tv">${uMinF(t.f)}</span>`,
      t: t.f,
    }),
    uTc(
      'go:train',
      R(avg(on, fitNow)),
      'Тренировки',
      `Свежесть старта. Готовность ${R(avg(on, p => p.shp ?? 70))}, мораль ${R(avg(on, p => p.mor))}, нагрузка ${['лёгкая', 'обычная', 'высокая'][u.train]}`
    ),
    uTc(
      'go:acad',
      u.acad.length,
      'Академия',
      ac.length
        ? ac
            .slice(0, 2)
            .map(y => `${esc(y.n)}, ${y.o}`)
            .join('; ') + (u.prosp.length ? `; на просмотре ${u.prosp.length}` : '')
        : 'Отправьте скаута в поездку'
    ),
    uTc(
      'go:med',
      ij.length,
      'Лазарет',
      ij.length
        ? ij
            .slice(0, 3)
            .map(p => esc(sn(p)) + (inj(p) ? ` до ${fds(p.inj.u)}` : ', бан'))
            .join('; ')
        : 'Все игроки здоровы'
    ),
  ].join('')}</div>`;
};
