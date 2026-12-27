'use strict';
// ---------- tactics at the display in the dressing room ----------
// «Тактика» before a match: the camera flies through the dressing room (lib3/taktika3.entry.js) to the display, and the same
// picture becomes the page 'tkb'. The page changes only what the game already counts: mnt, prs, lin, tmp, wid, pas, the scheme.
// SET.tk: 0 without the flight, 1 once before a match, 2 every time. Classes start with tk-.
const TKP = [
  ['Обычный', [3, 2, 2, 2, 2, 2], 'Ровная игра без крайностей.'],
  ['Владение', [3, 2, 2, 1, 3, 1], 'Короткий пас и широкая атака. Спокойный темп бережёт силы.'],
  ['Прессинг', [4, 3, 3, 3, 2, 2], 'Отбираем мяч высоко. Игроки быстрее устают, сзади мало людей.'],
  ['Фланги', [4, 2, 2, 2, 3, 2], 'Идём по краям и подаём в штрафную. Нужны сильные крайние.'],
  ['Контратаки', [2, 1, 2, 3, 2, 3], 'Отдаём мяч сопернику и бьём длинным пасом на скорости.'],
  ['Оборона', [1, 1, 1, 1, 1, 3], 'Закрываем свои ворота. Голов будет мало у обеих команд.'],
];
const TKK = ['mnt', 'prs', 'lin', 'tmp', 'wid', 'pas'],
  tkIs = t => TKP.findIndex(p => TKK.every((k, i) => t[k] === p[1][i]));
const TKT = [
  ['atk', 'Атака', ['mnt', 'tmp', 'wid', 'pas']],
  ['def', 'Оборона', ['prs', 'lin']],
  ['form', 'Схема'],
  ['sub', 'Состав'],
];
const TKS = { tab: 'atk', f: null, t0: 0, raf: 0 };
// one line for a plan of the coach's own: what is the most unusual in it
function tkSay(t) {
  const i = tkIs(t);
  if (i >= 0) return TKP[i][2];
  const L = [
    t.mnt > 3 && 'Больше людей в атаке, сзади свободнее.',
    t.mnt < 3 && 'Бережём свои ворота, впереди людей меньше.',
    t.prs === 3 && 'Высокий прессинг отнимает силы.',
    t.prs === 1 && 'Встречаем соперника у себя.',
    t.lin === 3 && 'За защитой остаётся место для забеганий.',
    t.lin === 1 && 'Защита стоит глубоко.',
    t.pas === 3 && 'Мяч быстро летит вперёд, но чаще теряется.',
    t.pas === 1 && 'Короткий пас надёжнее, но медленнее.',
    t.wid === 3 && 'Больше навесов с краёв.',
    t.wid === 1 && 'Играем через центр.',
    t.tmp === 3 && 'Высокий темп отнимает силы.',
    t.tmp === 1 && 'Спокойный темп бережёт силы.',
  ].filter(Boolean);
  return L.slice(0, 2).join(' ') || TKP[0][2];
}

// ----- the moving pitch. x goes from our goal to theirs, y across, both from 0 to 1
const tkE = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
function tkBase(t) {
  return FORM[t.f].map(s => ({
    pos: s[0],
    gk: s[0] === 'GK',
    d: s[1],
    x: s[0] === 'GK' ? 0.045 : 0.13 + ((s[1] - 0.14) / 0.68) * 0.5,
    y: s[2],
  }));
}
// the place of every player: a 0 in defence, 1 in attack
function tkAt(t, B, a) {
  return B.map(b => {
    if (b.gk) return [b.x + 0.03 * a + (t.lin - 2) * 0.012, 0.5];
    const wide = Math.abs(b.y - 0.5) > 0.3,
      up =
        0.12 +
        (t.mnt - 3) * 0.035 +
        (b.x > 0.45 ? 0.1 : 0) +
        (wide && b.x < 0.4 ? 0.1 + (t.mnt - 3) * 0.03 : 0),
      dx = b.x * 0.84 + 0.02 + (t.lin - 2) * 0.05 + (t.mnt - 3) * 0.014,
      ax = Math.min(0.9, b.x + up + (t.lin - 2) * 0.03),
      yw = 0.5 + (b.y - 0.5) * (1 + (t.wid - 2) * 0.17),
      yn = 0.5 + (b.y - 0.5) * 0.9;
    return [dx + (ax - dx) * a, clamp(yn + (yw - yn) * a, 0.05, 0.95)];
  });
}
// who gives the ball to whom, sd is the side of this attack
function tkWay(t, A, sd) {
  const D = [0, 0.17, 0.25, 0.44][t.pas],
    W = [],
    gk = A.findIndex((p, i) => i === 0);
  let c = gk;
  W.push(c);
  for (let n = 0; n < 8; n++) {
    const o = A[c];
    let b = -1,
      v = 9;
    A.forEach((p, i) => {
      if (W.includes(i) || p[0] < o[0] + (n ? 0.02 : 0.06)) return;
      const d = Math.hypot(p[0] - o[0], (p[1] - o[1]) * 0.65),
        e = (p[1] - 0.5) * sd,
        s = Math.abs(d - D) + (t.wid === 3 ? -e * 0.35 : t.wid === 1 ? Math.abs(e) * 0.45 : -e * 0.12);
      if (s < v) {
        v = s;
        b = i;
      }
    });
    if (b < 0) break;
    W.push((c = b));
    if (A[c][0] > 0.72 && n) break;
  }
  // the last one who gets it stands in front of the goal
  const f = A.reduce(
    (m, p, i) => (p[0] - Math.abs(p[1] - 0.5) * 0.5 > A[m][0] - Math.abs(A[m][1] - 0.5) * 0.5 ? i : m),
    c
  );
  if (f !== c && !W.includes(f)) W.push(f);
  return W;
}
function tkScene(t, now) {
  const B = tkBase(t),
    A = tkAt(t, B, 1),
    pd = [0, 0.95, 0.72, 0.52][t.tmp],
    W = [tkWay(t, A, 1), tkWay(t, A, -1)],
    len = W.map(w => (w.length - 1) * pd + 1.1),
    dT = 3.4,
    all = len[0] + len[1] + dT * 2;
  let u = ((now % all) + all) % all,
    k = 0;
  if (u >= len[0] + dT) {
    u -= len[0] + dT;
    k = 1;
  }
  const w = W[k],
    L = len[k],
    // the team goes forward with the ball and back without it
    a = u < L ? tkE(0.25 + (u / L) * 1.15) : tkE(1 - (u - L) / 1.1),
    P = tkAt(t, B, a),
    o = { P, w, k, a, tr: [] };
  if (u < L) {
    const i = Math.min(w.length - 1, Math.floor(u / pd)),
      q = clamp((u - i * pd) / pd, 0, 1);
    for (let j = 0; j < i; j++) o.tr.push([P[w[j]], P[w[j + 1]]]);
    if (i < w.length - 1) {
      const f = P[w[i]],
        g = P[w[i + 1]],
        d = Math.hypot(g[0] - f[0], (g[1] - f[1]) * 0.65),
        m = tkE(clamp(q * 1.35, 0, 1));
      o.b = [f[0] + (g[0] - f[0]) * m, f[1] + (g[1] - f[1]) * m, d > 0.3 ? Math.sin(m * Math.PI) * d : 0];
      o.tr.push([f, o.b, d > 0.3 ? 1 : 0]);
    } else {
      const f = P[w[i]],
        m = clamp((u - i * pd) / 0.5, 0, 1);
      o.b = [f[0] + (1 - f[0]) * m, f[1] + (0.5 - f[1]) * m, 0];
      o.tr.push([f, o.b, 2]);
      o.goal = m === 1 ? 1 - (u - i * pd - 0.5) / 0.6 : 0;
    }
  } else {
    // the other team has the ball: how high we meet it
    const v = u - L,
      e = tkE((v - 0.3) / 2.8),
      s = k ? 1 : -1;
    o.b = [0.7 - 0.2 * e, 0.5 + s * 0.24 * Math.cos(v * 1.5), 0];
    o.op = [-0.02, 0.13, -0.15].map((z, i) => [
      o.b[0] + 0.03 + (i ? 0.1 : 0),
      clamp(o.b[1] + z + (i ? 0 : 0.02), 0.06, 0.94),
    ]);
    const n = [0, 1, 2, 4][t.prs],
      I = P.map((p, i) => [Math.hypot(p[0] - o.b[0], (p[1] - o.b[1]) * 0.65), i])
        .filter(x => x[1])
        .sort((x, y) => x[0] - y[0])
        .slice(0, n),
      g = tkE((v - 0.5) / 0.9) * [0, 0.25, 0.45, 0.62][t.prs];
    o.pr = I.map(x => x[1]);
    for (const i of o.pr) P[i] = [P[i][0] + (o.b[0] - 0.035 - P[i][0]) * g, P[i][1] + (o.b[1] - P[i][1]) * g];
    o.g = tkE((v - 0.3) / 0.6);
  }
  const df = P.filter((p, i) => !B[i].gk && B[i].x < 0.3);
  o.ln = df.length ? df.reduce((s, p) => s + p[0], 0) / df.length : 0.2;
  return o;
}
const tkRect = (W, H) => {
  const m = Math.min(W * 0.012, 8),
    w = Math.min(W - m * 2, (H - m * 2) * 1.62),
    h = w / 1.62;
  return [(W - w) / 2, (H - h) / 2, w, h];
};
// everything on the pitch but the players themselves
function tkPaint(x, W, H, s, dots) {
  const [X, Y, w, h] = tkRect(W, H),
    px = p => [X + p[0] * w, Y + p[1] * h],
    z = w / 760,
    line = (c, l) => {
      x.strokeStyle = c;
      x.lineWidth = l * z;
    };
  x.clearRect(0, 0, W, H);
  x.save();
  x.lineJoin = x.lineCap = 'round';
  // the pitch in the evening light: mown stripes, brighter in the middle, dark at the edges
  x.save();
  x.beginPath();
  x.roundRect(X, Y, w, h, 9 * z);
  x.clip();
  let gr = x.createLinearGradient(X, Y, X + w, Y + h);
  gr.addColorStop(0, '#0F4A31');
  gr.addColorStop(0.55, '#176B40');
  gr.addColorStop(1, '#0E4630');
  x.fillStyle = gr;
  x.fillRect(X, Y, w, h);
  for (let i = 0; i < 14; i += 2) {
    x.fillStyle = 'rgba(255,255,255,.05)';
    x.fillRect(X + (i * w) / 14, Y, w / 14, h);
  }
  gr = x.createRadialGradient(X + w * 0.5, Y + h * 0.42, h * 0.1, X + w * 0.5, Y + h * 0.5, w * 0.62);
  gr.addColorStop(0, 'rgba(190,255,200,.16)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,8,8,.5)');
  x.fillStyle = gr;
  x.fillRect(X, Y, w, h);
  x.restore();
  line('rgba(255,255,255,.62)', 1.8);
  const pa = 0.157,
    ga = 0.052;
  x.strokeRect(X, Y, w, h);
  x.beginPath();
  x.moveTo(X + w / 2, Y);
  x.lineTo(X + w / 2, Y + h);
  x.stroke();
  x.beginPath();
  x.arc(X + w / 2, Y + h / 2, w * 0.087, 0, 7);
  x.stroke();
  for (const q of [0, 1]) {
    x.strokeRect(q ? X + w * (1 - pa) : X, Y + h * 0.204, w * pa, h * 0.592);
    x.strokeRect(q ? X + w * (1 - ga) : X, Y + h * 0.365, w * ga, h * 0.27);
    x.beginPath();
    const a = 0.92;
    x.arc(
      q ? X + w * (1 - 0.105) : X + w * 0.105,
      Y + h / 2,
      w * 0.087,
      q ? Math.PI - a : -a,
      q ? Math.PI + a : a
    );
    x.stroke();
  }
  // the line of defence
  const lx = X + s.ln * w - 17 * z,
    g = x.createLinearGradient(lx - 26 * z, 0, lx, 0);
  g.addColorStop(0, 'rgba(122,196,255,0)');
  g.addColorStop(1, 'rgba(122,196,255,.26)');
  x.fillStyle = g;
  x.fillRect(lx - 26 * z, Y + h * 0.05, 26 * z, h * 0.9);
  line('rgba(150,210,255,.9)', 2);
  x.beginPath();
  x.moveTo(lx, Y + h * 0.05);
  x.lineTo(lx, Y + h * 0.95);
  x.stroke();
  // runs of the attack, drawn by a marker
  if (s.tr.length) {
    s.tr.forEach(([a, b, k], i) => {
      const [ax, ay] = px(a),
        [bx, by] = px(b),
        last = i === s.tr.length - 1;
      x.globalAlpha = last ? 1 : 0.5;
      line(k === 2 ? '#FFD84A' : '#fff', k === 2 ? 3.4 : 2.6);
      x.setLineDash(k === 1 ? [] : [9 * z, 8 * z]);
      x.beginPath();
      x.moveTo(ax, ay);
      if (k === 1 || (!last && Math.hypot(b[0] - a[0], (b[1] - a[1]) * 0.65) > 0.3)) {
        x.setLineDash([]);
        x.quadraticCurveTo(
          (ax + bx) / 2,
          Math.min(ay, by) - Math.abs(bx - ax) * 0.2,
          bx,
          by - (last ? (b[2] || 0) * w * 0.14 : 0)
        );
      } else x.lineTo(bx, by);
      x.stroke();
    });
    x.globalAlpha = 1;
    x.setLineDash([]);
  }
  if (s.goal > 0) {
    x.globalAlpha = s.goal;
    line('#FFD84A', 4);
    x.beginPath();
    x.arc(X + w, Y + h / 2, (12 + 34 * (1 - s.goal)) * z, Math.PI / 2, Math.PI * 1.5);
    x.stroke();
    x.globalAlpha = 1;
  }
  // those who meet the ball
  if (s.pr)
    for (const i of s.pr) {
      const [a, b] = px(s.P[i]);
      x.globalAlpha = s.g;
      x.fillStyle = 'rgba(255,107,74,.2)';
      line('#FF6B4A', 2);
      x.beginPath();
      x.arc(a, b, 34 * z, 0, 7);
      x.fill();
      x.stroke();
      const [c, d] = px(s.b),
        L = Math.hypot(c - a, d - b);
      if (L > 60 * z) {
        x.setLineDash([5 * z, 6 * z]);
        x.beginPath();
        x.moveTo(a + ((c - a) / L) * 34 * z, b + ((d - b) / L) * 34 * z);
        x.lineTo(c - ((c - a) / L) * 16 * z, d - ((d - b) / L) * 16 * z);
        x.stroke();
        x.setLineDash([]);
      }
      x.globalAlpha = 1;
    }
  if (s.op) {
    x.globalAlpha = s.g;
    for (const p of s.op) {
      const [a, b] = px(p);
      x.fillStyle = '#0B0D14';
      line('rgba(255,255,255,.75)', 2);
      x.beginPath();
      x.arc(a, b, 11 * z, 0, 7);
      x.fill();
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  if (dots)
    for (const p of s.P) {
      const [a, b] = px(p);
      x.fillStyle = dots;
      line('#fff', 2);
      x.beginPath();
      x.arc(a, b, 14 * z, 0, 7);
      x.fill();
      x.stroke();
    }
  const [bx, by] = px(s.b),
    hi = (s.b[2] || 0) * w * 0.14,
    r = (6.5 + (s.b[2] || 0) * 9) * z;
  x.fillStyle = 'rgba(0,0,0,.45)';
  x.beginPath();
  x.ellipse(bx, by + 3 * z, r, r * 0.6, 0, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(bx, by - hi, r, 0, 7);
  x.fill();
  line('#14171F', 1.5);
  x.stroke();
  x.restore();
}

// ----- the page
USS.tkb = 'team';
const tkFx = v => {
  const n = Math.round(v * 100);
  return n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}%` : '0%';
};
function tkPanel(t) {
  if (TKS.tab === 'form')
    return `<div class="sc" data-k="tkform"><div class="u-fg">${FKEYS.map(x => `<button class="${x === t.f ? 'on' : ''}" data-a="txF:${x}">${uMinF(x)}<b>${x}</b></button>`).join('')}</div></div>`;
  if (TKS.tab === 'sub')
    return `<p class="m tk-n">${TX.sel ? 'Теперь нажмите того, на кого поменять' : 'Нажмите игрока на поле, затем замену'}</p>${uTxL()}`;
  const ks = TKT.find(x => x[0] === TKS.tab)[2],
    f = userFx(),
    h = TKS.tab === 'def' && f && typeof kHints === 'function' ? tkHint(f) : '';
  return `<div class="sc u-ins" data-k="tkins">${ks
    .map(k => {
      const [, n, L] = UIN.find(u => u[0] === k);
      return `<div><span class="m">${n}</span>${uSeg(
        L.map((x, i) => [i + 1, x]),
        'txI:' + k,
        t[k]
      )}</div>`;
    })
    .join('')}${h}</div>`;
}
// what the plan gives and what it costs: the numbers are those of the quick count of a match
function tkInfo(t) {
  const M = tacMod(t),
    tr = (t.prs - 2) * 5 + (t.tmp - 2) * 3;
  return `<div class="tk-x"><p>${tkSay(t)}</p><div><span>Наши голы<b class="${M.a > 1.005 ? 'up' : M.a < 0.995 ? 'dn' : ''}">${tkFx(M.a - 1)}</b></span><span>Голы нам<b class="${M.d > 1.005 ? 'dn' : M.d < 0.995 ? 'up' : ''}">${tkFx(M.d - 1)}</b></span><span>Усталость<b class="${tr > 0 ? 'dn' : tr < 0 ? 'up' : ''}">${tr > 3 ? 'высокая' : tr > 0 ? 'выше' : tr < 0 ? 'ниже' : 'обычная'}</b></span></div></div>`;
}
// the first thing the analyst knows about this opponent
function tkHint(f) {
  try {
    const a = kl().sf.an,
      h = a && kTips(a.l) ? kHints(f)[0][0] : null;
    return h
      ? `<p class="tk-h"><small>Аналитик о сопернике</small><b>${h[1]}</b><span>${h[2]}</span></p>`
      : '';
  } catch (e) {
    return '';
  }
}
function tkBody() {
  const t = TX.t,
    on = tkIs(t),
    ks = kitOf(uc()),
    cap = t.cap ?? t._cap;
  return `<div class="tk-g"><div class="tk-pl">${TKP.map((p, i) => `<button class="${i === on ? 'on' : ''}" data-a="tkPl:${i}">${p[0]}</button>`).join('')}${on < 0 ? '<span class="on">Свой</span>' : ''}</div><div class="tk-f" id="tkF"><canvas id="tkC"></canvas>${t.xi
    .map((id, i) => {
      const p = id != null ? P(id) : null;
      return `<button class="tk-p ${TX.sel === 'x' + i ? 'on' : ''}" data-i="${i}" data-a="txT:x${i}">${p ? `<img class="fc" alt="" ${bustLazy(p, 's', { c: uc(), w: 92, kw: 260, gk: FORM[t.f][i][0] === 'GK', k: ks })}><b>${esc(sn(p))}${id === cap ? ' (К)' : ''}</b>` : '<b>пусто</b>'}</button>`;
    })
    .join(
      ''
    )}</div>${tkInfo(t)}<div class="tk-r u-tx t-${TKS.tab}"><div class="tk-tb">${TKT.map(([k, n]) => `<button class="${k === TKS.tab ? 'on' : ''}" data-a="tkTab:${k}">${n}</button>`).join('')}</div>${tkPanel(t)}</div></div>`;
}
uReg(
  'tkb',
  () => {
    if (!TX || TX.m) txOpen();
    return uPage({
      t: 'Тактика',
      cls: `u-tac u-tkb${TKS.in ? ' tk-in' : ''}`,
      r: `<span class="u-n">Схема ${TX.t.f}</span>${userFx() ? '<button class="u-bt w pri" data-a="play">Начать матч</button>' : ''}`,
      b: tkBody(),
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Лучший состав', 'txAuto'],
        ['X', 'Подробный состав', 'go:tac'],
      ],
    });
  },
  () => {
    TKS.in = 0;
    tkRun();
  }
);
function tkRun() {
  cancelAnimationFrame(TKS.raf);
  const cv = $('#tkC'),
    F = $('#tkF');
  if (!cv || !F) return;
  const q = Math.min(2, window.devicePixelRatio || 1),
    x = cv.getContext('2d'),
    L = [...F.querySelectorAll('.tk-p')];
  let W = 0,
    H = 0;
  const step = () => {
    if (!cv.isConnected) return;
    TKS.raf = requestAnimationFrame(step);
    if (document.hidden) return;
    const w = F.clientWidth,
      h = F.clientHeight;
    if (!w || !h) return;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      cv.width = Math.round(w * q);
      cv.height = Math.round(h * q);
    }
    const s = tkScene(TX.t, performance.now() / 1000 - TKS.t0),
      [X, Y, a, b] = tkRect(W, H);
    x.setTransform(q, 0, 0, q, 0, 0);
    tkPaint(x, W, H, s);
    L.forEach((e, i) => {
      const p = s.P[i];
      e.style.transform = `translate(${(X + p[0] * a).toFixed(1)}px,${(Y + p[1] * b).toFixed(1)}px) translate(-50%,-50%)`;
      e.style.zIndex = 10 + Math.round(p[1] * 50);
    });
  };
  step();
}
ACT.tkTab = k => {
  TKS.tab = k;
  TX.sel = null;
  render(1);
};
ACT.tkPl = i => {
  TKK.forEach((k, n) => (TX.t[k] = TKP[+i][1][n]));
  TKS.t0 = performance.now() / 1000;
  if (TX.m && TX.m.retac) TX.m.retac(TX.i);
  txR();
};
{
  // a player is chosen on the pitch: the list of those who can replace him opens by itself
  const f = ACT.txT;
  ACT.txT = k => {
    if (cur().s === 'tkb' && TX.sel == null && k[0] === 'x') TKS.tab = 'sub';
    f(k);
  };
  // the same plans in the pause of a match
  const b = uTacB;
  uTacB = () => {
    const h = b();
    if (TX.tab !== 'ins') return h;
    const on = tkIs(TX.t);
    return h.replace(
      'data-k="txins">',
      `data-k="txins"><div><span class="m">План</span><span class="u-sg tk-sg">${TKP.map((p, i) => `<button class="${i === on ? 'on' : ''}" data-a="tkPl:${i}">${p[0]}</button>`).join('')}</span></div>`
    );
  };
}

// ----- the picture of the page for the display in 3D: the page itself is measured and drawn again
function tkShot(W, H) {
  const c = document.createElement('canvas'),
    q = 1600 / W,
    x = c.getContext('2d'),
    s = uSec({ s: 'tkb', a: {} }),
    d = document.createElement('div');
  c.width = 1600;
  c.height = Math.round(H * q);
  x.scale(q, q);
  const G = (x0, y0, x1, y1, L) => {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    L.forEach(([a, b]) => g.addColorStop(a, b));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  };
  // the same light as in .u-bg
  const an = (120 * Math.PI) / 180,
    l = (Math.abs(W * Math.sin(an)) + Math.abs(H * Math.cos(an))) / 2,
    ux = Math.sin(an) * l,
    uy = -Math.cos(an) * l;
  G(W / 2 - ux, H / 2 - uy, W / 2 + ux, H / 2 + uy, [
    [0, s[2]],
    [0.55, s[1]],
    [1, s[2]],
  ]);
  x.save();
  x.translate(W * 0.78, H * 0.3);
  x.scale(W * 0.7, H * 0.88);
  const r = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  r.addColorStop(0, s[0]);
  r.addColorStop(1, s[0] + '00');
  x.fillStyle = r;
  x.fillRect(-2, -2, 4, 4);
  x.restore();
  G(0, 0, 0, H, [
    [0, 'rgba(0,0,0,.42)'],
    [0.22, 'rgba(0,0,0,0)'],
    [0.7, 'rgba(0,0,0,0)'],
    [1, 'rgba(0,0,0,.6)'],
  ]);
  d.style.cssText = 'position:absolute;inset:0;visibility:hidden;pointer-events:none;z-index:-1';
  d.innerHTML = SCR.tkb({});
  $('#app').appendChild(d);
  const o = d.getBoundingClientRect(),
    seen = e => {
      for (const n of e.children) {
        if (n.matches('.u-bg,svg,.tk-p,canvas,img')) continue;
        const cs = getComputedStyle(n),
          R = n.getBoundingClientRect();
        if (cs.display === 'none' || R.bottom < o.top || R.top > o.bottom) continue;
        const cut = n.matches('.sc');
        if (cut) {
          x.save();
          x.beginPath();
          x.rect(R.left - o.left, R.top - o.top, R.width, R.height);
          x.clip();
        }
        if (!/, 0\)$|transparent/.test(cs.backgroundColor)) {
          x.fillStyle = cs.backgroundColor;
          x.beginPath();
          x.roundRect(
            R.left - o.left,
            R.top - o.top,
            R.width,
            R.height,
            parseFloat(cs.borderTopLeftRadius) || 0
          );
          x.fill();
        }
        for (const t of n.childNodes)
          if (t.nodeType === 3 && t.data.trim()) {
            const g = document.createRange();
            g.selectNodeContents(t);
            const b = g.getClientRects();
            if (b.length !== 1) continue;
            x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            x.fillStyle = cs.color;
            x.globalAlpha = 0.95;
            x.textBaseline = 'middle';
            const u = cs.textTransform === 'uppercase' ? t.data.toUpperCase() : t.data;
            x.fillText(u.trim(), b[0].left - o.left, b[0].top - o.top + b[0].height / 2 + 0.5);
            x.globalAlpha = 1;
          }
        seen(n);
        if (cut) x.restore();
      }
    };
  seen(d);
  const f = d.querySelector('.tk-f');
  if (f) {
    const R = f.getBoundingClientRect(),
      p = document.createElement('canvas');
    p.width = Math.round(R.width * q);
    p.height = Math.round(R.height * q);
    const y = p.getContext('2d');
    y.scale(q, q);
    tkPaint(y, R.width, R.height, tkScene(TX.t, 0.01), kitOf(uc()).c || uSolid(uc()));
    x.drawImage(p, R.left - o.left, R.top - o.top, R.width, R.height);
  }
  d.remove();
  return c;
}

// ----- the flight
const TK3 = Object.assign(Object.create(PRS), {
  S: null,
  k: 0,
  on() {
    return cur().s === 'tkf' && $('#tkf');
  },
  html() {
    return `<div class="scr prs tkf" id="tkf"><div class="pr3" id="pr3"></div><div class="tk-ld" id="tkl">${badge(uc())}<b class="wd">Раздевалка</b><i><u id="tkp"></u></i></div><button class="b sg-s" data-a="tkSk">Пропустить</button></div>`;
  },
  async load() {
    this.close();
    const k = ++this.k,
      ok = () => {
        if (k !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#tkp');
        if (e) e.style.transform = `scaleX(${v})`;
      };
    try {
      bar(0.08);
      await trxLib();
      ok();
      const c = uc(),
        t = G.u.tac,
        f = userFx(),
        K = f ? kits(C(f.h), C(f.a)) : [kitOf(c), kitOf(c)],
        i = f && f.a === c.i ? 1 : 0,
        kt = K[i],
        gk = f ? fmGks(C(f.h), C(f.a), K)[i] : kt,
        XI = t.xi.filter(x => x != null).map(P),
        // the stars sit where the camera goes slowly
        star = XI.slice().sort((a, b) => b.o - a.o),
        seat = [2, 13, 3, 14, 1, 11, 4, 16, 6, 12, 17],
        L = star.slice(0, TBL() ? 11 : 8).map((p, n) => ({ p, k: seat[n] })),
        h = $('#pr3'),
        W = h.clientWidth || innerWidth,
        H = h.clientHeight || innerHeight,
        cv = document.createElement('canvas'),
        S = new TRX.Taktika(cv, 'img/tk/', 'img/press/m/');
      this.S = S;
      const [hd, cr] = await Promise.all([
        headsFor(L.map(x => x.p)),
        crImg(c),
        kitBase(),
        document.fonts ? document.fonts.load('900 60px "Flex Wide"', cn(c)) : 0,
      ]);
      ok();
      bar(0.2);
      const sec = uSec({ s: 'tkb', a: {} });
      await S.init({
        clips: 'img/press/clips.bin',
        col: uSolid(c),
        art: tnArt(c, cr),
        crest: cr,
        screen: tkShot(W, H),
        asp: W / H,
        glow: sec[0],
      });
      ok();
      bar(0.4);
      // shirts of the others on the hooks
      const free = S.slots.map((_, n) => n).filter(n => !L.some(x => x.k === n)),
        rest = [
          ...XI.filter(p => !L.some(x => x.p === p)),
          ...t.sub.map(P),
          ...c.sq.map(P).sort((a, b) => b.o - a.o),
        ].filter((p, n, A) => p && !L.some(x => x.p === p) && A.indexOf(p) === n);
      S.shirts(
        free
          .map((n, j) => rest[j] && [n, tkShirt(rest[j].pos[0] === 'GK' ? gk : kt, rest[j])])
          .filter(Boolean)
      );
      await S.things('img/tk/buty.glb', L);
      ok();
      const CL = [
          'm_sit_chair_idle_look_around',
          'm_sit_chair_idle_neutral_01',
          'm_sit_chair_idle_relaxed_01',
          'm_sit_chair_idle_waiting_01',
          'm_sit_chair_idle_neutral_02',
          'm_sit_chair_idle_nervous_01',
          'm_sit_chair_idle_waiting_02',
        ],
        q = L.map((x, n) => ({ ...x, n }));
      let n = 0;
      const work = async () => {
        while (q.length) {
          const z = q.shift();
          try {
            const sk = await kitSkin(hd[z.n], z.p.pos[0] === 'GK' ? gk : kt, { no: z.p.no, nm: sn(z.p), cr }),
              m = await S.add(hd[z.n], 1, z.n < 5 ? 0 : 512, () => sk);
            ok();
            m.eye = z.n % 3 !== 1;
            S.sitDown(m, z.k, CL[z.n % CL.length], (z.n * 2.3) % 7);
          } catch (e) {
            if (e === PRS) throw e;
            console.warn('taktika', z.p.n, e.message);
          }
          bar(0.4 + (0.55 * ++n) / L.length);
        }
      };
      await Promise.all([
        work(),
        work(),
        S.add(LOOK(), 1, 0)
          .then(m => S.stand(m, 'm_idle_neutral_01'))
          .catch(e => console.warn('taktika', e.message)),
      ]);
      ok();
      h.appendChild(cv);
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      S.warm();
      S.render(0);
      bar(1);
      ok();
      $('#tkl')?.classList.add('off');
      SFX.on();
      SFX.lvl(0.03);
      this.last = this.ft = this.fn = 0;
      S.t = 0;
      requestAnimationFrame(x => this.loop(x, S));
    } catch (e) {
      if (e !== PRS) console.warn('taktika 3d', e);
      if (k !== this.k) return;
      this.close();
      if (e !== PRS && cur().s === 'tkf') tkOpen();
    }
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) return this.close();
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 25) {
        const m = this.ft / 25;
        this.ft = this.fn = 0;
        if (m > 28 && this.q > 0.65) {
          this.q = Math.max(0.6, this.q * 0.78);
          this.fit();
        }
      }
    }
    S.render(clamp(raw / 1000, 0, 0.07));
    if (S.t > S.len * 0.8) $('.tkf .sg-s')?.classList.add('off');
    if (S.t >= S.len + 0.12) tkOpen(1);
  },
  close() {
    this.k++;
    const s = this.S;
    this.S = null;
    if (s) {
      try {
        s.free();
      } catch (e) {}
      SFX.off();
    }
  },
});
// a shirt cut out along its edge
function tkShirt(k, p) {
  const s = shirtCv(k, { nm: sn(p), no: p.no, z: 512 }),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    q = 512 / 1000;
  c.width = c.height = 512;
  x.scale(q, q);
  x.beginPath();
  const R = [
    [400, 22],
    [262, 52],
    [120, 170],
    [18, 312],
    [158, 392],
    [250, 292],
    [246, 640],
    [238, 978],
  ];
  R.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b));
  x.quadraticCurveTo(500, 1000, 762, 978);
  R.slice()
    .reverse()
    .forEach(([a, b]) => x.lineTo(1000 - a, b));
  x.quadraticCurveTo(500, 70, 400, 22);
  x.closePath();
  x.clip();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(s, 0, 0, 512, 512);
  return c;
}
// from the flight to the page: the page takes the place of the flight, so «Назад» goes to the match
function tkOpen(fly) {
  TK3.close();
  if (cur().s !== 'tkf') return;
  TKS.in = fly ? 1 : 0;
  TKS.t0 = performance.now() / 1000 - 0.01;
  NAV[NAV.length - 1] = { s: 'tkb', a: {} };
  render();
}
SCR.tkf = () => TK3.html();
SCR.tkf.after = a => {
  if (a.go) return;
  a.go = 1;
  TK3.load();
};
ACT.tkSk = () => tkOpen();
ACT.tkGo = () => {
  const f = userFx();
  txOpen();
  TKS.tab = 'atk';
  const id = f ? f.id : -1,
    fly = SET.p3 !== 0 && SET.tk !== 0 && (SET.tk === 2 || TKS.f !== id);
  TKS.f = id;
  TKS.t0 = performance.now() / 1000;
  go(fly ? 'tkf' : 'tkb');
};
document.addEventListener('pointerup', e => {
  if (cur().s === 'tkf' && TK3.S && TK3.S.t > 0.5 && !e.target.closest('button')) tkOpen();
});
window.addEventListener('resize', () => {
  if (TK3.S && TK3.S.cv.isConnected) TK3.fit();
});
