'use strict';
// ---------- own trophies: the player picks a 3D model or a picture, the game turns it into a rotating trophy ----------
const MTR = {};
let TRQ = null;
const trFiles = k => ['', '_m', '_s'].map(z => `tr/my:${k}${z}.webp`);
function trDrop(k) {
  trFiles(k).forEach(n => {
    if (OWN[n]) URL.revokeObjectURL(OWN[n]);
    delete OWN[n];
    delete IMGS[n];
  });
  TRO.lru = TRO.lru.filter(n => !n.startsWith(`tr/my:${k}.`) && !n.startsWith(`tr/my:${k}_`));
  delete TRM['my:' + k];
  delete MTR[k];
}
function trLoad(x) {
  if (!x || !x.k || !x.m) return;
  trDrop(x.k);
  ['', '_m', '_s'].forEach((z, i) => {
    const b = x.b[i] || x.b[0];
    OWN[`tr/my:${x.k}${z}.webp`] = URL.createObjectURL(b);
  });
  TRM['my:' + x.k] = { ...x.m, my: 1 };
  MTR[x.k] = 1;
}
const menuTro = m => (SET.mt && TRM[trKey(SET.mt)] ? SET.mt : m && TRM[trKey(m.lg)] ? m.lg : 'UCL');
const trGroups = () =>
  [
    ['Еврокубки и Азия', Object.keys(EUR)],
    ['Чемпионаты', Object.keys(LG)],
    ['Кубки', [...Object.keys(CTRY).map(c => 'CUP_' + c), 'LC_ENG']],
    ['Суперкубки', Object.keys(CTRY).map(c => 'SC_' + c)],
  ].map(([n, l]) => [n, l.filter(k => TRM[trKey(k)])]);
const trName = k => (k.startsWith('SC_') ? `Суперкубок: ${CTRY[k.slice(3)] || k.slice(3)}` : kName(k));
SCR.trph = () => {
  const n = Object.keys(MTR).length;
  return `<div class="scr">${topT('База и картинки', DTAB('t'))}<div class="main"><div class="pan" style="width:14rem;flex:none"><div class="pd col" style="padding-top:.9rem;gap:.8rem"><div><b class="huge" style="font-size:1.7rem">${n}</b><br><span class="sm mut2">${plural(n, 'свой кубок', 'своих кубка', 'своих кубков')}</span></div><p class="sm">Выберите турнир и загрузите для него свой кубок.</p><p class="sm">Лучше всего подходит 3D-модель <b class="b6">GLB</b>: она будет вращаться. Обычная картинка PNG будет стоять неподвижно.</p>${n ? '<button class="b d" data-a="trClr">Удалить все</button>' : ''}</div></div><div class="pan g"><div class="sc" data-k="trph">${trGroups()
    .map(
      ([t, l]) =>
        `<div class="ph"><h3>${t}</h3></div><div class="trg">${l.map(k => `<button data-a="trOne:${k}" class="${MTR[k] ? 'on' : ''}"><span>${tro(k, '', 'data-flat="1" data-still="1"')}</span><b class="b6">${trName(k)}</b>${MTR[k] ? '<i>Свой</i>' : ''}</button>`).join('')}</div>`
    )
    .join('')}</div></div></div></div>`;
};
ACT.trOne = k => {
  const my = MTR[k],
    mn = menuTro(Object.values(METAS).sort((a, b) => b.at - a.at)[0]) === k;
  modal(
    `<h2>${trName(k)}</h2><div class="row" style="gap:1.2rem;align-items:stretch"><div class="trb">${tro(k)}</div><div class="col g" style="gap:.6rem;min-width:14rem;justify-content:center"><button class="b p pri" data-a="trPick:${k}">${my ? 'Выбрать другой файл' : 'Загрузить свой кубок'}</button>${mn ? '<p class="sm good b6">Этот кубок стоит в главном меню</p>' : `<button class="b" data-a="trMenu:${k}">Поставить в главное меню</button>`}<button class="b" data-a="trShow:${k}">Посмотреть награждение</button>${my ? `<button class="b d" data-a="trDel:${k}">Вернуть кубок игры</button>` : ''}<p class="sm mut">Подходят GLB, FBX, OBJ, STL, PNG, JPG и ZIP с ними.</p></div></div>`
  );
  mountTro();
};
ACT.trMenu = k => {
  SET.mt = k;
  saveSet();
  closeM();
  toast('Кубок стоит в главном меню');
};
ACT.trDel = async k => {
  trDrop(k);
  await DBX.del('tr:' + k);
  closeM();
  render(1);
};
ACT.trClr = () =>
  ask(
    'Удалить все свои кубки?',
    'Вернутся кубки игры.',
    'Удалить',
    async () => {
      for (const k of Object.keys(MTR)) {
        trDrop(k);
        await DBX.del('tr:' + k);
      }
      render();
    },
    'd'
  );
const TR3 = ['glb', 'gltf', 'fbx', 'obj', 'stl'],
  TRX_T = [...TR3, 'mtl', 'bin', 'png', 'jpg', 'jpeg', 'webp', 'tga', 'bmp'];
ACT.trPick = k =>
  pickF(
    1,
    f => trImport(k, f),
    '.glb,.gltf,.bin,.fbx,.obj,.mtl,.stl,.zip,application/zip,model/gltf-binary,image/png,image/jpeg,image/webp'
  );
const trSay = (t, h, b = '') =>
  modal(
    `<h2>${t}</h2><p>${h}</p><div class="row" style="justify-content:flex-end">${b}<button class="b" data-a="closeM">Закрыть</button></div>`
  );
const trxLib = () =>
  window.TRX
    ? Promise.resolve()
    : new Promise((r, j) => {
        const s = document.createElement('script');
        s.src = 'trx.js';
        s.onload = () => r();
        s.onerror = () => {
          s.remove();
          j(new Error('lib'));
        };
        document.head.appendChild(s);
      });
async function trImport(k, fs) {
  if (TRQ) TRQ.stop();
  modal(`<h2>${trName(k)}</h2><p id="trs">Читаю файл…</p>`);
  await new Promise(r => setTimeout(r, 60));
  let L = [];
  try {
    for (const f of fs) {
      if (extOf(f.name) === 'zip' || /zip/.test(f.type || '')) {
        for (const z of await unzip(f, n => TRX_T.includes(extOf(n)) && !n.includes('__MACOSX')))
          L.push({ name: z.name, z });
      } else L.push({ name: f.name, blob: f });
    }
    // a file without a known ending is recognised by its first bytes
    for (const f of L)
      if (f.blob && !TRX_T.includes(extOf(f.name))) {
        const h = new Uint8Array(await f.blob.slice(0, 12).arrayBuffer()),
          t = String.fromCharCode(...h);
        f.name += t.startsWith('glTF')
          ? '.glb'
          : t.startsWith('Kaydara')
            ? '.fbx'
            : t.startsWith('\x89PNG')
              ? '.png'
              : h[0] === 0xff && h[1] === 0xd8
                ? '.jpg'
                : '';
      }
    const d3 = L.some(f => TR3.includes(extOf(f.name))),
      pic = L.filter(f => MIME[extOf(f.name)]);
    if (!d3 && !pic.length)
      return trSay(
        'Файл не подошёл',
        'Игра читает 3D-модели GLB, FBX, OBJ, STL и картинки PNG или JPG. На сайте выберите формат GLB.'
      );
    if (!d3) {
      const f = pic.sort((a, b) => (b.z ? b.z.size : b.blob.size) - (a.z ? a.z.size : a.blob.size))[0];
      return trPic(k, f.blob || (await f.z.blob()));
    }
    for (const f of L) if (f.z) f.blob = await f.z.blob();
    L = L.filter(f => f.blob);
  } catch (e) {
    console.warn(e);
    return trSay('Архив не открылся', 'Распакуйте его и выберите сам файл модели.');
  }
  try {
    await trxLib();
  } catch (e) {
    return trSay('Не получилось', 'Закройте игру, откройте её снова и повторите.');
  }
  return trStage(k, L);
}
// preview of a 3D model
async function trStage(k, L) {
  modal(
    `<h2>${trName(k)}</h2><div class="row" style="gap:1.2rem;align-items:stretch"><div class="trb" style="touch-action:none"><canvas id="trc" width="4" height="4"></canvas></div><div class="col g" style="gap:.55rem;min-width:16rem;justify-content:center"><p id="trs" class="b6">Собираю модель…</p><div id="tro" class="col" style="gap:.55rem;display:none"><p class="sm mut">Проведите пальцем по кубку, чтобы повернуть его лицом к себе.</p><div class="chips"><button class="ch" data-a="trRx">Наклонить вперёд</button><button class="ch" data-a="trRz">Наклонить вбок</button></div><span class="sm mut2">Материал</span><div class="chips" id="trm">${['Как в файле', 'Блеск', 'Серебро', 'Золото'].map((n, i) => `<button class="ch ${i ? '' : 'on'}" data-a="trMt:${i}">${n}</button>`).join('')}</div><label class="col" style="gap:.3rem"><span class="sm mut2">Яркость</span><input type="range" id="tre" min="-6" max="6" value="0" style="width:100%"></label><div class="row"><button class="b p pri" data-a="trOk">Поставить в игру</button><button class="b" data-a="closeM">Отмена</button></div></div></div></div>`
  );
  const cv = $('#trc'),
    bx = cv.parentNode,
    say = t => {
      const e = $('#trs');
      if (e) e.textContent = t;
    };
  await new Promise(r => setTimeout(r, 60));
  let S;
  const q = (TRQ = {
    on: 1,
    a: 0,
    spin: 1,
    stop() {
      if (!this.on) return;
      this.on = 0;
      if (TRQ === this) TRQ = null;
      try {
        S && S.free();
      } catch (e) {}
    },
  });
  try {
    S = new TRX.Stage(cv);
  } catch (e) {
    q.stop();
    return trSay(
      '3D не запустилось',
      'Обновите «Android System WebView» и Chrome в Google Play и попробуйте ещё раз. Пока можно поставить картинку PNG.'
    );
  }
  try {
    await S.load(L);
  } catch (e) {
    console.warn(e);
    q.stop();
    if (!cv.isConnected) return;
    return trSay(
      'Модель не открылась',
      e.message === 'empty'
        ? 'В файле нет 3D-модели.'
        : 'Файл повреждён или сохранён в непривычном виде. Скачайте на сайте формат GLB.'
    );
  }
  if (!cv.isConnected) return q.stop();
  const lay = () => {
    const a = S.asp(),
      W = bx.clientWidth,
      H = bx.clientHeight,
      h = Math.min(H, W / a),
      w = h * a,
      d = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    S.look();
    S.size(Math.max(2, (w * d) | 0), Math.max(2, (h * d) | 0));
  };
  lay();
  say('Так кубок будет выглядеть в игре');
  $('#tro').style.display = '';
  let t0 = 0;
  const loop = t => {
    if (!q.on || q.busy) return;
    if (!cv.isConnected) return q.stop();
    const dt = Math.min(0.05, (t - t0) / 1000 || 0);
    t0 = t;
    if (q.spin) q.a += dt * 0.5;
    S.draw(q.a);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  let px = null;
  bx.onpointerdown = e => {
    px = e.clientX;
    q.spin = 0;
    bx.setPointerCapture && bx.setPointerCapture(e.pointerId);
  };
  bx.onpointermove = e => {
    if (px === null) return;
    q.a += (e.clientX - px) * 0.012;
    px = e.clientX;
  };
  bx.onpointerup = bx.onpointercancel = () => {
    px = null;
  };
  const turn = (p, n) => {
    if (q.busy) return;
    S.o[p] = (S.o[p] + n) % 4;
    S.fit();
    lay();
  };
  ACT.trRx = () => turn('rx', 1);
  ACT.trRz = () => turn('rz', 1);
  ACT.trMt = i => {
    if (q.busy) return;
    S.o.mt = +i;
    S.look();
    [...$('#trm').children].forEach((b, j) => b.classList.toggle('on', j === +i));
  };
  $('#tre').oninput = e => {
    S.o.exp = +e.target.value;
    S.look();
  };
  ACT.trOk = async () => {
    if (q.busy) return;
    q.busy = 1;
    S.o.ry = q.spin ? 0 : q.a;
    $('#tro').style.display = 'none';
    say('Готовлю вращение…');
    await new Promise(r => setTimeout(r, 60));
    try {
      const R = await S.sheet((a, b) => {
        if (!cv.isConnected) throw new Error('stop');
        say(`Готовлю вращение: ${Math.round((a / b) * 100)}%`);
      });
      q.stop();
      say('Сохраняю…');
      await trSave(k, R.cv, R.m);
    } catch (e) {
      q.stop();
      if (e.message === 'stop') return;
      console.warn(e);
      return trSay(
        'Не получилось',
        'Не хватило памяти. Закройте другие приложения и попробуйте ещё раз или скачайте на сайте модель полегче.'
      );
    }
  };
}
const toBlob = (c, q = 0.9) =>
  new Promise((r, j) => c.toBlob(b => (b ? r(b) : j(new Error('blob'))), 'image/webp', q));
async function trSave(k, cv, m) {
  const sc = (x, y, w, h, W, H) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(cv, x, y, w, h, 0, 0, W, H);
      return c;
    },
    still = sc(0, 0, m.w, m.h, Math.max(1, Math.round((m.w * 300) / m.h)), 300);
  const b = [await toBlob(cv)];
  b.push(
    m.f > 1 ? await toBlob(sc(0, 0, cv.width, cv.height, cv.width / 2, cv.height / 2)) : null,
    await toBlob(still)
  );
  const x = { k, m, b };
  await DBX.set('tr:' + k, x);
  cv.width = cv.height = 1;
  trLoad(x);
  closeM();
  if (cur().s === 'trph') {
    render(1);
    ACT.trOne(k);
  }
  toast('Кубок добавлен');
}
// a flat picture: cut the plain background, trim the edges
async function trPic(k, blob) {
  let i;
  try {
    i = await createImageBitmap(blob);
  } catch (e) {
    return trSay('Картинка не открылась', 'Сохраните её как PNG или JPG.');
  }
  const s = Math.min(1, 1100 / Math.max(i.width, i.height)),
    w = Math.max(1, (i.width * s) | 0),
    h = Math.max(1, (i.height * s) | 0),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(i, 0, 0, w, h);
  i.close && i.close();
  const im = x.getImageData(0, 0, w, h),
    cut = trCut(im.data, w, h);
  x.putImageData(im, 0, 0);
  const d = im.data;
  let x0 = w,
    x1 = -1,
    y0 = h,
    y1 = -1;
  for (let y = 0; y < h; y++)
    for (let q = 0; q < w; q++)
      if (d[(y * w + q) * 4 + 3] > 24) {
        if (q < x0) x0 = q;
        if (q > x1) x1 = q;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < x0) return trSay('Картинка пустая', 'Выберите другой файл.');
  const cw = x1 - x0 + 1,
    ch = y1 - y0 + 1,
    H = 640,
    W = Math.max(2, Math.round((H * cw) / ch)),
    o = document.createElement('canvas');
  o.width = Math.round(W * 1.02);
  o.height = Math.round(H * 1.05);
  const g = o.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, x0, y0, cw, ch, W * 0.01, H * 0.012, W, H);
  modal(
    `<h2>${trName(k)}</h2><div class="row" style="gap:1.2rem;align-items:stretch"><div class="trb" id="trp"></div><div class="col g" style="gap:.6rem;min-width:15rem;justify-content:center"><p>Это картинка, поэтому кубок будет стоять неподвижно. Чтобы он вращался, нужна 3D-модель GLB.</p>${cut ? '' : '<p class="sm mut">Лучше всего смотрится PNG с прозрачным фоном.</p>'}<div class="row"><button class="b p pri" data-a="trOk">Поставить в игру</button><button class="b" data-a="closeM">Отмена</button></div></div></div>`
  );
  o.style.cssText = 'max-width:100%;max-height:100%';
  $('#trp').appendChild(o);
  ACT.trOk = async () => {
    try {
      await trSave(k, o, { n: 0, f: 1, c: 1, w: o.width, h: o.height, W: o.width, H: o.height });
    } catch (e) {
      trSay('Не получилось', 'Не хватило места на устройстве.');
    }
  };
}
// removes a plain background around the object; returns false when the background is not plain
function trCut(d, w, h) {
  let tr = 0;
  const E = [];
  for (let q = 0; q < w; q++) E.push(q, (h - 1) * w + q);
  for (let y = 1; y < h - 1; y++) E.push(y * w, y * w + w - 1);
  for (const p of E) if (d[p * 4 + 3] < 200) tr++;
  if (tr > E.length * 0.3) return true;
  const m = [0, 1, 2].map(j => {
      const a = E.map(p => d[p * 4 + j]).sort((a, b) => a - b);
      return a[a.length >> 1];
    }),
    df = p =>
      Math.max(Math.abs(d[p * 4] - m[0]), Math.abs(d[p * 4 + 1] - m[1]), Math.abs(d[p * 4 + 2] - m[2]));
  let ok = 0;
  for (const p of E) if (df(p) < 26) ok++;
  if (ok < E.length * 0.8) return false;
  const S = new Uint8Array(w * h),
    Q = [];
  for (const p of E)
    if (df(p) < 26 && !S[p]) {
      S[p] = 1;
      Q.push(p);
    }
  while (Q.length) {
    const p = Q.pop(),
      X = p % w;
    for (const n of [X ? p - 1 : -1, X < w - 1 ? p + 1 : -1, p - w, p + w])
      if (n >= 0 && n < w * h && !S[n] && df(n) < 22) {
        S[n] = 1;
        Q.push(n);
      }
  }
  for (let p = 0; p < w * h; p++) if (S[p]) d[p * 4 + 3] = 0;
  for (let y = 1; y < h - 1; y++)
    for (let q = 1; q < w - 1; q++) {
      const p = y * w + q;
      if (!S[p] && (S[p - 1] || S[p + 1] || S[p - w] || S[p + w]))
        d[p * 4 + 3] = Math.min(d[p * 4 + 3], Math.max(70, Math.min(255, df(p) * 4)));
    }
  return true;
}
