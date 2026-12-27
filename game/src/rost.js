'use strict';
// ---------- growth that is seen: a line of the rating in the profile and once a month those who have grown.
// G.u.gr = { player: [[day, rating], …] }, G.u.gw = { d, up: [[player, +n]], dn } waits to be shown. Old saves simply have none ----------
{
  const g0 = grow;
  grow = function (p) {
    const o = p.o;
    g0(p);
    if (G && G.u && p.c === G.u.club && p.o !== o) gwPut(p, o);
  };
}
function gwPut(p, o) {
  const g = (G.u.gr = G.u.gr || {}),
    L = (g[p.id] = g[p.id] || [[G.d - 14, o]]);
  L.push([G.d, p.o]);
  if (L.length > 40) L.splice(1, 1);
  // only our players are kept
  if (Object.keys(g).length > 45) for (const i in g) if (!P(+i) || P(+i).c !== G.u.club) delete g[i];
}
// called once a month before the list of changes is cleared
function gwMonth(m) {
  const L = Object.keys(m)
      .map(i => [+i, m[i]])
      .filter(([i]) => P(i) && P(i).c === G.u.club),
    up = L.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || P(b[0]).o - P(a[0]).o);
  if (up.length) G.u.gw = { d: G.d, up: up.slice(0, 12), dn: L.filter(x => x[1] < 0).slice(0, 6) };
}
function gwLine(p) {
  const L = ((G.u.gr || {})[p.id] || []).slice(-14),
    a = L.length ? L : [[G.d - 60, p.o]],
    pts = [...a, [G.d, p.o]],
    d0 = pts[0][0],
    d1 = Math.max(G.d, d0 + 30),
    lo = Math.min(...pts.map(x => x[1])) - 1,
    hi = Math.max(p.pt, ...pts.map(x => x[1])),
    X = d => 4 + ((d - d0) / (d1 - d0)) * 262,
    Y = o => 66 - ((o - lo) / Math.max(1, hi - lo)) * 54;
  let s = `M${X(pts[0][0]).toFixed(1)} ${Y(pts[0][1]).toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) s += `H${X(pts[i][0]).toFixed(1)}V${Y(pts[i][1]).toFixed(1)}`;
  const n = p.o - pts[0][1],
    ex = X(G.d),
    ey = Y(p.o);
  return `<h3>Рост ${L.length ? `с ${fd(d0)}: <span class="${n > 0 ? 'up' : n < 0 ? 'bad' : ''}">${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}</span>` : ''}</h3><svg class="gw-l" viewBox="0 0 300 76" role="img" aria-label="Рейтинг: было ${pts[0][1]}, стало ${p.o}, потолок ${p.pt}"><path d="M4 ${Y(p.pt).toFixed(1)}H266" stroke="#7fe0a4" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="5 5" fill="none"/><text x="272" y="${(Y(p.pt) + 4).toFixed(1)}" fill="#7fe0a4">${p.pt}</text><path d="${s}V72H4Z" fill="#fff" fill-opacity=".1"/><path d="${s}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.5" fill="#fff"/>${Math.abs(Y(p.pt) - ey) > 12 ? `<text x="272" y="${(ey + 4).toFixed(1)}" fill="#fff">${p.o}</text>` : ''}</svg>`;
}
// ---------- once a month: those who have grown ----------
function gwShow() {
  const w = G && G.u && G.u.gw;
  if (!w || ADV.on || cur().s !== 'hub' || document.querySelector('.zd-v,.modal')) return;
  delete G.u.gw;
  const U4 = w.up.filter(([i]) => P(i) && P(i).c === G.u.club);
  // an old message is not shown
  if (G.d - w.d > 20 || !U4.length) return;
  const T = U4.slice(0, 4),
    dn = w.dn.filter(([i]) => P(i) && P(i).c === G.u.club);
  SFX.win(3);
  zShow(
    `<b class="wd zd-2">${U4.length > 1 ? 'Команда выросла' : 'Игрок вырос'}</b><div class="gw-g">${T.map(
      ([i, d], k) => {
        const p = P(i);
        return `<button data-a="gwPl:${i}" style="--i:${k}">${face(p, 'l')}<b class="ell">${esc(sn(p))}</b><span class="wd">${p.o - d}<i>→</i><em>${p.o}</em></span></button>`;
      }
    ).join('')}</div>${
      U4.length > 4
        ? `<p>Ещё прибавили: ${U4.slice(4)
            .map(([i]) => esc(sn(P(i))))
            .join(', ')}</p>`
        : ''
    }${dn.length ? `<p class="gw-d">Сдали: ${dn.map(([i, d]) => `${esc(sn(P(i)))} ${P(i).o - d}→${P(i).o}`).join(', ')}</p>` : ''}<button class="u-bt w" data-a="zdX">Отлично</button>`,
    null
  );
  mountKl();
}
ACT.gwPl = i => {
  document.querySelector('.zd-v')?.remove();
  U.zx = null;
  go('pl', { id: +i });
};
{
  const a = uHub.after;
  uHub.after = x => {
    a(x);
    if (x.t === 'main' && G && G.u.gw) setTimeout(gwShow, 350);
  };
  uReg('hub', uHub, uHub.after);
}
