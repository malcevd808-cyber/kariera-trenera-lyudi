'use strict';
// ---------- short original fanfares, one mood per competition, made with Web Audio ----------
const FAN = {
  x: null,
  n: [],
  ctx() {
    try {
      const x = (this.x = this.x || new (window.AudioContext || window.webkitAudioContext)());
      x.resume();
      return x;
    } catch (e) {
      return null;
    }
  },
  stop(t = 0.5) {
    for (const g of this.n) {
      try {
        g.gain.cancelScheduledValues(this.x.currentTime);
        g.gain.setTargetAtTime(0, this.x.currentTime, t / 3);
      } catch (e) {}
    }
    this.n = [];
  },
  play(k, len) {
    if (!SET.snd || SET.fan === 0) return;
    const x = this.ctx();
    if (!x) return;
    this.stop(0.2);
    const t = compTh(k) || { f: 'bright' },
      m = x.createGain(),
      t0 = x.currentTime + 0.05,
      root = 45 + (hash(k) % 6);
    m.gain.value = 0.55;
    m.connect(x.destination);
    this.n.push(m);
    const hz = n => 440 * Math.pow(2, (n - 69) / 12);
    const pad = (n, s, d, v = 0.05, ty = 'sawtooth', cut = 900) => {
      const f = x.createBiquadFilter(),
        g = x.createGain();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cut * 0.4, t0 + s);
      f.frequency.linearRampToValueAtTime(cut, t0 + s + d * 0.6);
      g.gain.setValueAtTime(0, t0 + s);
      g.gain.linearRampToValueAtTime(v, t0 + s + Math.min(0.7, d * 0.35));
      g.gain.setValueAtTime(v, t0 + s + d * 0.75);
      g.gain.linearRampToValueAtTime(0, t0 + s + d + 0.35);
      f.connect(g);
      g.connect(m);
      for (const q of [-6, 0, 7]) {
        const o = x.createOscillator();
        o.type = ty;
        o.frequency.value = hz(n);
        o.detune.value = q;
        o.connect(f);
        o.start(t0 + s);
        o.stop(t0 + s + d + 0.4);
      }
    };
    const hit = (s, v = 0.5, f0 = 110) => {
      const o = x.createOscillator(),
        g = x.createGain();
      o.frequency.setValueAtTime(f0, t0 + s);
      o.frequency.exponentialRampToValueAtTime(38, t0 + s + 0.35);
      g.gain.setValueAtTime(v, t0 + s);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + s + 0.7);
      o.connect(g);
      g.connect(m);
      o.start(t0 + s);
      o.stop(t0 + s + 0.75);
    };
    const tick = (s, v = 0.05, hp = 5200) => {
      const n = x.createBufferSource(),
        b = x.createBuffer(1, 2400, x.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 420);
      n.buffer = b;
      const f = x.createBiquadFilter(),
        g = x.createGain();
      f.type = 'highpass';
      f.frequency.value = hp;
      g.gain.value = v;
      n.connect(f);
      f.connect(g);
      g.connect(m);
      n.start(t0 + s);
    };
    const br = (n, s, d, v = 0.07) => pad(n, s, d, v, 'sawtooth', 2600);
    const ch = (r, q) => q.map(i => r + i);
    if (t.f === 'night') {
      const C = [
        [0, [0, 7, 12, 15]],
        [-4, [0, 7, 12, 16]],
        [3, [0, 7, 12, 16]],
        [-2, [0, 7, 12, 16]],
      ];
      C.forEach(([d, q], i) => {
        ch(root + d, q).forEach(n => pad(n + 12, i * 1.9, 1.8, 0.045));
        pad(root + d - 12, i * 1.9, 1.8, 0.07, 'triangle', 500);
        hit(i * 1.9, 0.55, 90);
        if (i > 1) hit(i * 1.9 + 0.95, 0.35, 90);
      });
      [
        [24, 0, 0.9],
        [27, 0.95, 0.9],
        [31, 1.9, 1.7],
        [34, 3.8, 0.9],
        [31, 4.75, 0.9],
        [36, 5.7, 2],
      ].forEach(([n, s, d]) => br(root + n, s, d, 0.035));
    } else if (t.f === 'drive') {
      for (let i = 0; i < 32; i++) {
        const s = i * 0.21;
        pad(root - 12 + [0, 0, 3, 0, 7, 0, 3, 5][i % 8], s, 0.13, 0.09, 'square', 700);
        if (i % 4 === 0) hit(s, 0.5, 130);
        if (i % 4 === 2) tick(s, 0.12, 1800);
        tick(s, 0.035);
      }
      [
        [12, 0, 1.5],
        [15, 1.68, 1.5],
        [10, 3.36, 1.5],
        [17, 5.04, 1.9],
      ].forEach(([n, s, d]) => {
        br(root + n, s, d, 0.04);
        br(root + n + 7, s, d, 0.03);
      });
    } else if (t.f === 'latin') {
      const S = [0, 0.36, 0.72, 1.2, 1.44];
      for (let b = 0; b < 4; b++) {
        for (const s of S) tick(b * 1.92 + s, 0.1, 2600);
        for (let i = 0; i < 8; i++) tick(b * 1.92 + i * 0.24, 0.03, 6500);
        hit(b * 1.92, 0.5, 140);
        hit(b * 1.92 + 0.72, 0.35, 140);
        const r = root + 12 + [0, 5, 7, 0][b];
        ch(r, [0, 4, 7, 12]).forEach((n, i) => pad(n, b * 1.92 + i * 0.12, 0.5, 0.05, 'triangle', 2400));
        pad(r - 24, b * 1.92, 1.6, 0.08, 'triangle', 500);
      }
      [
        [24, 0, 0.4],
        [28, 0.48, 0.4],
        [31, 0.96, 0.8],
        [29, 1.92, 0.4],
        [33, 2.4, 0.4],
        [36, 2.88, 0.8],
        [35, 3.84, 0.4],
        [31, 4.32, 0.4],
        [35, 4.8, 0.8],
        [36, 5.76, 1.6],
      ].forEach(([n, s, d]) => br(root + n - 2, s, d, 0.035));
    } else {
      const C = [
        [0, 0],
        [5, 1.1],
        [7, 2.2],
        [0, 3.3],
        [9, 4.4],
        [5, 5.5],
        [12, 6.4],
      ];
      for (const [d, s] of C) {
        ch(root + 12 + d, [0, 4, 7]).forEach(n => br(n, s, 0.8, 0.04));
        pad(root + d - 12, s, 0.95, 0.09, 'triangle', 600);
        hit(s, 0.5, 120);
        tick(s + 0.55, 0.1, 1700);
      }
    }
    const L = len || 8.2;
    m.gain.setValueAtTime(0.55, t0 + L - 1.4);
    m.gain.linearRampToValueAtTime(0, t0 + L);
  },
};
// ---------- weather and light of a match ----------
const WET = {
  ENG: 0.34,
  NED: 0.32,
  BEL: 0.32,
  GER: 0.26,
  FRA: 0.22,
  ITA: 0.17,
  ESP: 0.1,
  POR: 0.17,
  TUR: 0.16,
  KSA: 0,
  BRA: 0.24,
  ARG: 0.18,
  USA: 0.18,
  MEX: 0.12,
};
function wxOf(f) {
  if (f.wx) return f.wx;
  const r = seeded(hash('wx' + f.k + f.d + f.h)),
    m = mo(f.d),
    cc = cc3(C(f.h).lg) || C(f.h).dn || 'GER',
    hot = ['KSA', 'MEX', 'BRA', 'ARG', 'UAE', 'QAT'].includes(cc),
    nth = ['NOR', 'SWE', 'FIN', 'UKR', 'POL', 'KAZ', 'RUS', 'AUT', 'SUI', 'CZE', 'SVK'].includes(cc);
  const v = r(),
    win = m === 12 || m <= 2;
  let w = '';
  if (win && v < (nth ? 0.42 : ['GER', 'ENG', 'NED', 'BEL'].includes(cc) ? 0.1 : 0)) w = 'snow';
  else if (v > 1 - (WET[cc] ?? 0.2)) w = 'rain';
  else if (v > 0.62 && !hot) w = 'cloud';
  const q = r(),
    t = EUR[f.k] || f.r === 'F' ? 'night' : q < 0.4 ? 'day' : q < 0.66 ? 'dusk' : 'night';
  return (f.wx = {
    w,
    t,
    c: Math.round(
      (hot ? 27 : win ? 4 : m >= 6 && m <= 9 ? 22 : 12) +
        (r() - 0.5) * 8 -
        (w === 'snow' ? 6 : 0) -
        (t === 'night' ? 3 : 0)
    ),
  });
}
const WXN = { '': 'Ясно', cloud: 'Облачно', rain: 'Дождь', snow: 'Снег' },
  WXT = { day: '15:00', dusk: '18:30', night: '21:00' };
// ---------- opening sequence before a match ----------
const INT = {
  t: 0,
  go(f) {
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'intro', a: { f: f.id, i: 0 } },
    ];
    FAN.play(f.k, 9);
    render();
    this.arm();
  },
  arm() {
    clearTimeout(this.t);
    this.t = setTimeout(() => this.next(), cur().a.i ? 6200 : 4300);
  },
  next() {
    clearTimeout(this.t);
    if (cur().s !== 'intro') return;
    const a = cur().a;
    if (a.i < 1) {
      a.i++;
      render();
      this.arm();
    } else this.end();
  },
  end() {
    clearTimeout(this.t);
    if (LDG.e || cur().s !== 'intro') return;
    FAN.stop(1);
    LDG.match(G.fx[cur().a.f]);
  },
};
ACT.inN = () => INT.next();
ACT.inE = () => INT.end();
SCR.intro = a => {
  const f = G.fx[a.f],
    H = C(f.h),
    A = C(f.a),
    w = wxOf(f),
    k = f.k === 'FR' ? uc().lg : f.k;
  if (!a.i)
    return `<div class="ux int" data-a="inN" style="${uSty()}"><div class="u-bg">${UFAC}</div><div class="ibm"></div><div class="ihd"><b class="wd">${kName(f.k)}</b><span>${rName(f) || 'Матч'}</span></div><div class="irw"><div class="itm l">${badge(H, 'xx')}<b class="wd">${esc(cn(H))}</b></div><div class="itr">${compPic(f.k, 'icp') || tro(k, '', 'data-flat="1"')}</div><div class="itm r">${badge(A, 'xx')}<b class="wd">${esc(cn(A))}</b></div></div><div class="ift"><span>${esc(venue(f)) || 'Стадион'}</span><span>${wd(f.d)}, ${fd(f.d)}, ${WXT[w.t]}</span><span>${WXN[w.w]}, ${w.c > 0 ? '+' : ''}${w.c}°</span></div><button class="u-bt isk" data-a="inE">Пропустить</button></div>`;
  fixTac();
  const T = [tacOf(f.h), tacOf(f.a)],
    K = kits(H, A),
    G2 = fmGks(H, A, K),
    half = i => {
      const c = i ? A : H,
        F = FORM[T[i].f];
      return T[i].xi
        .map((id, j) => {
          if (id == null) return '';
          const p = P(id),
            x = F[j][1],
            y = F[j][2],
            q_ = j ? 14 + ((x - 0.14) / 0.68) * 30 : 4.5,
            px = i ? 100 - q_ : q_,
            py = 10 + (i ? 1 - y : y) * 78,
            gk = !j,
            k_ = gk ? G2[i] : K[i];
          return `<span class="ilp" style="left:${px.toFixed(1)}%;top:${py.toFixed(1)}%;animation-delay:${(0.12 + j * 0.07).toFixed(2)}s"><img class="${PH[pkey(p)] ? 'pho' : ''}" alt="" src="${bust(p, 's', { c, w: 92, kw: 260, gk, k: k_ })}"><i>${p.no || ''}</i><b>${esc(sn(p))}</b></span>`;
        })
        .join('');
    };
  return `<div class="ux int" data-a="inN" style="${uSty()}"><div class="u-bg">${UFAC}</div><div class="ibm"></div><div class="ihd s"><span class="row">${badge(H)}<b class="wd">${esc(cn(H))}</b><i>${T[0].f}</i></span><b class="wd mut">Составы</b><span class="row"><i>${T[1].f}</i><b class="wd">${esc(cn(A))}</b>${badge(A)}</span></div><div class="ipt"><svg viewBox="0 0 105 60" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".35"><path d="M1 1H104V59H1ZM52.500 1V59M1 13H16V47H1M104 13H89V47H104M1 23H6V37H1M104 23H99V37H104"/><circle cx="52.500" cy="30" r="8"/></g></svg>${half(0)}${half(1)}</div><button class="u-bt isk" data-a="inE">Начать матч</button></div>`;
};
// ---------- players without a photo ----------
let NOF = { k: '', n: 80 };
SCR.nophoto = () => {
  const fm = DB.fm || [],
    L = [];
  DB0.forEach((x, i) => {
    if (!PH[phk(x)]) L.push([x, fm[i] || 0]);
  });
  const l = L.filter(z => !NOF.k || DB.clubs[z[0][0]][7] === NOF.k).sort((a, b) => b[0][7] - a[0][7]);
  return `<div class="scr">${topT('База и картинки', DTAB('n'), `<select data-c="nfL" style="width:12rem"><option value="">Все лиги</option>${[...Object.keys(LG), ...Object.keys(POOL)].map(k => `<option value="${k}" ${NOF.k === k ? 'selected' : ''}>${lgN(k)}</option>`).join('')}</select>`)}<div class="main"><div class="pan" style="width:14rem;flex:none"><div class="pd col" style="padding-top:.9rem;gap:.9rem"><div><b class="huge" style="font-size:1.7rem">${l.length.toLocaleString('ru')}</b><br><span class="sm mut2">без фото</span></div><div><b class="huge" style="font-size:1.7rem">${l.filter(z => z[1]).length.toLocaleString('ru')}</b><br><span class="sm mut2">из них есть номер для набора лиц</span></div><p class="sm mut">Номер нужен для поиска одиночного лица на сайтах с наборами. Сохраните картинку под этим номером и загрузите её на вкладке «Картинки».</p></div></div><div class="pan g"><div class="sc" data-k="nf"><table class="t"><tr><th class="c">Рейт.</th><th>Игрок</th><th>Клуб</th><th>Номер</th><th></th></tr>${l
    .slice(0, NOF.n)
    .map(
      ([x, u]) =>
        `<tr><td class="c">${rt(x[7])}</td><td class="b6">${flag(x[3])} ${esc(x[1])}</td><td class="ell" style="max-width:10rem">${esc(SET.cyr && DB.clubs[x[0]][1] ? DB.clubs[x[0]][1] : DB.clubs[x[0]][0])}</td><td class="num mut">${u || 'нет'}</td><td class="r"><button class="b n" data-a="nfP:${encodeURIComponent(phk(x)).replace(/'/g, '%27').replace(/:/g, '%3A')}">Выбрать фото</button></td></tr>`
    )
    .join(
      ''
    )}</table>${l.length > NOF.n ? '<div class="pd"><button class="b f" data-a="nfM">Показать ещё</button></div>' : ''}</div></div></div></div>`;
};
ACT.nfL = k => {
  NOF = { k, n: 80 };
  render();
};
ACT.nfM = () => {
  NOF.n += 120;
  render(1);
};
ACT.nfP = k => {
  k = decodeURIComponent(k);
  pickF(0, f =>
    cropUI(f[0], async d => {
      await setPhoto(k, d);
      render(1);
      toast('Фото добавлено');
    })
  );
};
