'use strict';
// ---------- a walk around the training base by the eyes of the coach: lib3/baza3.entry.js, requests go to the president (telefon.js) ----------
const BZN = {
    '': 'Коридор базы',
    med: 'Медпункт',
    rec: 'Восстановление',
    gym: 'Тренажёрный зал',
    eat: 'Столовая',
    ac: 'Академия и скауты',
    cab: 'Кабинет тренера',
    pole: 'Тренировочное поле',
  },
  BZU = { med: 'med', rec: 'rec', gym: 'tr', pole: 'tr', ac: 'ac' };
const BZ = {
  k: 0,
  S: null,
  on() {
    return cur().s === 'bz' && $('#bz');
  },
  html() {
    return `<div class="scr prs bz" id="bz"><div class="pr3" id="pr3"></div><div class="tk-ld" id="tkl">${badge(uc())}<b class="wd">База клуба</b><i><u id="tkp"></u></i></div><header class="u-hd"><button class="u-bk" data-a="back" aria-label="Назад">${uSv('<path d="M14.500 5 8 12l6.500 7"/>')}<span>Назад</span></button><b class="u-tt" id="bzn">База клуба</b></header><div class="bz-l" id="bzl"></div><div class="bz-j" id="bzj"><i></i></div><div class="bz-c" id="bzc"></div></div>`;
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
      bar(0.1);
      await trxLib();
      ok();
      const c = uc(),
        h = $('#pr3'),
        cv = document.createElement('canvas'),
        S = new TRX.Baza(cv, 'img/tk/', 'img/press/m/');
      this.S = S;
      const L = c.sq
        .map(P)
        .filter(p => !inj(p) && p.pos[0] !== 'GK')
        .sort((a, b) => b.o - a.o)
        .slice(0, TBL() ? 4 : 3);
      const [hd, cr] = await Promise.all([headsFor(L), crImg(c), kitBase()]);
      ok();
      const q = kl().eq || {};
      await S.init({
        clips: 'img/press/clips.bin',
        col: uSolid(c),
        own: q,
        art: tnArt(c, cr),
        pano: 'img/klub/pole.webp',
      });
      S.walls();
      ok();
      bar(0.45);
      // people: the doctor, the scout, the coach of the gym and some players
      const M = [
          ['Male_Adult_10', 1, 512, null, -6.4, -6.6, 1.5, 'm_idle_neutral_02'],
          ['Male_Adult_16', 1, 512, null, -4.6, -26.4, 2.4, 'm_documents_note'],
          ['Business_Female_03', 1, 512, null, 1.4, -1.2, -2.2, 'm_idle_breathe_01'],
        ],
        A = [
          [-7, -17.6, 1.2, 'm_gestic_talk_relaxed_01'],
          [-6.2, -18.6, -1.2, 'm_idle_neutral_03'],
          [6.8, -18.4, -2.6, 'm_gestic_talk_excited_01'],
          [2.6, -39.4, 0.4, 'm_idle_breathe_01'],
        ];
      let n = 0;
      const kt = kitOf(c),
        all = [
          ...M.map(x => async () => S.stand(await S.add(x[0], x[1], x[2]), x[4], x[5], x[6], x[7], n)),
          ...L.map((p, i) => async () => {
            const sk = await kitSkin(hd[i], kt, { no: p.no, nm: sn(p), cr }),
              m = await S.add(hd[i], 1, 512, () => sk);
            S.stand(m, ...A[i], i * 1.7);
          }),
        ];
      for (const f of all) {
        await f().catch(e => {
          if (e === PRS) throw e;
          console.warn('baza', e.message);
        });
        ok();
        bar(0.45 + (0.5 * ++n) / all.length);
      }
      h.appendChild(cv);
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      S.warm();
      if (this.at) Object.assign(S.p, this.at);
      S.render(0);
      bar(1);
      $('#tkl')?.classList.add('off');
      this.last = this.ft = this.fn = 0;
      this.key = null;
      this.touch();
      if (!SET.bzh)
        this.say(
          'Левым пальцем идите, правым смотрите вокруг. Голубое ещё не куплено: подойдите и попросите.',
          7000
        );
      requestAnimationFrame(x => this.loop(x, S));
    } catch (e) {
      if (e !== PRS) console.warn('baza 3d', e);
      if (k !== this.k) return;
      this.close();
      if (e !== PRS && cur().s === 'bz') {
        back();
        toast('База в 3D сейчас не открылась. Всё, что нужно, есть в телефоне.');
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
  // the left half of the screen walks, the right one looks
  touch() {
    const e = $('#bz'),
      S = this.S,
      T = new Map(),
      J = $('#bzj');
    const up = v => {
      const t = T.get(v.pointerId);
      if (!t) return;
      T.delete(v.pointerId);
      if (t.j) {
        S.mv.x = S.mv.y = 0;
        J.classList.remove('on');
      }
    };
    e.addEventListener('pointerdown', v => {
      if (v.target.closest('button')) return;
      const j = v.clientX < innerWidth * 0.42 && ![...T.values()].some(t => t.j);
      T.set(v.pointerId, { j, x: v.clientX, y: v.clientY, yaw: S.p.yaw, pit: S.p.pit });
      if (j) {
        J.style.left = v.clientX + 'px';
        J.style.top = v.clientY + 'px';
        J.classList.add('on');
        J.firstChild.style.transform = '';
      }
    });
    e.addEventListener('pointermove', v => {
      const t = T.get(v.pointerId);
      if (!t) return;
      const dx = v.clientX - t.x,
        dy = v.clientY - t.y;
      if (t.j) {
        const r = 56,
          l = Math.hypot(dx, dy) || 1,
          k = Math.min(1, l / r);
        S.mv.x = (dx / l) * k;
        S.mv.y = (-dy / l) * k;
        J.firstChild.style.transform = `translate(${(dx / l) * k * r}px,${(dy / l) * k * r}px)`;
      } else {
        S.p.yaw = t.yaw - (dx / innerWidth) * 3.4;
        S.p.pit = clamp(t.pit - (dy / innerHeight) * 1.6, -0.9, 0.7);
      }
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, up);
  },
  say(t, ms = 5200, b = '') {
    this.sy = { t, b, u: performance.now() + ms };
    this.key = null;
  },
  // what is in front of the coach
  near() {
    const S = this.S,
      p = S.p,
      r = S.room();
    let b = null,
      bd = 4.4;
    for (const k in TRX.BZEQ) {
      if (TRX.BZEQ[k][0] !== r) continue;
      const [x, z] = S.place(k),
        d = Math.hypot(x - p.x, z - p.z),
        a = Math.abs(
          Math.atan2(
            Math.sin(Math.atan2(-(x - p.x), -(z - p.z)) - p.yaw),
            Math.cos(Math.atan2(-(x - p.x), -(z - p.z)) - p.yaw)
          )
        );
      if (d < bd && a < 0.8) {
        b = k;
        bd = d;
      }
    }
    return { r, k: b };
  },
  card() {
    const { r, k } = this.near(),
      s = kl(),
      sy = this.sy && this.sy.u > performance.now() ? this.sy : null,
      key = sy ? 'say' + sy.t : r + '|' + k;
    if (this.key === key) return;
    this.key = key;
    $('#bzn').textContent = BZN[r];
    const e = $('#bzc'),
      Bt = (n, a, c = '') => `<button class="u-bt ${c}" data-a="${a}">${n}</button>`;
    let h = '';
    if (sy)
      h = `<div><b>${sy.b ? 'Президент клуба' : ''}</b><p>${esc(sy.t)}</p></div>${sy.b && sy.b !== 1 ? sy.b : ''}`;
    else if (k) {
      const q = KEQ[k],
        own = (s.eq || {})[k],
        w = (s.eo || []).find(x => x.k === k);
      h = `<div><b>${q.n}</b><p>${q.s}${own ? '. Уже работает' : w ? `. Привезут ${fd(w.u)}` : ''}</p></div>${own || w ? '' : Bt(`Попросить, ${money(tlEqC(k))}`, 'bzA:eq.' + k, 'w')}`;
    } else if (r === 'cab')
      h = `<div><b>Рабочее место</b><p>Письма, звонки и доска всегда под рукой</p></div>${Bt('Телефон', 'go:tel', 'w')}${Bt('Тактика', 'go:tac')}`;
    else if (BZU[r]) {
      const b = BZU[r],
        x = kUp(b),
        on = kOn(b);
      h = `<div><b>${KLN[b][0]}, уровень ${s.b[b]} из 5</b><p>${on ? `Идёт стройка до ${fd(on.u)}` : KLN[b][1]}</p></div>${x && !on ? Bt(`Улучшить, ${money(x.cost)}`, 'bzA:up.' + b, 'w') : ''}${r === 'ac' ? Bt('Молодёжь', 'tlAc:pr') : r === 'med' ? Bt('Осмотреться', 'go:mdp') + Bt('Лазарет', 'go:med') : r === 'gym' || r === 'pole' ? Bt('Тренировки', 'go:train') : ''}`;
    } else if (r === 'eat') h = '<div><b>Столовая</b><p>Здесь команда обедает и отдыхает вместе</p></div>';
    e.innerHTML = h;
    e.classList.toggle('on', !!h);
  },
  labels() {
    const S = this.S,
      r = S.room(),
      L = [];
    // names over the doors from the corridor, names of the things inside
    if (!r)
      for (const k in TRX.BZR) {
        const q = TRX.BZR[k];
        L.push([BZN[k], q.s * 2.3, 2.75, (q.a + q.b) / 2, 0, 13]);
      }
    if (!r) L.push([BZN.pole, 0, 2.75, -33.4, 0, 30]);
    if (r)
      for (const k in TRX.BZEQ)
        if (TRX.BZEQ[k][0] === r) {
          const [x, z] = S.place(k);
          L.push([KEQ[k].n, x, 2.45, z, (kl().eq || {})[k] ? 1 : 2, 12]);
        }
    const e = $('#bzl');
    while (e.children.length < L.length) e.appendChild(document.createElement('span'));
    [...e.children].forEach((s, i) => {
      const x = L[i],
        d = x && Math.hypot(x[1] - S.p.x, x[3] - S.p.z),
        q = x && d < x[5] && S.scr(x[1], x[2], x[3]);
      if (!q || q[0] < -0.1 || q[0] > 1.1) return void (s.style.opacity = 0);
      if (s.textContent !== x[0]) s.textContent = x[0];
      s.className = x[4] === 2 ? 'no' : x[4] === 1 ? 'ok' : '';
      s.style.opacity = clamp((x[5] - d) / 2, 0, 1);
      s.style.transform = `translate(${(q[0] * innerWidth).toFixed(1)}px,${(clamp(q[1], 0.12, 1) * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(5 / d, 0.62, 1).toFixed(3)})`;
    });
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
    this.at = { x: S.p.x, z: S.p.z, yaw: S.p.yaw, pit: S.p.pit };
    if (!SET.bzh && Math.hypot(S.p.x, S.p.z) > 6) {
      SET.bzh = 1;
      saveSet();
    }
    this.labels();
    this.card();
  },
  close() {
    this.k++;
    const s = this.S;
    this.S = null;
    if (s) {
      try {
        s.free();
      } catch (e) {}
    }
  },
};
SCR.bz = () => BZ.html();
SCR.bz.after = () => BZ.load();
window.addEventListener('resize', () => BZ.S && BZ.fit());
ACT.bzGo = () => {
  if (SET.p3 === 0) return toast('3D-сцены выключены в настройках.');
  BZ.at = null;
  go('bz');
};
// the answer comes at once, without leaving the base
const bzRun = () => {
  const f = U.tw;
  U.tw = null;
  if (!f) return;
  const n = tl().m.pz.length;
  f();
  const L = tl().m.pz.slice(Math.min(n, tl().m.pz.length - 1)),
    l = L[L.length - 1];
  tl().u.pz = 0;
  BZ.say(
    L.map(x => x.t).join(' '),
    l.a ? 60000 : 6500,
    l.a && l.a.c
      ? '<button class="u-bt w" data-a="bzY:1">Согласен</button><button class="u-bt" data-a="bzY:0">Нет</button>'
      : 1
  );
  saveGame();
};
ACT.bzA = k => {
  const T = tl(),
    q = tlReq(k);
  if (!q) return;
  if (T.q.some(x => x.q === k)) return toast('Президент уже думает над этим.');
  if ((T.no[k] || 0) > G.d) return toast(`Президент просил вернуться к этому ${fd(T.no[k])}.`);
  uSheet(
    q.n,
    [
      ['ask', 'Просто попросить'],
      ['fact', 'Показать цифры'],
      ...(tlProm() ? [['prom', 'Дать обещание']] : []),
    ].map(([h, n]) => ({
      n,
      f: () => {
        tlSend(k, h);
        bzRun();
      },
    })),
    money(q.c)
  );
};
ACT.bzY = v => {
  ACT.tlY(v);
  bzRun();
};
