'use strict';
// Г5. Проверка скорости: полминуты показывает матч, пресс-зал и портреты, потом говорит, что вышло,
// и сама выбирает качество (SET.sp). Карьеру не трогает: матч ненастоящий, случайные числа возвращаются на место.
(() => {
  const P3 = window.POLE3;
  if (!P3 || typeof uSt === 'undefined') return;
  const wait = ms => new Promise(r => setTimeout(r, ms)),
    fr = () => new Promise(r => requestAnimationFrame(r)),
    TIME = { match: 14, press: 8, faces: 8 },
    num = v => String(v).replace('.', ',');
  let run = 0;

  // кадры в секунду: среднее по всем кадрам отрезка, долгие провалы (свёрнутая игра) не в счёт
  class Meter {
    constructor() {
      this.clear();
    }
    clear() {
      this.n = this.ms = 0;
      this.skip = 6;
    }
    add(d) {
      if (d <= 0 || d > 1500 || document.hidden) return;
      if (this.skip-- > 0) return;
      this.n++;
      this.ms += d;
    }
    get fps() {
      return this.n ? 1000 / (this.ms / this.n) : 0;
    }
  }

  const box = {
    html: `<div class="p3-sv"></div><div class="p3-sh"><b></b><span></span><i><u></u></i></div><button class="b" data-sp="stop">Остановить</button>`,
    open() {
      this.d = document.createElement('div');
      this.d.className = 'p3-sp';
      this.d.innerHTML = this.html;
      document.body.append(this.d);
      this.v = this.d.firstChild;
      this.d.addEventListener('click', e => {
        const b = e.target.closest('[data-sp]');
        if (!b) return;
        run++;
        this.close();
        if (b.dataset.sp === 'ok') render();
      });
    },
    say(t, s, k) {
      const h = this.d.querySelector('.p3-sh');
      h.children[0].textContent = t;
      h.children[1].textContent = s;
      h.querySelector('u').style.width = Math.round(k * 100) + '%';
    },
    close() {
      this.off && this.off();
      this.off = null;
      if (this.d) this.d.remove();
      this.d = null;
    },
  };
  // ширина и высота картинки при доле качества q, как в матче
  const dims = q => {
    const W = box.v.clientWidth || 800,
      H = box.v.clientHeight || 450,
      d = Math.min(window.devicePixelRatio || 1, 2),
      k = Math.min(d, 1600 / W, 1000 / H) * q;
    return [Math.max(320, Math.round(W * k)), Math.max(180, Math.round(H * k))];
  };
  const alive = k => {
    if (k !== run) throw new Error('stop');
  };
  // крутит кадры до конца отрезка. step(dt, секунда отрезка) рисует и говорит, хватит ли
  const film = async (k, sec, step) => {
    let t0 = performance.now(),
      last = t0;
    for (;;) {
      await fr();
      alive(k);
      const t = performance.now(),
        d = t - last;
      last = t;
      // свёрнутая игра: время отрезка стоит
      if (d > 1500 || document.hidden) t0 += d;
      const u = (t - t0) / 1000;
      if (step(Math.min(0.05, d / 1000), u, d) || u >= sec) return;
    }
  };

  // ---------- матч ----------
  async function match(k) {
    box.say('Матч', 'Готовлю поле', 0.02);
    const u = userFx(),
      c = G.u.club,
      o = u
        ? u.h === c
          ? u.a
          : u.h
        : G.clubs.find(x => x.i !== c && x.lg === C(c).lg && x.sq.length > 14).i,
      // самый тяжёлый случай: вечер, огромный стадион, дерби не нужно
      f = {
        ...(u || {}),
        h: c,
        a: o,
        k: (u && u.k) || C(c).lg,
        d: G.d,
        id: -7,
        n: 1,
        ko: 0,
        l1: null,
        s: null,
        wx: { w: '', t: 'night', c: 15 },
      },
      p = await P3.probe(f);
    box.off = () => p.free();
    alive(k);
    const cv = p.S.cv,
      I = p.S.r.info,
      r = { load: Math.round(p.ms), calls: 0, tris: 0, tries: [] },
      M = new Meter(),
      L = [1, 0.78, 0.6];
    let i = 0,
      t1 = 0;
    cv.className = 'p3-cv';
    box.v.replaceChildren(cv);
    p.S.size(...dims(L[0]));
    p.S.warm();
    await film(k, TIME.match, (dt, s, d) => {
      p.step(dt, s);
      M.add(d);
      r.calls = Math.max(r.calls, I.render.calls);
      r.tris = Math.max(r.tris, I.render.triangles);
      box.say('Матч', 'Самый большой стадион, вечер', 0.05 + (s / 30) * 0.95);
      // не хватает кадров: пробуем картинку поменьше
      if (s - t1 > (i ? 3.2 : 5) && M.fps < 31 && i < L.length - 1) {
        r.tries.push([L[i], M.fps]);
        t1 = s;
        i++;
        p.S.size(...dims(L[i]));
        if (i === 2) p.S.shN = Math.min(p.S.shN, 2);
        M.clear();
      }
    });
    r.tries.push([L[i], M.fps]);
    // уменьшение не помогло: дело не в размере картинки, оставляем чёткую
    if (i && M.fps < r.tries[0][1] * 1.12) i = 0;
    r.q = L[i];
    r.fps = Math.round(i ? M.fps : r.tries.length > 1 ? Math.max(M.fps, r.tries[0][1]) : M.fps);
    r.soft = p.soft;
    box.close0();
    return r;
  }
  box.close0 = () => {
    box.off && box.off();
    box.off = null;
    box.v.replaceChildren();
  };

  // ---------- пресс-зал ----------
  async function press(k) {
    box.say('Пресс-зал', 'Журналисты занимают места', 0.48);
    const c = uc(),
      cv = document.createElement('canvas'),
      S = new TRX.Press(cv, 'img/press/');
    box.off = () => S.free();
    S.cl = c;
    await S.init({
      logo: await prWall(c, LG[c.lg] ? LG[c.lg].n : 'Карьера тренера'),
      wall: cl3(wallCol(c)),
      cloth: cl3(clothCol(c)),
    });
    alive(k);
    const T_ = TRX.SEAT,
      L = [];
    for (const [id, s] of [
      ...JR.slice(0, 5).map((j, i) => [j.id, T_.b[i]]),
      ...EXB.slice(0, 5).map((id, i) => [id, T_.b[5 + i]]),
      ['Business_Male_04', [0.93, -4.42, 0, 0.97], 1],
    ]) {
      const m = await S.add(id, 0, 512).catch(() => null);
      alive(k);
      if (!m) continue;
      m.z = { st: id === 'Business_Male_04' };
      m.at(...s);
      PRS.idle(m, 1);
      L.push(m);
    }
    box.v.replaceChildren(cv);
    const M = new Meter(),
      q = Math.min(1.5, window.devicePixelRatio || 1);
    S.size(Math.round(box.v.clientWidth * q), Math.round(box.v.clientHeight * q));
    S.warm();
    await film(k, TIME.press, (dt, s, d) => {
      // сначала вид на стол, потом на места прессы
      if (s < 4) S.view(0.1 + s * 0.02, -0.08, 42 - s, 0);
      else S.view(3.0 + (s - 4) * 0.03, -0.16, 40, 0);
      S.render(dt);
      M.add(d);
      box.say('Пресс-зал', 'Одиннадцать человек, свет и вспышки', 0.05 + ((14 + s) / 30) * 0.95);
      if (Math.random() < dt * 1.2) S.pop(-1 + Math.random() * 2, 1.7, 4.4, 0.6);
    });
    box.close0();
    return { fps: Math.round(M.fps) };
  }

  // ---------- портреты ----------
  async function faces(k) {
    box.say('Портреты', 'Рисую игроков вашей команды', 0.77);
    if (!OBH.ok || typeof buOn !== 'function' || !buOn()) return { s: 0 };
    const L = uc()
        .sq.map(P)
        .filter(p => p && !obPic(p))
        .slice(0, 12),
      w = document.createElement('div');
    w.className = 'p3-sf';
    box.v.replaceChildren(w);
    if (!L.length) return { s: 0 };
    await obReady(L);
    await OBH.studio();
    let n = 0,
      ms = 0;
    const t0 = performance.now();
    for (const p of L) {
      const t = performance.now(),
        b = obModel(p, obOf(p)),
        id = OBH.id(p, 's');
      // один и тот же облик второй раз не рисуем, меряем заново
      await OBH.draw(id, b, 's');
      alive(k);
      const d = performance.now() - t;
      // первый портрет ждёт загрузки моделей, он не показателен
      if (n || L.length === 1) ms += d;
      n++;
      const i = BUI[id] && BUI[id].i;
      if (i) {
        const c = document.createElement('canvas');
        c.width = c.height = 220;
        c.getContext('2d').drawImage(
          i,
          i.width * 0.1,
          i.height * 0.08,
          i.width * 0.8,
          i.height * 0.8,
          0,
          0,
          220,
          220
        );
        w.append(c);
      }
      const s = (performance.now() - t0) / 1000;
      box.say('Портреты', 'Рисую игроков вашей команды', 0.05 + ((22 + Math.min(8, s)) / 30) * 0.95);
      await fr();
      if (s > TIME.faces) break;
    }
    await wait(500);
    alive(k);
    return { s: ms / Math.max(1, n - 1) / 1000 };
  }

  // ---------- вывод ----------
  // чистая функция: из замеров делает выбор и слова
  const judge = (m, p, f) => {
    const R = { q: m.q, m3: 1, hq: 1, t: '' };
    if (m.fps < 20) {
      R.m3 = 0;
      R.t =
        '3D-матч для этого устройства тяжёлый. Матчи пойдут в обычном виде. Вернуть 3D можно в настройках.';
    } else if (m.fps < 29)
      R.t = 'Матч идёт, но местами будет подтормаживать. Я оставил самую лёгкую картинку.';
    else if (m.q < 1) R.t = 'Матч идёт ровно. Для этого я сделал картинку матча немного мягче.';
    else if (m.fps < 50) R.t = 'Всё идёт ровно. Качество оставил полное.';
    else R.t = 'Устройство тянет игру с запасом. Качество полное.';
    if (m.fps < 29 && m.fps >= 20 && m.q === 1)
      R.t =
        'Матч идёт, но местами будет подтормаживать. Мягкая картинка не помогает, поэтому оставил чёткую.';
    if (p && p.fps < 25) R.t += ' В пресс-зале картинка сама станет мягче.';
    if (f && f.s > 1.5) {
      R.hq = 0;
      R.t += ' Портреты рисуются долго, поэтому теперь они чуть проще.';
    }
    if (m.load > 4000)
      R.t += ` Поле готовилось ${num((m.load / 1000).toFixed(1))} с, это дольше четырёх секунд.`;
    return R;
  };
  const show = (m, p, f, R) => {
    const cell = (v, n, u, bad) =>
      `<div class="${bad ? 'no' : ''}"><b>${v}</b><span>${n}</span><small>${u}</small></div>`;
    box.d.innerHTML = `<div class="p3-sr"><h2>Скорость</h2><div class="p3-s3">${cell(m.fps, 'Матч', 'кадров в секунду', m.fps < 29)}${cell(p ? p.fps : '–', 'Пресс-зал', 'кадров в секунду', p && p.fps < 25)}${cell(f && f.s ? num(f.s < 0.1 ? f.s.toFixed(2) : f.s.toFixed(1)) : '–', 'Портрет', 'секунд на один', f && f.s > 1.5)}</div><p>${esc(R.t)}</p><small>Поле готово за ${num((m.load / 1000).toFixed(1))} с. В кадре до ${Math.round(m.tris / 1000)} тыс. треугольников и ${m.calls} вызовов отрисовки. Картинка ${Math.round(m.q * 100)}%.</small><button class="b p" data-sp="ok">Понятно</button></div>`;
  };

  async function go() {
    if (box.d) return;
    const k = ++run;
    box.open();
    const rs = RS;
    let m = null,
      p = null,
      f = null,
      back = () => {};
    try {
      if (typeof G === 'undefined' || !G || !G.u)
        throw new Error('Сначала начните карьеру: для показа нужна ваша команда.');
      OBH.stop();
      PRS.free();
      // что игра заводит при первой подготовке матча (спонсоры, схема соперника), пусть заведёт сама в своё время
      const g = G,
        sp = 'sp' in g,
        fm = g.clubs.map(c => 'fm' in c);
      back = () => {
        RS = rs;
        if (!sp) delete g.sp;
        g.clubs.forEach((c, i) => fm[i] || delete c.fm);
      };
      m = await match(k);
      p = await press(k).catch(e => {
        if (e.message === 'stop') throw e;
        console.info('speed press', e);
        box.close0();
        return null;
      });
      f = await faces(k).catch(e => {
        if (e.message === 'stop') throw e;
        console.info('speed faces', e);
        return null;
      });
      back();
      const R = judge(m, p, f);
      SET.sp = {
        q: R.q,
        hq: R.hq,
        m: m.fps,
        p: p ? p.fps : 0,
        f: f ? +f.s.toFixed(2) : 0,
        l: m.load,
        d: Date.now(),
      };
      // на сервере без видеокарты замер ничего не значит, 3D там не выключаем
      if (!m.soft) SET.m3 = R.m3;
      P3.q = P3.slow = P3.err = 0;
      saveSet();
      show(m, p, f, R);
    } catch (e) {
      back();
      if (k !== run) return;
      console.info('speed', String((e && e.stack) || e));
      box.off && box.off();
      box.off = null;
      const t = /карьеру/.test(e.message)
        ? e.message
        : 'Проверить не получилось. Настройки остались прежними, игра работает как раньше.';
      box.d.innerHTML = `<div class="p3-sr"><h2>Скорость</h2><p>${esc(t)}</p><button class="b p" data-sp="ok">Понятно</button></div>`;
    }
  }
  P3.speed = { go, judge, box, TIME };
  ACT.spGo = () => go();
  const st = uSt.m;
  uSt.m = () => {
    const L = st(),
      i = L.findIndex(x => /stS:m3/.test(x));
    L.splice(
      i + 1,
      0,
      uLk('Проверить скорость', SET.sp && SET.sp.m ? `${SET.sp.m} кадров` : '30 секунд', 'spGo')
    );
    return L;
  };
})();
