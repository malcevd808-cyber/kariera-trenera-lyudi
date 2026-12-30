'use strict';
// ---------- стадионы: у каждого клуба свой вид, стройка видна по дням, новая арена, осмотр и облёт в 3D ----------
// Геометрия в lib3/stad.plan.js, осмотр в lib3/stad.entry.js. Здесь: кому какой вид, новая арена, экран std.
// В сохранение пишется только новая арена: G.kl.all[клуб].nw = { d день, t вид, v вариант, cap мест, old прежнее имя }
// и показ после стройки G.u.stq. Остальное считается по числу мест, поэтому старые карьеры открываются как есть.
const STT = {
  ot: 'Четыре разные трибуны, север в три яруса',
  shat: 'Арена под шатром на трёх мачтах',
  eng: 'Английский, трибуны стоят отдельно',
  bowl: 'Чаша под общей крышей',
  track: 'Олимпийский, с беговой дорожкой',
  bash: 'С башнями по углам',
  pyl: 'Крыша на пилонах',
  aren: 'Современная арена',
  lat: 'Крутые ярусы под открытым небом',
  pod: 'Подкова, одна сторона открыта',
  mal: 'Городской, у домов и деревьев',
};
// известные стадионы: имя из базы, вид, вариант, страна (если имя не одно на свете)
const STN = [
  [/^Олд Траффорд$/, 'ot'],
  [/Меацца/, 'bash', 0],
  [/Феррарис/, 'bash', 1],
  [/^Энфилд/, 'anf'],
  [/Сент-Джеймс Парк/, 'stj'],
  [/Эмирейтс/, 'emi'],
  [/^Этихад/, 'eti'],
  [/Тоттенхэм/, 'tot'],
  [/^Эвертон/, 'eve'],
  [/Вилла Парк/, 'avi'],
  [/Стэмфорд Бридж/, 'stb'],
  [/Крейвен Коттедж/, 'cra'],
  [/Элланд Роуд/, 'ell'],
  [/Стэдиум оф Лайт/, 'sol'],
  [/^Фалмер/, 'vic'],
  [/Бернабеу/, 'ber'],
  [/Камп Ноу/, 'cam'],
  [/Метрополитен/, 'met'],
  [/Сан-Мамес/, 'sam'],
  [/Месталья/, 'mes'],
  [/Санчес Писхуан/, 'piz'],
  [/Корнелья/, 'cor'],
  [/^Ювентус/, 'juv'],
  [/Марадона/, 'nap', 0, 'ITA'],
  [/^Олимпийский стадион/, 'rom', 0, 'ITA', 6e4],
  [/^Олимпийский стадион/, 'ber2', 0, 'GER'],
  [/Франки/, 'flo'],
  [/Альянц Арена/, 'all'],
  [/Сигнал Идуна/, 'sid'],
  [/Фельтинс/, 'vel'],
  [/МХП/, 'mhp'],
  [/Рейн Энерги/, 'kol'],
  [/Боруссия Парк/, 'bmg'],
  [/Фолькспарк/, 'ham'],
  [/Бай-Арена/, 'bay'],
  [/Везерштадион/, 'bre'],
  [/Велодром/, 'vdm'],
  [/Парк де Пренс/, 'pdp'],
  [/Олимпик Лионне/, 'lyo'],
  [/Альянц Ривьера/, 'nic'],
  [/Пьера Моруа/, 'lil'],
  [/^Фейеноорд/, 'kui'],
  [/Йохан Кройф/, 'ajx'],
  [/Селтик Парк/, 'cel'],
  [/Айброкс/, 'ibr'],
  [/да Луш/, 'luz'],
  [/Алваладе/, 'alv'],
  [/Драгао/, 'drg'],
  [/Брага Мунисипал/, 'brg'],
  [/Бешикташ Арена/, 'bes'],
  [/Тюрк Телеком/, 'gal'],
  [/Сараджоглу/, 'fen'],
  [/Абдалла Спортс/, 'kaa'],
  [/Маракана/, 'mrc'],
  [/Минейран/, 'mnr'],
  [/Бомбонера/, 'bom'],
  [/Монументаль Ривер/, 'mon'],
  [/Хуан Доминго Перон/, 'rac'],
  [/Ацтека/, 'azt'],
  [/Бе-бе-уве-а/, 'mty'],
  [/Омнилайф/, 'vol'],
  [/Мерседес-Бенц/, 'atl', 0, 'USA'],
  [/Би-Си Плэйс/, 'bcp'],
  [/Люмен/, 'lum'],
  [/Солджер/, 'sld'],
  // остальным известен только общий вид, вариант подбирается ниже
  [/Филипс|Арена Львов/, 'pyl', 1],
  [/^Олимпийский|Olimpiyskiy|Азади|Ядегар|Картуха|Абд аль-Азиз|Бентегоди|Эуганео|Авеланжа|Макс-Морлок|Даль-Ара|Гран-Канария|Пахтакор|Виа дель Маре|Барбера|Мосон|Полюд|Морумби|Вильдпарк|Кемпес/, 'track'],
  [/Арена Гремио|Neo Química|Альянс Парке|Суйта|Arena MRV|Фонте-Нова|Арамко|Байшада|Фишт|Айя-София/, 'aren'],
  [/Дойче Банк|Национальный стадион|Ред Булл Арена|Фрица Вальтера/, 'bowl'],
  [/Амальфитани|Дуко|Castelão|Либертадорес|Арройито|Караискакис/, 'lat'],
  [/Банк оф Америка|Янки/, 'pod'],
];
const stFam = (n, cc, cap) => STN.find(q => q[0].test(n) && (!q[3] || q[3] === cc) && (!q[4] || cap >= q[4]));
// по стране, если имени в списке нет
const STC = {
  ENG: 'eng eng eng bowl eng pod',
  SCO: 'eng eng bowl',
  WAL: 'eng bowl',
  IRL: 'eng pod',
  GER: 'bowl eng pyl bowl aren',
  AUT: 'bowl aren track',
  SUI: 'aren bowl track',
  ESP: 'lat bowl eng lat aren',
  ITA: 'track bowl lat track bash',
  FRA: 'bowl eng aren track',
  NED: 'bowl eng bowl pyl',
  BEL: 'eng bowl pod',
  POR: 'lat bowl aren',
  TUR: 'aren bowl aren track',
  KSA: 'track aren bowl',
  USA: 'pod aren pod bowl',
  MEX: 'lat bowl aren',
  BRA: 'lat track aren bowl',
  ARG: 'lat lat pod lat',
};
let stM = null;
// вид каждого клуба базы. В одной лиге и в одной стране одинаковых фасадов нет, пока хватает вариантов.
// Зависит только от базы, поэтому у клуба он всегда один и тот же
function stAll() {
  stM = {};
  const used = {};
  for (const x of DB.clubs) {
    const n = x[8] || '',
      cc = x[10],
      cap = x[9] || 9000,
      h = hash('стадион' + x[0]),
      f = stFam(n, cc, cap),
      L = (STC[cc] || 'bowl eng track pod lat aren').split(' ');
    let t = f ? f[1] : cap < 8000 ? 'mal' : L[h % L.length],
      v = f && f[2] != null ? f[2] : null;
    if (f && !STT[f[1]]) v = 0;
    if (v === null) {
      const own = [x[7], cc].filter(Boolean),
        busy = q => own.some(g => used[g + q]),
        take = q => own.forEach(g => (used[g + q] = 1));
      let a = 0,
        b = (h >>> 7) % 10;
      const A = t === 'mal' ? 6 : 10,
        B = t === 'mal' ? 5 : 10;
      b %= B;
      // сначала ищем свободный фасад этого вида, потом другую крышу, потом другой вид
      for (let i = 0; i < 60; i++) {
        a = ((h >>> 4) + i) % A;
        if (i >= A) b = ((h >>> 7) + Math.floor(i / A)) % B;
        if (!busy(i < A ? t + a : t + a + '/' + b)) break;
        if (i === 9 && t !== 'mal' && !f)
          for (const q of L) {
            const e = [...Array(10).keys()].map(j => ((h >>> 4) + j) % 10).find(j => !busy(q + j));
            if (e == null) continue;
            t = q;
            a = e;
            i = 99;
            break;
          }
      }
      take(t + a);
      take(t + a + '/' + b);
      v = a + b * 10 + ((h >>> 11) % 6) * 100;
    }
    stM[x[0]] = { t, v };
  }
}
function stKind(c) {
  if (!stM) stAll();
  const x = stM[c.k0];
  if (x) return { ...x };
  const s = G && G.kl && G.kl.all && G.kl.all[c.i],
    h = hash('стадион' + (c.k0 || c.n)),
    L = (STC[c.dn] || 'bowl eng track pod lat aren').split(' ');
  return { t: (s ? s.cap0 : c.cap || 9000) < 8000 ? 'mal' : L[h % L.length], v: (h >>> 4) % 600 };
}
const stP = x => clamp((G.d - x.s) / Math.max(1, x.u - x.s), 0, 1);
// вид стадиона клуба на сегодня, вместе со стройкой
function stOf(c) {
  const s = G && G.kl && G.kl.all && G.kl.all[c.i],
    k = stKind(c),
    n = s && s.nw,
    w = s && s.pj.find(x => x.k === 'st'),
    q = n ? { t: n.t, v: n.v, cap0: n.cap, cap: c.cap } : { t: k.t, v: k.v, cap0: s ? s.cap0 : c.cap, cap: c.cap };
  q.cap = q.cap || 9000;
  q.cap0 = q.cap0 || q.cap;
  if (w) q.w = w.nw ? { nw: 1, t: w.t, cap: w.cap, p: stP(w) } : { cap: c.cap + w.seats, p: stP(w) };
  return q;
}
// матч: дома свой стадион, финал на большом нейтральном
function stMatch(f, H) {
  if (!f.n) return stOf(H);
  const v = typeof venue === 'function' ? venue(f) : '',
    h = hash('поле' + v),
    q = { cap: 75500, cap0: 75500, v: h % 100 };
  if (/Уэмбли/.test(v)) return { ...q, t: 'wem', v: 0, cap: 90000, cap0: 90000, arch: 1 };
  if (/Франс/.test(v)) return { ...q, t: 'sdf', v: 0 };
  // имена финальных арен отличаются от имён в базе
  const al = [[/Метрополитано/, 'met'], [/Бешикташ Парк/, 'bes'], [/Олимпико, Рим/, 'rom'], [/Де Кёйп/, 'kui'], [/Кинг Фахд/, 'rom']].find(x => x[0].test(v));
  if (al) return { ...q, t: al[1], v: 0 };
  const n = stFam(v, /Берлин/.test(v) ? 'GER' : /Рим/.test(v) ? 'ITA' : '', 75500);
  if (n) return { ...q, t: n[1], v: n[2] ?? (STT[n[1]] ? q.v : 0) };
  return { ...q, t: /Олимп|Жамор|Бодуэна/.test(v) ? 'track' : ['aren', 'bowl', 'pyl'][h % 3] };
}

// ---------- новая арена ----------
const stMU = c => c.k0 === 'Manchester United';
function stNew() {
  const s = kl(),
    c = uc();
  if (s.nw) return null;
  const cap = stMU(c) ? 100000 : clamp(Math.round(Math.max(c.cap * 1.12, s.cap0 * 1.38) / 500) * 500, 8000, 1.05e5),
    all = kRnd(cap * kPrice(c) * 62),
    cost = kRnd(all / 4);
  return { k: 'st', nw: 1, n: 'Новый стадион', cap, seats: cap - c.cap, days: 730, shut: 0, cost, all: cost * 4, full: cap < c.cap * 1.03, t: stMU(c) ? 'shat' : 'aren', v: hash('арена' + c.k0) % 12 };
}
KST.push(['Новый стадион', 0, 730, 0]);
{
  const f = kStand;
  kStand = i => (i === 3 ? stNew() : f(i));
  const st = kStart;
  kStart = x => {
    st(x);
    if (!x.nw) return;
    // платим четырьмя равными частями: первая сейчас, остальные по ходу стройки
    const p = kl().pj[kl().pj.length - 1];
    Object.assign(p, { nw: 1, t: x.t, v: x.v, cap: x.cap, part: x.cost, paid: 1 });
  };
  const dn = kDone;
  kDone = (s, c, x) => {
    if (x.nw) x.seats = x.cap - c.cap;
    dn(s, c, x);
    if (x.k !== 'st') return;
    if (x.nw) s.nw = { d: G.d, t: x.t, v: x.v, cap: x.cap, old: c.st || '' };
    G.u.stq = { nw: x.nw ? 1 : 0, cap: c.cap };
  };
  const e = endDay;
  endDay = () => {
    e();
    if (!G || !G.u || G.u.sacked || !G.kl || !G.kl.all || !G.kl.all[G.u.club]) return;
    const x = G.kl.all[G.u.club].pj.find(q => q.nw);
    if (!x || x.paid >= 4 || stP(x) < x.paid / 4) return;
    if (uc().bal >= x.part) {
      fin('kb', -x.part);
      x.paid++;
      x.wait = 0;
      msg('Президент клуба', 'Стройка идёт дальше', `Заплатили ${x.paid}-й взнос из четырёх за новый стадион: ${money(x.part)}.`);
    } else {
      // денег нет: работы стоят, срок сдвигается
      x.s++;
      x.u++;
      if (!x.wait) {
        x.wait = 1;
        msg('Президент клуба', 'Новый стадион ждёт денег', `На очередной взнос нужно ${money(x.part)}. Пока столько на счету нет, рабочие стоят.`);
      }
    }
  };
  const w = stopWhy;
  stopWhy = b => stShow() || w(b);
}
function stShow() {
  const q = G && G.u && G.u.stq;
  if (!q || G.u.sacked) return false;
  G.u.stq = null;
  if (SET.p3 === 0) return false;
  ADV.on = false;
  NAV = [
    { s: 'hub', a: { t: 'main' } },
    { s: 'std', a: { q } },
  ];
  render();
  saveGame();
  return true;
}
const stStage = (nw, p) =>
  (nw
    ? [[0.1, 'Роют котлован'], [0.35, 'Поднимают первый ярус'], [0.58, 'Строят верхние ярусы'], [0.74, 'Ставят кресла'], [0.97, 'Закрывают крышу']]
    : [[0.1, 'Готовят площадку'], [0.4, 'Ставят каркас'], [0.65, 'Заливают ярусы'], [0.88, 'Крепят кресла'], [0.97, 'Закрывают крышу']]
  ).find(x => p < x[0])?.[1] || 'Последние работы';

// новая сцена стадиона. Ставим её на учёт в oblik.js: пока она открыта, портреты не рисуются и вторая 3D-сцена не появляется
function stScene() {
  if (typeof OBH !== 'undefined') OBH.stop();
  const S = new TRX.Stadion(document.createElement('canvas'), 'img/pole3/');
  if (typeof OB !== 'undefined') {
    OB.busy();
    OB.on.push(S);
  }
  return S;
}

// ---------- экран ----------
const ST3 = {
  k: 0,
  S: null,
  night: 0,
  pv: null,
  on() {
    return cur().s === 'std' && $('#st3');
  },
  club() {
    const a = cur().a || {};
    return C(a.id == null ? G.u.club : +a.id);
  },
  html() {
    const c = this.club(),
      q = cur().a.q;
    return `<div class="scr prs st3 ${q ? 'fl' : ''}" id="st3"><div class="pr3" id="pr3"></div><div class="tk-ld" id="tkl">${badge(c)}<b class="wd">${esc(c.st || 'Стадион')}</b><i><u id="tkp"></u></i></div>${
      q
        ? `<div class="st3-q"><small>${q.nw ? 'Новый стадион открыт' : 'Стройка закончена'}</small><b class="wd">${esc(q.nw ? cn(c) : c.st || cn(c))}</b><span>${kNum(q.cap)} мест</span></div><div class="st3-b" id="st3b"></div>`
        : `<header class="u-hd"><button class="u-bk" data-a="back" aria-label="Назад">${uSv('<path d="M14.500 5 8 12l6.500 7"/>')}<span>Назад</span></button><b class="u-tt">${esc(c.st || 'Стадион')}</b></header><div class="st3-i sc" id="st3i" data-k="st3"></div><div class="st3-b" id="st3b"></div>`
    }</div>`;
  },
  async load() {
    const at = this.at;
    this.close();
    const k = ++this.k,
      ok = () => {
        if (k !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#tkp');
        if (e) e.style.transform = `scaleX(${v})`;
      },
      c = this.club(),
      q = cur().a.q;
    this.pv = null;
    try {
      bar(0.15);
      await trxLib();
      ok();
      bar(0.45);
      // даём экрану показать полоску
      await new Promise(r => setTimeout(r, 30));
      const S = stScene(),
        cv = S.r.domElement,
        s = G.kl && G.kl.all && G.kl.all[c.i];
      this.S = S;
      this.std = stOf(c);
      await S.init({
        wx: { t: this.night ? 'night' : 'day', w: '', c: 14 },
        c1: c.c1,
        c2: c.c2,
        a1: '#333333',
        ink: ink(c.c1),
        name: c.n,
        ab: c.ab,
        sign: stMU(c) && !(s && s.nw) ? 'Old Trafford' : c.st || c.n,
        cup: '',
        seed: 1 + (hash('город' + (c.k0 || c.n)) % 9000),
        old: s && s.nw ? stKind(c).t : '',
        oldPitch: s && s.nw,
        lot: c.i === G.u.club && !(s && s.nw),
        std: this.std,
      });
      ok();
      bar(0.9);
      $('#pr3').appendChild(cv);
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      if (at && at.i === c.i && !q) Object.assign(S.v, at.v);
      S.mode(q ? 'fly' : 'out');
      S.flyT = 17;
      S.warm();
      S.render(0.001);
      bar(1);
      $('#tkl')?.classList.add('off');
      this.last = this.ft = this.fn = 0;
      if (!q) this.touch();
      this.draw();
      requestAnimationFrame(x => this.loop(x, S));
    } catch (e) {
      if (e !== PRS) console.warn('stadion 3d', e);
      if (k !== this.k) return;
      this.close();
      if (e !== PRS && cur().s === 'std') {
        back();
        toast('Стадион в 3D сейчас не открылся.');
      }
    }
  },
  fit() {
    const S = this.S,
      h = $('#pr3');
    if (!S || !h) return;
    const w = h.clientWidth || innerWidth,
      g = h.clientHeight || innerHeight;
    S.r.setPixelRatio(1);
    S.r.setSize(Math.round(w * this.q), Math.round(g * this.q), false);
    S.r.domElement.style.cssText = 'width:100%;height:100%;display:block';
    S.c.aspect = w / g;
    S.c.updateProjectionMatrix();
  },
  // один палец поворачивает, два приближают
  touch() {
    const e = $('#st3'),
      T = new Map();
    let d0 = 0;
    const gap = () => {
      const [a, b] = [...T.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    e.addEventListener('pointerdown', v => {
      if (v.target.closest('button,.st3-i')) return;
      T.set(v.pointerId, { x: v.clientX, y: v.clientY });
      if (T.size === 2) d0 = gap();
    });
    e.addEventListener('pointermove', v => {
      const t = T.get(v.pointerId),
        S = this.S;
      if (!t || !S) return;
      const dx = v.clientX - t.x,
        dy = v.clientY - t.y;
      t.x = v.clientX;
      t.y = v.clientY;
      if (T.size === 2) {
        const d = gap();
        if (d0 > 0 && d > 0) S.zoom(d0 / d);
        d0 = d;
      } else S.drag(dx / innerWidth, dy / innerHeight);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, v => T.delete(v.pointerId));
    e.addEventListener('wheel', v => this.S && this.S.zoom(v.deltaY > 0 ? 1.08 : 0.93), { passive: true });
  },
  draw() {
    const S = this.S,
      c = this.club(),
      own = c.i === G.u.club && !G.u.sacked,
      q = cur().a.q,
      b = $('#st3b'),
      m = S ? (S.pin ? 'site' : S.m) : 'out',
      ch = (n, a, on) => `<button class="u-bt ${on ? 'w' : ''}" data-a="${a}">${n}</button>`;
    if (!b) return;
    if (q) {
      b.innerHTML = this.name ? this.name : `<button class="u-bt w pri" data-a="stQ">Дальше</button>`;
      return;
    }
    const w = this.std.w;
    b.innerHTML = [
      ch('Снаружи', 'stM:out', m === 'out'),
      w && w.nw ? ch('Стройка', 'stM:site', m === 'site') : '',
      ch('С поля', 'stM:in', m === 'in'),
      ch('С трибуны', 'stM:tri', m === 'tri'),
      ch('Облёт', 'stM:fly', m === 'fly'),
      ch(this.night ? 'Днём' : 'Вечером', 'stN', 0),
    ].join('');
    const L = [];
    L.push(`<b class="wd">${kNum(c.cap)}</b><small>мест. ${STT[this.std.t] || (TRX.STGR && TRX.STGR[this.std.t]) || ''}</small>`);
    if (w) {
      const x = kl().pj.find(y => y.k === 'st');
      if (own && x)
        L.push(`<h3>${x.n}</h3>${uBar(stStage(x.nw, stP(x)), stP(x) * 100, `ещё ${kDl(x.u)}`)}<p>${x.nw ? `Будет ${kNum(x.cap)} мест. Взносов заплачено: ${x.paid} из 4.` : `Прибавится ${kNum(x.seats)} мест, сейчас закрыто ${kNum(x.shut)}.`}</p>`);
    } else if (own) {
      L.push('<h3>Примерить стройку</h3>');
      KST.forEach((_, i) => {
        const x = kStand(i);
        if (!x || x.full) return;
        L.push(
          `<button class="kl-w ${this.pv === i ? 'on' : ''}" data-a="stV:${i}"><span><b>${x.n}</b><small>${x.nw ? `${kNum(x.cap)} мест, 4 взноса` : `+${kNum(x.seats)} мест`}, ${Math.round(x.days / 30.4)} мес.</small></span><b class="wd">${money(x.nw ? x.all : x.cost)}</b></button>`
        );
      });
      if (L.length < 3) L.push('<p>Больше мест здесь построить нельзя.</p>');
      if (this.pv !== null) L.push(`<div class="kb-bs"><button class="u-bt w pri" data-a="kAsk:st:${this.pv}">Попросить президента</button><button class="u-bt" data-a="stV:x">Как сейчас</button></div>`);
    }
    $('#st3i').innerHTML = L.join('');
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
        if (m > 30 && this.q > 0.65) {
          this.q = Math.max(0.6, this.q * 0.8);
          this.fit();
        }
      }
    }
    S.render(clamp(raw / 1000, 0, 0.07));
    if (S.m === 'out') this.at = { i: this.club().i, v: { yaw: S.v.yaw, pit: S.v.pit, r: S.v.r } };
    if (S.flown) {
      S.flown = 0;
      S.mode(cur().a.q ? 'out' : 'in');
      this.draw();
    }
  },
  close() {
    this.k++;
    const s = this.S;
    this.S = null;
    this.name = null;
    if (s) {
      try {
        s.free();
      } catch (e) {}
    }
  },
};
SCR.std = () => ST3.html();
SCR.std.after = () => ST3.load();
window.addEventListener('resize', () => ST3.S && ST3.fit());
ACT.stGo = (...a) => {
  if (SET.p3 === 0) return toast('3D-сцены выключены в настройках.');
  ST3.night = 0;
  go('std', a.length > 1 ? { id: +a[0] } : {});
};
ACT.stM = m => {
  const S = ST3.S;
  if (!S) return;
  S.pin = m === 'site' ? TRX.STSITE : null;
  S.mode(m === 'site' ? 'out' : m);
  ST3.draw();
};
ACT.stN = () => {
  ST3.night = ST3.night ? 0 : 1;
  ST3.load();
};
// примерка: тот же стадион, каким он станет
ACT.stV = i => {
  const S = ST3.S;
  if (!S) return;
  const x = i === 'x' ? null : kStand(+i),
    s = ST3.std;
  ST3.pv = x ? +i : null;
  S.make(!x ? s : x.nw ? { ...s, w: { nw: 1, t: x.t, cap: x.cap, p: 1, v: x.v } } : { ...s, cap: s.cap + x.seats });
  S.pin = x && x.nw ? TRX.STSITE : null;
  S.mode('out');
  if (x && !x.nw) S.v.yaw = s.t === 'ot' ? 0.45 : Math.PI + 0.5;
  S.idle = 0;
  ST3.draw();
};
// после открытия новой арены тренер выбирает ей имя
ACT.stQ = () => {
  const q = cur().a.q,
    s = kl(),
    c = uc();
  if (!q || !q.nw || !s.nw || s.nw.nm) return home('main');
  const L = stMU(c) ? ['Новый Траффорд', 'Юнайтед Арена', s.nw.old] : ['Новая арена', `Арена «${cn(c)}»`, s.nw.old];
  uSheet(
    'Как назовём стадион?',
    L.filter(Boolean).map((n, i) => ({
      n: esc(n),
      s: i === L.length - 1 ? 'оставить прежнее имя' : '',
      f: () => {
        s.nw.nm = n;
        c.st = n;
        saveGame();
        home('main');
      },
    })),
    `${kNum(c.cap)} мест`
  );
};
{
  const f = back;
  back = () => {
    if (cur().s === 'std' && cur().a.q && !$('.modal')) {
      ACT.stQ();
      return true;
    }
    return f();
  };
}
kScr('kst', h =>
  h.replace(
    '<h3>Расширение</h3>',
    '<button class="kl-w st3-go" data-a="stGo"><span><b>Осмотреть стадион в 3D</b><small>Снаружи, с поля и с трибуны. Можно примерить стройку</small></span><b class="wd">Открыть</b></button><h3>Расширение</h3>'
  )
);
kScr('club', (h, a) => (C(a.id) && C(a.id).c1 ? h.replace('</footer>', `<button data-a="stGo:${a.id}">Стадион</button></footer>`) : h));
