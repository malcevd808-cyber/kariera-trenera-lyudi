'use strict';
// ---------- pre-match ----------
SCR.pre = () => {
  const f = userFx();
  if (!f) {
    NAV = [{ s: 'hub', a: { t: 'main' } }];
    return SCR.hub({ t: 'main' });
  }
  fixTac();
  const T = [tacOf(f.h), tacOf(f.a)],
    cl = [C(f.h), C(f.a)],
    u = f.h === G.u.club ? 0 : 1,
    k = kits(cl[0], cl[1]);
  const S = T.map(t => strength(t.f, t.xi)),
    st = i =>
      T[i].xi
        .filter(x => x != null)
        .map(P)
        .filter(p => p.pos[0] !== 'GK')
        .sort((a, b) => b.o - a.o)[0];
  const l1 = f.l1 != null ? G.fx[f.l1] : null,
    sd = i => {
      const l = LG[cl[i].lg] && G.tb[cl[i].lg][cl[i].i],
        p = st(i);
      return `<div class="g" style="position:relative;max-width:${TN(17, 20)}rem"><img alt="" style="position:absolute;bottom:-.8rem;${i ? 'right' : 'left'}:-1rem;height:${TN(19.5, 27.5)}rem;${i ? 'transform:scaleX(-1)' : ''}" src="${kitImg('hero', { ...cl[i], ab: i ? '' : cl[i].ab }, { w: 620, k: k[i], no: p ? p.no : '' })}"><div style="position:absolute;${i ? 'left' : 'right'}:0;bottom:.2rem;width:8.6rem;${i ? 'padding-left:.7rem' : 'text-align:right;padding-right:.7rem'}"><span class="sm mut">Лидер</span><br><b class="cd" style="font-size:1.04rem">${p ? esc(sn(p)) : ''}</b><div style="margin-top:.2rem">${p ? rt(p.o) : ''}</div>${l && l[7] ? `<div style="margin-top:.4rem">${fm(l[7])}</div>` : ''}</div></div>`;
    };
  const cmp = (n, a, b) =>
    `<div class="st" style="padding:.16rem 0;grid-template-columns:2rem 1fr 2rem"><b>${Math.round(a)}</b><div class="x">${n}<div class="y"><i style="width:${50 + (a - b) * 2.2}%;background:var(--act)"></i><i style="flex:1;background:rgba(255,255,255,.35)"></i></div></div><b>${Math.round(b)}</b></div>`;
  return `<div class="scr">${top_(kName(f.k), `<span class="sm mut">${[rName(f), venue(f), `${WXN[wxOf(f).w].toLowerCase()}, ${wxOf(f).c > 0 ? '+' : ''}${wxOf(f).c}°`].filter(Boolean).map(esc).join(', ')}${l1 ? `, первый матч ${l1.s[1]}:${l1.s[0]}` : ''}</span>`)}<div class="main" style="gap:0;justify-content:space-between">${sd(0)}<div class="col" style="width:${TN(14.5, 16)}rem;flex:none;gap:${TN(0.45, 0.8)}rem;justify-content:${TN('flex-end', 'center')}"><div class="vs" style="align-items:flex-start"><div class="c" style="width:5.5rem">${badge(cl[0], 'l').replace('class="bdg l', 'style="margin:0 auto" class="bdg l')}<b class="cd" style="font-size:0.847rem">${esc(cn(cl[0]))}</b></div><div class="c g" style="height:5.4rem;margin-top:-.4rem">${tro(f.k === 'FR' ? uc().lg : f.k, '', 'data-flat="1"')}</div><div class="c" style="width:5.5rem">${badge(cl[1], 'l').replace('class="bdg l', 'style="margin:0 auto" class="bdg l')}<b class="cd" style="font-size:0.847rem">${esc(cn(cl[1]))}</b></div></div><div class="pan" style="padding:.4rem .8rem;flex:none">${cmp('Атака', S[0].a, S[1].a)}${cmp('Центр', S[0].m, S[1].m)}${cmp('Оборона', S[0].d, S[1].d)}<div class="row sm mut" style="justify-content:space-between"><span>${T[0].f}</span><span>${T[1].f}</span></div></div><button class="b p pri" style="min-height:3rem;font:900 0.99rem/1 var(--wd);text-transform:uppercase" data-a="play">Начать матч</button><div class="row pb3"><button class="b" data-a="go:tac">Тактика</button><button class="b" data-a="pressPre" ${f.pr ? 'disabled' : ''}>Пресса</button><button class="b" data-a="simM">Рассчитать</button></div></div>${sd(1)}</div></div>`;
};
// ---------- live match ----------
const MV = {
  m: null,
  v: null,
  raf: 0,
  paused: true,
  start(f) {
    const T = [tacOf(f.h), tacOf(f.a)].map(t => JSON.parse(JSON.stringify(t))),
      u = f.h === G.u.club ? 0 : 1;
    const o = { user: u, len: MTD * (SET.len || 1) };
    if (f.l1 != null) {
      const l = G.fx[f.l1].s;
      o.agg = [l[1], l[0]];
    }
    this.f = f;
    this.m = new Match(f, T, o);
    this.m.onGoal = (i, a) => this.goal(i, a);
    TX = null;
    this.paused = false;
    this.tx = 0;
    this.lm = '';
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'match', a: {} },
    ];
    render();
  },
  mount() {
    const m = this.m;
    compVars(this.f.k);
    this.v = new View($('#mv'), m);
    window.onresize = () => {
      if (cur().s === 'match' && this.v) this.v.size();
    };
    this.hud(1);
    SFX.on();
    if (m.t === 0 && m.half === 1 && !LDG.e) SFX.whistle(1);
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(t => this.loop(t));
    if (m.brk) this.brk();
  },
  loop(t) {
    if (cur().s !== 'match') return SFX.off();
    this.raf = requestAnimationFrame(t => this.loop(t));
    let dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    const m = this.m;
    if (!this.paused && !m.over && !m.brk) {
      this.acc = (this.acc || 0) + dt * SET.spd;
      let n = 0;
      const p0 = m.b.m,
        d0 = m.dead;
      while (this.acc >= 1 / 40 && n++ < 16) {
        m.step(1 / 40);
        this.acc -= 1 / 40;
        if (m.brk || m.over || m.need) break;
      }
      if (n >= 16) this.acc = 0;
      if (SET.spd <= 2 && m.b.m !== p0 && (m.b.m === 'pass' || m.b.m === 'shot'))
        SFX.kick(m.b.m === 'shot' ? 1.5 : 0.8);
      // our shot and no goal: the stands sigh
      if (m.st.sh[m.usr] !== this.shn) {
        this.shn = m.st.sh[m.usr];
        const g = m.s[m.usr];
        if (this.shn && SET.spd <= 2)
          setTimeout(
            () => this.m === m && !m.over && !(m.cel > 0) && m.s[m.usr] === g && SFX.say('oh', 0.34),
            1500
          );
      }
      if (m.dead && m.dead !== d0 && (m.dead.k === 'FK' || m.dead.k === 'PK'))
        SFX.whistle(m.dead.k === 'PK' ? 1 : 0);
      SFX.lvl(m.cel > 0 ? 0.42 : 0.05 + m.danger * 0.13);
      if (m.need) {
        this.paused = true;
        this.msgp = `${m.need.nm} травмирован. Выберите замену или оставьте его на поле.`;
        m.need = null;
        this.panel('tac');
      }
    }
    this.v.draw(this.paused ? 0 : dt);
    this.hud();
    if (m.brk && !this.ov) {
      this.brk();
    }
    if (m.over && !this.done) {
      this.done = 1;
      this.end();
    }
  },
  hud(f) {
    const m = this.m,
      c = m.clock();
    if (f || c !== this.lc) {
      this.lc = c;
      const e = $('#ck');
      if (e) e.textContent = c.includes('+') ? c + '′' : c + '′';
    }
    const s = m.s[0] + ':' + m.s[1];
    if (f || s !== this.ls) {
      this.ls = s;
      const e = $('#sc');
      if (e) e.textContent = m.s[0] + ' : ' + m.s[1];
    }
    const l = m.log[0];
    if (l && l !== this.ll) {
      this.ll = l;
      const e = $('#cm');
      if (e) {
        e.className = 'cm' + (l.k === 'g' ? ' g' : '');
        e.innerHTML = `<b>${l.m}′</b><span>${esc(l.t)}</span>`;
        this.lt = performance.now();
      }
    } else if (this.lt && performance.now() - this.lt > 4200) {
      this.lt = 0;
      $('#cm')?.classList.add('off');
    }
  },
  goal(i, a) {
    if (i === this.m.usr) SFX.goal();
    else {
      SFX.whistle(1);
      SFX.say('oh', 0.6);
    }
    const c = this.v.k[i],
      e = $('#gl');
    if (!e) return;
    const th = compTh(this.f.k);
    e.innerHTML = `<div class="gb" style="--gc:${c.c};--gt:${ink(c.c)};--g2:${th ? th.b : c.d}">${a.p ? face(a.p, 'gf') : ''}<span><span class="huge">Гол!</span><br><b class="cd">${esc(a.nm)}</b> <i>${this.m.clock()}′</i></span>${badge(C(i ? this.f.a : this.f.h), 'm')}</div>`;
    mountKl();
    clearTimeout(this.gt);
    this.gt = setTimeout(
      () => {
        e.innerHTML = '';
      },
      Math.max(900, 2300 / Math.sqrt(SET.spd))
    );
  },
  pause(op) {
    this.paused = true;
    this.panel('stat');
  },
  resume() {
    this.ov = 0;
    this.msgp = '';
    $('#ov').innerHTML = '';
    this.paused = false;
    this.last = performance.now();
  },
  stats() {
    const m = this.m,
      s = m.st,
      tp = s.pos[0] + s.pos[1],
      po = Math.round((s.pos[0] / tp) * 100),
      k = this.v.k,
      r = (n, a, b, x) => {
        const t = +a + +b || 1;
        return `<div class="st"><b>${x ? x(a) : a}</b><div class="x">${n}<div class="y"><i style="width:${(a / t) * 100}%;background:${k[0].c};box-shadow:0 0 0 1px rgba(0,0,0,.25)"></i><i style="flex:1;background:${k[1].c};box-shadow:0 0 0 1px rgba(0,0,0,.25)"></i></div></div><b>${x ? x(b) : b}</b></div>`;
      };
    return (
      r('Владение, %', po, 100 - po) +
      r('Удары', s.sh[0], s.sh[1]) +
      r('В створ', s.so[0], s.so[1]) +
      r('Ожидаемые голы', s.xg[0], s.xg[1], v => (+v).toFixed(1).replace('.', ',')) +
      r(
        'Точность паса, %',
        Math.round((s.pc[0] / Math.max(1, s.pa[0])) * 100),
        Math.round((s.pc[1] / Math.max(1, s.pa[1])) * 100)
      ) +
      r('Угловые', s.co[0], s.co[1]) +
      r('Фолы', s.fo[0], s.fo[1]) +
      r('Жёлтые карточки', s.y[0], s.y[1])
    );
  },
  panel(k) {
    const m = this.m;
    this.ov = k;
    this.paused = true;
    if (!TX || TX.m !== m) txOpen(m);
    const nav = `<div class="tabs"><button class="${k === 'stat' ? 'on' : ''}" data-a="mvP:stat">Матч</button><button class="${k === 'tac' ? 'on' : ''}" data-a="mvP:tac">Тактика и замены</button></div>`;
    const hd = `<div class="top" style="padding:0">${nav}<div class="sp"></div><b class="big">${m.s[0]}:${m.s[1]}</b><span>${m.clock()}′</span><button class="b w" data-a="mvR">Продолжить матч</button></div>`;
    $('#ov').innerHTML =
      `<div class="ov" style="flex-direction:column;gap:0;padding-top:0;padding-left:calc(.8rem + env(safe-area-inset-left));padding-right:calc(.8rem + env(safe-area-inset-right))">${hd}${this.msgp ? `<p style="color:#F2C230;padding-bottom:.4rem">${esc(this.msgp)}</p>` : ''}<div class="row g" style="align-items:stretch;min-height:0;gap:.6rem">${
        k === 'tac'
          ? tacUI()
          : `<div class="pan g"><div class="ph"><h3>Статистика</h3></div><div class="sc">${this.stats()}</div></div><div class="pan g"><div class="ph"><h3>События</h3></div><div class="sc" data-k="lg">${m.log.map(l => `<div class="li" style="min-height:1.9rem;padding:.25rem .8rem"><b class="cd" style="width:2.600rem">${l.m}′</b><span class="g ${l.k ? 'b6' : ''}">${esc(l.t)}</span></div>`).join('')}</div></div><div class="pan" style="width:11rem"><div class="ph"><h3>Игроки</h3></div><div class="sc">${m
              .team(m.usr)
              .sort((a, b) => a.s - b.s)
              .map(
                a =>
                  `<div class="li" style="min-height:1.9rem;padding:.2rem .6rem"><span class="g ell sm">${a.yc ? '<b style="color:#FFD23F">■</b> ' : ''}${esc(a.nm)}</span><b class="sm" style="color:${vcol(a.en)}">${Math.round(a.en)}</b><b class="cd" style="width:1.9rem;text-align:right;font-size:0.809rem">${m.rat[a.id].toFixed(1).replace('.', ',')}</b></div>`
              )
              .join('')}</div></div>`
      }</div></div>`;
  },
  brk() {
    const m = this.m;
    this.ov = 'brk';
    this.paused = true;
    SFX.whistle(2);
    SFX.lvl(0.05);
    const df = m.s[m.usr] - m.s[1 - m.usr];
    if (df > 0) setTimeout(() => SFX.say('krik', 0.28, 4), 900);
    const T =
      m.brk === 'ht'
        ? [
            ['Поддержать', 'Отличная работа, продолжаем в том же духе'],
            ['Собрать', 'Спокойно, каждый знает свою задачу'],
            ['Встряхнуть', 'Я жду от вас намного большего'],
          ]
        : null;
    $('#ov').innerHTML =
      `<div class="ov" style="align-items:stretch;padding-left:calc(.8rem + env(safe-area-inset-left));padding-right:calc(.8rem + env(safe-area-inset-right))"><div class="pan g"><div class="ph"><h2 class="g">${{ ht: 'Перерыв', et: 'Дополнительное время', et2: 'Второй дополнительный тайм' }[m.brk]}</h2><b class="big">${m.s[0]}:${m.s[1]}</b></div><div class="sc">${this.stats()}</div></div><div class="pan g"><div class="ph"><h3>${T ? 'Что скажете в раздевалке?' : 'Осталось дожать'}</h3></div><div class="sc pd col">${T ? T.map((x, i) => `<button class="b" style="height:auto;padding:.5rem .8rem;white-space:normal;justify-content:flex-start;text-align:left;display:block" data-a="mvT:${i}:${df}"><b class="b6">${x[0]}</b><br><span class="sm">${x[1]}</span></button>`).join('') : '<p>Силы на исходе. Проверьте замены перед продолжением.</p>'}<div id="tt" class="b6"></div><div class="row"><button class="b g" data-a="mvP:tac">Тактика</button><button class="b p g" data-a="mvN">Продолжить</button></div></div></div></div>`;
  },
  async skip() {
    const m = this.m;
    this.paused = true;
    this.ov = 'skip';
    $('#ov').innerHTML =
      '<div class="ov" style="display:grid;place-items:center;color:#fff"><b class="big">Рассчитываем концовку…</b></div>';
    m.autoU = true;
    const hs = m.onGoal;
    m.onGoal = null;
    await new Promise(r => setTimeout(r, 30));
    let n = 0;
    while (!m.over && n < 60000) {
      const t = performance.now();
      while (!m.over && performance.now() - t < 60) {
        m.step(1 / 20);
        n++;
        if (m.brk) m.next();
      }
      await new Promise(r => setTimeout(r, 0));
    }
    if (!m.over) m.fin();
    this.ov = 0;
    if (cur().s === 'match' && !this.done) {
      this.done = 1;
      this.end();
    }
  },
  end() {
    const m = this.m,
      f = this.f;
    SFX.whistle(3);
    {
      // the stands say goodbye: joy after a win, whistles after a defeat at home
      const df = m.s[m.usr] - m.s[1 - m.usr];
      if (df > 0) setTimeout(() => SFX.say('krik', 0.5), 700);
      else if (df < 0 && !m.usr) setTimeout(() => SFX.say('svist', 0.32), 900);
    }
    setTimeout(() => SFX.off(), 4200);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.v && this.v.draw(0);
    if (m.pks) {
      this.paused = true;
      const h = i =>
        m.pks
          .filter(k => k.i === i)
          .map(
            k =>
              `<div class="row sm"><b class="${k.ok ? 'good' : 'bad'}" style="width:4.500rem">${k.ok ? 'Гол' : 'Мимо'}</b>${esc(k.n)}</div>`
          )
          .join('');
      $('#ov').innerHTML =
        `<div class="ov" style="align-items:center;justify-content:center"><div class="pan" style="width:30rem;max-height:100%"><div class="ph"><h2 class="g">Серия пенальти</h2><b class="big">${m.p[0]}:${m.p[1]}</b></div><div class="sc pd row" style="align-items:flex-start"><div class="g"><b class="b6">${esc(cn(f.h))}</b>${h(0)}</div><div class="g"><b class="b6">${esc(cn(f.a))}</b>${h(1)}</div></div><div class="pd"><button class="b p f" data-a="mvE">К итогам</button></div></div></div>`;
    } else setTimeout(() => this.fin(), 900);
  },
  freeV() {
    if (this.v) {
      (this.v.sp || []).forEach(c => {
        c.width = 0;
      });
      this.v = null;
    }
    delete KV.spr;
    for (const k of ['b', 'd', 'u']) delete IMGS[`kit/spr_${k}.webp`];
  },
  fin() {
    if (!this.m) return;
    this.freeV();
    const m = this.m,
      f = this.f;
    this.m = null;
    this.done = 0;
    this.ov = 0;
    TX = null;
    const r = m.res;
    r.log = null;
    applyResult(f, r);
    for (const id in m.en) {
      const p = P(+id);
      if (p && p.c === G.u.club) setFit(p, Math.max(25, m.en[id] - 6));
    }
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'post', a: { f: f.id, r } },
    ];
    render();
    saveGame();
  },
};
SCR.match = () => {
  const m = MV.m,
    f = m.f,
    k = kits(C(f.h), C(f.a));
  return `<div style="position:absolute;inset:0;background:#0F2A2E"><canvas id="mv"></canvas><div class="sb sb-${(compTh(f.k) || { sb: 'square' }).sb} ${compTh(f.k) ? 'th' : ''}"><span class="k" style="background:${k[0].c}"></span><span class="n">${esc(C(f.h).ab)}</span><span class="s" id="sc"></span><span class="n">${esc(C(f.a).ab)}</span><span class="k" style="background:${k[1].c}"></span><span class="t" id="ck"></span></div><div class="mc"><button data-a="mvS" id="sp" aria-label="Скорость">${SET.spd}×</button><button data-a="mvC" aria-label="Камера">${IC.cam}</button><button data-a="mvP:tac" aria-label="Тактика и замены">${IC.tac}</button><button data-a="mvP:stat" aria-label="Пауза">${IC.pause}</button><button data-a="mvK" aria-label="До конца матча">${IC.skip}</button></div><div class="cm" id="cm"></div><div class="gl" id="gl"></div><div id="ov"></div></div>`;
};
SCR.match.after = () => MV.mount();
ACT.play = () => {
  const f = userFx();
  fixTac();
  const n = G.u.tac.xi.filter(x => x != null).length;
  if (n < 8) return toast('Не хватает игроков для матча.');
  if (SET.intro) return INT.go(f);
  LDG.match(f);
};
ACT.mvS = () => {
  SET.spd = { 1: 2, 2: 4, 4: 1 }[SET.spd] || 1;
  $('#sp').textContent = SET.spd + '×';
  saveSet();
};
ACT.mvC = () => {
  SET.cam = SET.cam === 'tv' ? 'top' : 'tv';
  saveSet();
  if (MV.paused) MV.v.draw(0);
};
ACT.mvP = k => {
  if (MV.m.brk && k === 'stat') return MV.brk();
  MV.panel(k);
};
ACT.mvR = () => {
  if (MV.m.brk) MV.brk();
  else MV.resume();
};
ACT.mvN = () => {
  MV.m.next();
  SFX.whistle(1);
  MV.resume();
};
ACT.mvK = () => {
  MV.paused = true;
  MV.ov = 'c';
  ask('Досчитать матч?', 'Остаток встречи сыграет ассистент. Он сам проведёт замены.', 'Досчитать', () =>
    MV.skip()
  );
  const md = $('.modal');
  const o = new MutationObserver(() => {
    if (!$('.modal')) {
      o.disconnect();
      if (MV.ov === 'c') MV.resume();
    }
  });
  o.observe(app(), { childList: true });
};
ACT.mvE = () => MV.fin();
ACT.mvT = (i, df) => {
  i = +i;
  df = +df;
  const m = MV.m;
  if (m.tk) return;
  m.tk = 1;
  const good = i === 0 ? df >= 0 : i === 2 ? df < 0 : chance(0.65);
  const v = good ? rf(0.6, 1.5) : i === 1 ? 0.2 : rf(-1.1, -0.3);
  for (const a of m.team(m.usr)) {
    a.d += v;
    m.skill(a);
    a.p.mor = clamp(a.p.mor + (v > 0 ? 2 : -2), 5, 99);
  }
  $('#tt').textContent = good
    ? 'Игроки зарядились и рвутся на поле.'
    : v > 0
      ? 'Команда выслушала вас спокойно.'
      : 'Слова не подействовали: игроки приуныли.';
  $('#tt').className = 'b6 ' + (v > 0 ? 'good' : 'bad');
  document.querySelectorAll('[data-a^="mvT"]').forEach(b => (b.disabled = true));
};
// ---------- post-match ----------
SCR.post = a => {
  const f = G.fx[a.f],
    r = a.r,
    cl = [C(f.h), C(f.a)],
    u = f.h === G.u.club ? 0 : 1;
  const best = Object.entries(r.rat)
    .filter(([i]) => P(+i))
    .sort((x, y) => y[1] - x[1])[0];
  const s = r.st,
    row = (n, k, x) =>
      `<div class="st"><b>${x ? x(s[k][0]) : s[k][0]}</b><div class="x">${n}</div><b>${x ? x(s[k][1]) : s[k][1]}</b></div>`;
  const ids = r.xi[u].filter(x => x != null).concat(r.sub[u].map(x => x.in));
  const gs = r.ev.filter(e => (e.t === 'g' && P(e.p)) || (e.t === 'r' && P(e.p)));
  return `<div class="scr">${top_(`${kName(f.k)}`, `<span class="sm">${rName(f)}</span><button class="b w" data-a="postN">Дальше</button>`, 1)}<div class="main"><div class="pan" style="flex:1.25;position:relative"><div style="background:linear-gradient(180deg,rgba(255,255,255,.10),transparent);position:relative;overflow:hidden;padding:.7rem"><div class="row" style="position:relative;justify-content:center;gap:.9rem">${badge(cl[0], 'l').replace('bdg l', 'bdg m')}<span class="huge" style="font-size:1.98rem">${r.s[0]}:${r.s[1]}</span>${badge(cl[1], 'l').replace('bdg l', 'bdg m')}</div>${r.p ? `<div class="c sm" style="position:relative">по пенальти ${r.p[0]}:${r.p[1]}</div>` : r.et ? '<div class="c sm" style="position:relative">в дополнительное время</div>' : ''}</div><div class="sc pd" style="padding-top:.5rem">${evList(f, r.ev)}${best ? `<div style="position:absolute;left:0;right:0;bottom:0;height:${TN(8.2, 14.5)}rem;pointer-events:none"><img alt="" style="position:absolute;left:-.4rem;bottom:0;height:${TN(8.6, 15)}rem" src="${face(P(+best[0]), '', 360, 1)}"><div style="position:absolute;left:${TN(7.6, 12.2)}rem;bottom:${TN(0.8, 2.4)}rem;right:.8rem"><span class="sm mut">Лучший игрок матча</span><br><b class="cd" style="font-size:1.04rem">${esc(sn(P(+best[0])))}</b><br><b class="big" style="color:var(--good)">${best[1].toFixed(1).replace('.', ',')}</b></div></div>` : ''}</div></div>
 <div class="pan g"><div class="ph"><h3>Статистика</h3></div><div class="sc">${row('Владение, %', 'pos')}${row('Удары', 'sh')}${row('В створ', 'so')}${row('Ожидаемые голы', 'xg', v => (+v).toFixed(1).replace('.', ','))}${row('Передачи', 'pa')}${row('Угловые', 'co')}${row('Фолы', 'fo')}</div></div>
 <div class="pan g"><div class="ph"><h3>Оценки игроков</h3></div><div class="sc">${ids
   .filter(i => P(i))
   .map(
     i =>
       `<div class="li" style="min-height:1.95rem;padding:.2rem .8rem">${ps(P(i).pos[0])}<span class="g ell">${esc(sn(P(i)))}</span><b class="cd" style="font-size:0.885rem;color:${r.rat[i] >= 7.5 ? 'var(--good)' : r.rat[i] < 6 ? 'var(--bad)' : 'inherit'}">${(r.rat[i] || 6).toFixed(1).replace('.', ',')}</b></div>`
   )
   .join('')}</div></div></div></div>`;
};
ACT.postN = () => {
  const a = cur().a,
    f = G.fx[a.f];
  if (!isFr(f.k) && !f.pp && (f.pw || chance(f.ko || Math.abs(a.r.s[0] - a.r.s[1]) >= 3 ? 0.75 : 0.34))) {
    f.pp = 1;
    if (prOpen('post', f, a.r, 1)) return;
  }
  home();
};
// ---------- ceremony ----------
SCR.cer = () => {
  const k = G.cer && G.cer[0];
  if (!k) {
    NAV = [{ s: 'hub', a: { t: 'main' } }];
    return SCR.hub({ t: 'main' });
  }
  const c = uc();
  return `<div class="scr"><canvas id="cf" style="position:absolute;inset:0;width:100%;height:100%"></canvas><div style="position:absolute;left:50%;top:1%;width:20rem;height:19rem;margin-left:-10rem">${tro(k, '', 'data-sp="1.300"')}</div><div style="position:absolute;left:1.8rem;top:5.5rem;width:15rem">${badge(c, 'xl')}<h1 style="font-size:1.82rem;margin-top:.6rem">${esc(cn(c))}</h1></div><div style="position:absolute;right:1.8rem;top:6rem;width:14rem;text-align:right"><span class="huge">Трофей ваш!</span><p style="font-size:1rem;margin-top:.6rem">${kName(k)}, сезон ${G.cy}/${(G.cy + 1) % 100}</p></div><div style="position:absolute;left:0;right:0;bottom:1rem;text-align:center"><button class="b p pri" style="min-width:14rem;min-height:2.8rem;font:900 0.858rem/1 var(--wd);text-transform:uppercase" data-a="cerN">Дальше</button></div></div>`;
};
SCR.cer.after = () => {
  const c = $('#cf');
  if (c) confetti(c, [uc().c1, uc().c2, '#F4D06F', '#FFFFFF']);
};
ACT.cerN = () => {
  G.cer.shift();
  if (G.cer.length) return render();
  if (G.sum) {
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'sum', a: {} },
    ];
    render();
  } else home();
  saveGame();
};
// ---------- boot ----------
async function boot() {
  const L = document.createElement('div');
  L.className = 'ld';
  L.style.cssText = '--a:#1B3A44;--b:#0A1418';
  L.innerHTML = LDG.html('boot', '');
  document.body.appendChild(L);
  const B = L.querySelector('.br i');
  let n = 0;
  const st = () => {
    B.style.width = Math.min(100, 4 + ++n * 16) + '%';
  };
  await DBX.open();
  SET = { ...SET, ...((await DBX.get('set')) || {}) };
  CDB = (await DBX.get('cdb')) || { p: {}, c: {} };
  await dbBoot();
  METAS = (await DBX.get('metas')) || {};
  {
    const L = (await DBX.all('ph:')) || [];
    await movePhotos(L);
    L.forEach(x => showPhoto(x.k, x.d));
  }
  await fmLoad();
  await MUS.init();
  ((await DBX.all('tr:')) || []).forEach(trLoad);
  ((await DBX.all('cr:')) || []).forEach(x => crLoad(x.k, x.d));
  st();
  if (document.fonts) {
    try {
      await Promise.race([
        Promise.all([
          document.fonts.load('800 20px "Sofia Sans Extra Condensed"', 'Кa'),
          document.fonts.load('400 14px "Golos Text"', 'Кa'),
          document.fonts.load('900 14px "Flex Wide"', 'Кa'),
        ]),
        new Promise(r => setTimeout(r, 1200)),
      ]);
    } catch (e) {}
  }
  st();
  await Promise.all([...['bust', 'hero', 'back'].map(v => kitView(v)), buLoad()].map(q => q.then(st)));
  render();
  await new Promise(r => setTimeout(r, 350));
  L.style.opacity = 0;
  setTimeout(() => L.remove(), 450);
  NFO.poll();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (MV.m && cur().s === 'match' && !MV.ov && !MV.done) MV.panel('stat');
    SFX.off();
    if (G && cur().s !== 'match') saveGame();
  }
});
window.addEventListener('error', e => {
  console.error(e.message, e.filename, e.lineno);
});
// after all the scripts are read
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
