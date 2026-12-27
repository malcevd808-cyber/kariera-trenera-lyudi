'use strict';
// ---------- live days: the date rolls, the match of the day shows its score, events come as lines ----------
// The count itself is done by endDay() and stopWhy(), this file only shows it. Classes start with dy-
const DY = { ev: [], m: null, sc: 0, t: 0, d: 0, id: 0 };
// the most interesting match of the day: our league, Europe and big clubs of other leagues
function dyBest(day) {
  const k = uc().lg;
  let b = null,
    bv = 0;
  for (const f of fxOn(day)) {
    if (!f.s || isFr(f.k)) continue;
    const r = (C(f.h).r + C(f.a).r) / 2,
      own = f.k === k;
    if (!own && !(EUR[f.k] && r > 74) && r < 83) continue;
    const v =
      r +
      (own ? 12 : 0) +
      (EUR[f.k] ? 8 : 0) +
      (f.ko || f.r === 'F' ? 6 : 0) +
      (isDrb(f) ? 9 : 0) +
      Math.min(4, f.s[0] + f.s[1]);
    if (v > bv) {
      bv = v;
      b = f;
    }
  }
  return b;
}
const DYI = {
  'Врач команды': 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  'Предложение по игроку':
    'M4 7h13l-3-3 1.500-1.500L21 8l-5.500 5.500L14 12l3-3H4zM20 17H7l3 3-1.500 1.500L3 16l5.500-5.500L10 12l-3 3h13z',
  'Новости трансферов':
    'M4 7h13l-3-3 1.500-1.500L21 8l-5.500 5.500L14 12l3-3H4zM20 17H7l3 3-1.500 1.500L3 16l5.500-5.500L10 12l-3 3h13z',
  'Спортивный директор':
    'M4 7h13l-3-3 1.500-1.500L21 8l-5.500 5.500L14 12l3-3H4zM20 17H7l3 3-1.500 1.500L3 16l5.500-5.500L10 12l-3 3h13z',
  'Президент клуба':
    'M12 3l2.700 5.600 6.100.8-4.500 4.300 1.100 6.100L12 16.900 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.8z',
  'Награды лиги':
    'M7 4h10v2h3c0 4-1.600 6-4 6.500A5 5 0 0 1 13 15v3h3v2H8v-2h3v-3a5 5 0 0 1-3-2.500C5.600 12 4 10 4 6h3z',
  'Финансовый директор':
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 14h-2v-1.500c-1.500-.3-2.500-1.300-2.600-2.800h1.800c.1.800.8 1.300 1.900 1.300 1 0 1.700-.4 1.700-1.100 0-.7-.5-1-1.900-1.300-2-.4-3.200-1.100-3.200-2.800 0-1.400 1-2.400 2.500-2.700V5h2v1.200c1.400.3 2.300 1.300 2.400 2.600h-1.800c-.1-.7-.7-1.200-1.700-1.200s-1.500.4-1.500 1.100c0 .6.500.9 1.900 1.200 2.100.4 3.200 1.200 3.200 2.900 0 1.500-1 2.500-2.700 2.700z',
  '': 'M3 6h18v12H3zm2 2v.500l7 4.500 7-4.500V8zm0 3v5h14v-5l-7 4.500z',
};
const dyI = f =>
  `<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${DYI[f] || DYI['']}"/></svg>`;
// what the day has brought: letters first, then what the league talks about
function dyNote(b, fb) {
  const L = [],
    tr = (G.feed || []).some(o => o.id > fb && o.k === 'trn');
  for (const m of G.inbox) {
    if (m.id <= b) break;
    // the feed tells about the same move in its own words
    if (tr && m.f === 'Новости трансферов') continue;
    L.unshift({ i: dyI(m.f), t: m.t });
  }
  for (const o of (G.feed || []).slice().reverse())
    if (o.id > fb && ['trn', 'trf', 'top', 'ups', 'sack'].includes(o.k)) L.push({ i: fdWho(o).i, t: o.t });
  for (const x of L.slice(-3)) DY.ev.unshift({ ...x, id: ++DY.id });
  DY.ev.length = Math.min(DY.ev.length, TN(1, 3));
  return L.length;
}
const dyDate = an =>
  `<div class="u-dy dy-d ${an ? 'go' : ''}"><span class="wd">${uDay(G.d - 1)}</span><h1 class="wd" style="${uFit(uDay(G.d), uCw(), TN(1.5, 1.75))}">${uDay(G.d)}</h1><span class="wd">${uDay(G.d + 1)}</span></div>`;
function dyMatch() {
  const f = DY.m,
    c = uc(),
    n = nextFx(c.i, G.d);
  if (f)
    return `<div class="dy-m ${DY.sc ? 'sc' : ''}"><small>${kName(f.k)}${rName(f) ? ', ' + rName(f) : ''}</small><div>${badge(C(f.h))}<b class="wd">${DY.sc ? f.s.join(':') : '<i></i>'}</b>${badge(C(f.a))}</div><div class="n"><span class="ell">${esc(cn(f.h))}</span><span class="ell">${esc(cn(f.a))}</span></div></div>`;
  if (!n) return '<div class="dy-m q"></div>';
  return `<div class="dy-m q"><small>${kName(n.k)}, ${n.d === G.d ? 'сегодня' : n.d === G.d + 1 ? 'завтра' : `через ${n.d - G.d} ${plural(n.d - G.d, 'день', 'дня', 'дней')}`}</small><div>${badge(C(n.h))}${badge(C(n.a))}<span><b class="ell">${esc(cn(n.h))}</b><b class="ell">${esc(cn(n.a))}</b></span></div></div>`;
}
const dyEv = nw =>
  DY.ev
    .map((x, i) => `<div class="${i < nw ? 'nw' : ''}">${x.i}<span class="ell">${esc(x.t)}</span></div>`)
    .join('');
// the left column while the days run
const dyL = () =>
  `${dyDate(0)}<div id="dyM">${dyMatch()}</div><div class="u-bs"><button class="u-bt w pri" data-a="advStop">Остановить расчёт</button></div><div class="dy-e" id="dyE">${dyEv(0)}</div>`;
function dyPut(id, h) {
  const e = $(id);
  if (e) e.innerHTML = h;
}
// the newest post comes in from the right
function dyCard() {
  const o = (G.feed || []).find(o => o.k !== 'tow'),
    g = $('.u-pg'),
    e = g && g.firstElementChild;
  if (!o || !e || +e.dataset.fd === o.id) return;
  if (g.scrollLeft > 4) {
    g.scrollLeft = 0;
  }
  e.insertAdjacentHTML('beforebegin', fdCard(o));
  const n = e.previousElementSibling;
  e.remove();
  n.classList.add('dy-c');
  fdHero(n);
  mountKl();
  mountTro();
}
{
  const cen = uCenL;
  uCenL = () => (ADV.on ? dyL() : cen());
  const lv = uLive;
  uLive = c => {
    if (!ADV.on || !uNew(c) || c.s !== 'hub' || c.a.t !== 'main' || !$('#dyM')) return lv(c);
    const L = $('.u-cen .u-lf'),
      d = L.querySelector('.dy-d');
    if (DY.d !== G.d) {
      DY.d = G.d;
      d.outerHTML = dyDate(1);
    }
    dyPut('#dyM', dyMatch());
    dyPut('#dyE', dyEv(DY.nw || 0));
    DY.nw = 0;
    dyCard();
    // numbers in the header
    const h = uHubH('main');
    $('.u-tb')
      .querySelectorAll('button')
      .forEach((b, i) => {
        const n = h.tabs[i][3];
        let s = b.querySelector('sup');
        if (!n) return s && s.remove();
        if (!s) b.appendChild((s = document.createElement('sup')));
        s.textContent = n > 99 ? 99 : n;
      });
    $('.u-mn b').textContent = money(uc().tb);
    return true;
  };
  const old = advLoop;
  advLoop = () => {
    if (!SET.nv) return old();
    if (!ADV.on || !G) return;
    const b = G.mid,
      fb = G.fdi || 0,
      day = G.d,
      t0 = performance.now(),
      tk = ++DY.t,
      next = ms => setTimeout(() => tk === DY.t && advLoop(), Math.max(16, ms - (performance.now() - t0)));
    endDay();
    if (stopWhy(b)) {
      ADV.on = false;
      if (cur().s === 'hub') render();
      saveGame();
      return;
    }
    DY.nw = dyNote(b, fb);
    DY.m = dyBest(day);
    DY.sc = 0;
    const seen = cur().s === 'hub' && cur().a.t === 'main';
    if (cur().s === 'hub') render();
    if (!seen) return next(150);
    if (!DY.m) return next(DY.nw ? 380 : 230);
    setTimeout(() => {
      if (tk !== DY.t || !ADV.on || !DY.m) return;
      DY.sc = 1;
      dyPut('#dyM', dyMatch());
    }, 330);
    next(DY.nw ? 1050 : 850);
  };
  ACT.adv = () => {
    if (ADV.on) return;
    ADV.on = true;
    Object.assign(DY, { ev: [], m: null, sc: 0, d: G.d });
    render();
    setTimeout(advLoop, 30);
  };
  ACT.advStop = () => {
    ADV.on = false;
    DY.t++;
    render();
  };
}
// ---------- our match counted by the assistant: crests, a pause, the score ----------
let DYT = 0;
ACT.simM = () =>
  ask('Рассчитать матч?', 'Матч сыграет ассистент, вы сразу увидите итог.', 'Рассчитать', () => {
    const f = userFx();
    fixTac();
    const r = quickSim(f);
    applyResult(f, r);
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: SET.nv ? 'dym' : 'post', a: { f: f.id, r } },
    ];
    render();
    endDayRest();
  });
ACT.dyN = () => {
  clearTimeout(DYT);
  const c = cur();
  if (c.s !== 'dym') return;
  NAV[NAV.length - 1] = { s: 'post', a: { f: c.a.f, r: c.a.r } };
  render();
};
Object.assign(USS, { dym: 'comp' });
UN.add('dym');
SCR.dym = a => {
  const f = G.fx[a.f],
    s = uComp(f.k === 'FR' ? uc().lg : f.k),
    sd = i => {
      const c = C(i ? f.a : f.h),
        L = a.r.ev
          .filter(e => e.t === 'g' && (e.og ? 1 - e.i : e.i) === i && P(e.p))
          .sort((x, y) => x.m - y.m)
          .slice(0, 6);
      return `<div class="dy-t">${badge(c)}<b class="wd" style="${uFit(cn(c), TN(12, 16), TN(1.1, 1.6))}">${esc(cn(c))}</b><p>${L.map(e => `${esc(sn(P(e.p)))} ${e.m}′`).join('<br>')}</p></div>`;
    };
  return uFull(
    'dy-f',
    `<div class="dy-k"><b class="wd">${kName(f.k)}</b><span>${rName(f) || ''}</span></div>${sd(0)}<div class="dy-s wd"><span>${f.s[0]}</span><i>:</i><span>${f.s[1]}</span>${f.p ? `<small>по пенальти ${f.p[0]}:${f.p[1]}</small>` : ''}</div>${sd(1)}`,
    s
  );
};
SCR.dym.after = a => {
  if (a.go) return;
  a.go = 1;
  setTimeout(() => cur().a === a && $('.dy-f')?.classList.add('go'), 850);
  clearTimeout(DYT);
  DYT = setTimeout(() => cur().a === a && ACT.dyN(), 3400);
};
document.addEventListener('pointerup', () => {
  if (cur().s !== 'dym') return;
  // the first tap opens the score, the second one goes on
  const e = $('.dy-f');
  if (e && !e.classList.contains('go')) e.classList.add('go');
  else if (e) ACT.dyN();
});
