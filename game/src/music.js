// Own songs in the menus: files are picked on the device and kept in IndexedDB as 'mu:<id>'
const AUT = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  weba: 'audio/webm',
};
const IC_NX = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 4l11 8-11 8zM17 4h3v16h-3z"/></svg>',
  IC_NT =
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 4l11-2v13.500a3.300 3.300 0 1 1-2-3V6.600L11 7.900v10.600a3.300 3.300 0 1 1-2-3z"/></svg>';
const mmss = s => (s ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '');

// title and artist from an ID3v2 tag; old Russian tags are windows-1251 marked as latin
async function id3(f) {
  try {
    const h = new Uint8Array(await f.slice(0, 10).arrayBuffer());
    if (h[0] !== 73 || h[1] !== 68 || h[2] !== 51) return {};
    const syn = (a, i) => (a[i] << 21) | (a[i + 1] << 14) | (a[i + 2] << 7) | a[i + 3],
      v = h[3];
    if (v < 3) return {};
    const n = Math.min(syn(h, 6), 400000),
      a = new Uint8Array(await f.slice(10, 10 + n).arrayBuffer()),
      o = {};
    let p = 0;
    if (h[5] & 64) p = v === 4 ? syn(a, 0) : 4 + (((a[0] << 24) | (a[1] << 16) | (a[2] << 8) | a[3]) >>> 0);
    while (p + 10 < a.length && a[p]) {
      const id = String.fromCharCode(a[p], a[p + 1], a[p + 2], a[p + 3]),
        l =
          v === 4 ? syn(a, p + 4) : ((a[p + 4] << 24) | (a[p + 5] << 16) | (a[p + 6] << 8) | a[p + 7]) >>> 0;
      if (!l || p + 10 + l > a.length) break;
      if (id === 'TIT2' || id === 'TPE1') {
        const e = a[p + 10],
          b = a.subarray(p + 11, p + 10 + l);
        let enc = 'utf-8';
        if (e === 0) {
          let hi = 0,
            le = 0;
          for (const c of b) {
            if (c >= 192) hi++;
            if (c > 32) le++;
          }
          enc = le && hi / le > 0.45 ? 'windows-1251' : 'windows-1252';
        } else if (e === 1) enc = b[0] === 254 ? 'utf-16be' : 'utf-16le';
        else if (e === 2) enc = 'utf-16be';
        o[id] = new TextDecoder(enc)
          .decode(b)
          .split('\0')[0]
          .replace(/^\uFEFF/, '')
          .trim();
      }
      if (o.TIT2 && o.TPE1) break;
      p += 10 + l;
    }
    return { n: o.TIT2, a: o.TPE1 };
  } catch (e) {
    return {};
  }
}
const fName = s =>
  s
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_+/g, ' ')
    .replace(/^\d{1,3}\s*[.)-]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim() || s;
// length in seconds, 0 if the device cannot play the file
const audLen = b =>
  new Promise(r => {
    const a = new Audio(),
      u = URL.createObjectURL(b),
      end = v => {
        clearTimeout(t);
        a.onloadedmetadata = a.onerror = null;
        a.removeAttribute('src');
        URL.revokeObjectURL(u);
        r(v);
      },
      t = setTimeout(() => end(0), 12000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => end(isFinite(a.duration) && a.duration > 0 ? a.duration : 1);
    a.onerror = () => end(0);
    a.src = u;
  });

const MUS = {
  L: [],
  id: null,
  q: [],
  au: null,
  u: null,
  hid: false,
  ft: 0,
  bad: new Set(),
  async init() {
    this.L = ((await DBX.all('mu:')) || []).sort((a, b) => a.at - b.at);
  },
  cur() {
    return this.L.find(t => t.id === this.id);
  },
  want() {
    const k = stComp(cur());
    return k && k !== 'FR' ? this.L.find(t => t.k === k) : null;
  },
  on() {
    return !!(
      SET.mus &&
      this.L.length &&
      !this.hid &&
      cur().s !== 'match' &&
      cur().s !== 'press' &&
      cur().s !== 'kab' &&
      (cur().s !== 'intro' || this.want())
    );
  },
  el() {
    if (!this.au) {
      const a = (this.au = new Audio());
      a.onended = () => this.next();
      a.onerror = () => {
        if (!a.getAttribute('src')) return;
        this.bad.add(this.id);
        if (this.L.some(t => !this.bad.has(t.id))) this.next();
        else {
          this.id = null;
          this.ui();
        }
      };
    }
    return this.au;
  },
  vol() {
    return Math.pow(SET.muv / 100, 1.6);
  },
  fade(to, done) {
    const a = this.el();
    clearInterval(this.ft);
    if (this.hid) {
      a.volume = to;
      return done && done();
    }
    const s = a.volume,
      n = 14;
    let i = 0;
    this.ft = setInterval(() => {
      i++;
      a.volume = clamp(s + ((to - s) * i) / n, 0, 1);
      if (i >= n) {
        clearInterval(this.ft);
        done && done();
      }
    }, 35);
  },
  go() {
    const a = this.el(),
      p = a.play();
    if (p && p.catch)
      p.catch(e => {
        if (e.name === 'NotAllowedError')
          document.addEventListener('pointerdown', () => this.sync(), { once: true });
      });
  },
  play(id) {
    const t = this.L.find(t => t.id === id);
    if (!t) return;
    const a = this.el();
    clearInterval(this.ft);
    this.id = id;
    if (this.u) URL.revokeObjectURL(this.u);
    this.u = URL.createObjectURL(t.d);
    a.src = this.u;
    a.volume = this.vol();
    if (this.on()) this.go();
    this.ui();
  },
  next() {
    const w = this.want();
    if (w && !this.bad.has(w.id)) return this.play(w.id);
    let L = this.L.filter(t => !this.bad.has(t.id) && !t.k);
    if (!L.length) L = this.L.filter(t => !this.bad.has(t.id));
    if (!L.length) return;
    let id;
    if (SET.mur && L.length > 2) {
      this.q = this.q.filter(i => L.some(t => t.id === i));
      if (!this.q.length) {
        this.q = L.map(t => t.id);
        for (let i = this.q.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.q[i], this.q[j]] = [this.q[j], this.q[i]];
        }
        if (this.q[0] === this.id) this.q.push(this.q.shift());
      }
      id = this.q.shift();
    } else id = L[(L.findIndex(t => t.id === this.id) + 1) % L.length].id;
    this.play(id);
  },
  // called after every screen change: plays in menus, fades out for a match
  sync() {
    if (this.on()) {
      const w = this.want(),
        c = this.cur();
      if (
        !c ||
        (w && w.id !== c.id && !this.bad.has(w.id)) ||
        (!w && c.k && !this.hand && this.L.some(t => !t.k))
      ) {
        this.hand = 0;
        return this.next();
      }
      if (cur().s === 'intro') FAN.stop(0.3);
      const a = this.el();
      if (a.paused) {
        a.volume = 0;
        this.go();
      }
      this.fade(this.vol());
    } else if (this.au && !this.au.paused) {
      if (this.hid) {
        clearInterval(this.ft);
        this.au.pause();
      } else this.fade(0, () => this.au.pause());
    }
  },
  hide(h) {
    this.hid = h;
    this.sync();
  },
  async del(id) {
    const t = this.L.find(t => t.id === id);
    if (!t) return;
    await DBX.del('mu:' + id);
    this.L = this.L.filter(x => x !== t);
    if (this.id === id) {
      const a = this.el();
      clearInterval(this.ft);
      a.pause();
      a.removeAttribute('src');
      this.id = null;
      if (this.on()) this.next();
    }
  },
  async add(fs, say) {
    const R = { n: 0, dup: 0, bad: [], full: 0 };
    let k = 0;
    for (const f of fs) {
      k++;
      say(k, fs.length);
      const x = (f.name.match(/\.([a-z0-9]+)$/i) || [0, ''])[1].toLowerCase(),
        ty = AUT[x] || (/^audio\//.test(f.type) ? f.type : '');
      if (!ty) {
        R.bad.push(f.name);
        continue;
      }
      if (this.L.some(t => t.f === f.name && t.d.size === f.size)) {
        R.dup++;
        continue;
      }
      let b;
      try {
        b = new Blob([await f.arrayBuffer()], { type: ty });
      } catch (e) {
        R.bad.push(f.name);
        continue;
      }
      const s = await audLen(b);
      if (!s) {
        R.bad.push(f.name);
        continue;
      }
      const g = x === 'mp3' || ty === 'audio/mpeg' ? await id3(b) : {},
        t = {
          id: Date.now().toString(36) + k,
          at: Date.now() + k,
          f: f.name,
          n: g.n || fName(f.name),
          a: g.a || '',
          s,
          d: b,
        };
      try {
        await DBX.set('mu:' + t.id, t);
      } catch (e) {
        R.full = 1;
        break;
      }
      this.L.push(t);
      R.n++;
    }
    return R;
  },
  pill() {
    const t = this.cur(),
      on = SET.mus;
    if (!this.L.length)
      return `<button class="mb tx" data-a="go:music">${IC_NT}<span>Добавить музыку</span></button>`;
    return `<button class="mb" data-a="muTog" aria-label="${on ? 'Выключить музыку' : 'Включить музыку'}">${on ? IC.pause : IC.play}</button><button class="mb tx" data-a="go:music"><span>${on && t ? esc(t.n) : 'Музыка'}</span></button>${on ? `<button class="mb" data-a="muNext" aria-label="Следующая песня">${IC_NX}</button>` : ''}`;
  },
  ui() {
    const p = $('.mnow');
    if (p) p.innerHTML = this.pill();
    document.querySelectorAll('.mul [data-t]').forEach(e => {
      const y = e.dataset.t === this.id && SET.mus;
      e.classList.toggle('on', !!y);
    });
  },
};

SCR.music = () => {
  const sg = (k, n, o) =>
      `<div class="li"><span class="g b6">${n}</span><div class="chips">${o.map(x => `<button class="ch ${SET[k] === x[0] ? 'on' : ''}" data-a="muS:${k}:${x[0]}">${x[1]}</button>`).join('')}</div></div>`,
    L = MUS.L;
  return `<div class="scr">${top_('Музыка')}<div class="main"><div class="pan g"><div class="sc mul" data-k="mul">${L.map(t => `<div class="li ${t.id === MUS.id && SET.mus ? 'on' : ''}" data-t="${t.id}"><button class="row g" style="min-width:0;gap:.7rem" data-a="muPlay:${t.id}"><i class="mi">${IC.play}</i><span class="g" style="min-width:0"><b class="b6 el">${esc(t.n)}</b>${t.a ? `<span class="mut sm el">${esc(t.a)}</span>` : ''}</span><span class="mut sm">${mmss(t.s)}</span></button><button class="b n" data-a="muCup:${t.id}">${t.k ? esc(kName(t.k)) : 'Турнир'}</button><button class="b d" data-a="muDel:${t.id}">Удалить</button></div>`).join('') || '<p class="pd" style="padding-top:.9rem">Песен пока нет. Нажмите «Добавить песни» и выберите файлы на устройстве, можно сразу несколько.</p>'}</div></div>
 <div class="pan mus"><div class="sc" data-k="mus"><div class="pd col" style="padding-top:.8rem;padding-bottom:.7rem;gap:.5rem"><button class="b p pri" data-a="muAdd">Добавить песни</button><div id="mur"></div></div>${sg(
   'mus',
   'Музыка',
   [
     [1, 'Включена'],
     [0, 'Выключена'],
   ]
 )}${sg('mur', 'Порядок', [
   [0, 'Как в списке'],
   [1, 'Вперемешку'],
 ])}<label class="li"><span class="b6">Громкость</span><input type="range" id="muv" class="g" min="0" max="100" value="${SET.muv}"></label><p class="pd sm mut" style="padding-top:.7rem">Играет в меню и в карьере, во время матча умолкает. Песни хранятся на этом устройстве. Подходят MP3, M4A, OGG, WAV и FLAC.</p></div></div></div></div>`;
};
SCR.music.after = () => {
  const r = $('#muv');
  if (r) {
    r.oninput = () => {
      SET.muv = +r.value;
      clearInterval(MUS.ft);
      if (MUS.au) MUS.au.volume = MUS.vol();
    };
    r.onchange = () => saveSet();
  }
};
ACT.muS = (k, v) => {
  SET[k] = +v;
  MUS.q = [];
  saveSet();
  render();
};
ACT.muTog = () => {
  SET.mus = SET.mus ? 0 : 1;
  saveSet();
  MUS.sync();
  MUS.ui();
};
ACT.muNext = () => MUS.next();
ACT.muPlay = id => {
  if (!SET.mus) {
    SET.mus = 1;
    saveSet();
  }
  MUS.bad.delete(id);
  MUS.hand = 1;
  MUS.play(id);
  render(1);
};
ACT.muCup = id => {
  const t = MUS.L.find(x => x.id === id);
  if (!t) return;
  const l = [
    ...Object.keys(EUR),
    ...Object.keys(LG).filter(k => LG[k].t === 1),
    'CUP_ENG',
    'CUP_ESP',
    'CUP_ITA',
    'CUP_GER',
    'CUP_FRA',
  ];
  modal(
    `<h2>${esc(t.n)}</h2><p class="sm mut">Песня будет играть на экранах турнира и перед его матчами. В общей очереди её не будет.</p><div class="chips" style="max-height:14rem;overflow:auto"><button class="ch ${t.k ? '' : 'on'}" data-a="muCs:${id}:">Без турнира</button>${l.map(k => `<button class="ch ${t.k === k ? 'on' : ''}" data-a="muCs:${id}:${k}">${kName(k)}</button>`).join('')}</div>`
  );
};
ACT.muCs = async (id, k) => {
  const t = MUS.L.find(x => x.id === id);
  if (!t) return;
  if (k)
    for (const o of MUS.L)
      if (o.k === k && o !== t) {
        o.k = '';
        await DBX.set('mu:' + o.id, o);
      }
  t.k = k || '';
  await DBX.set('mu:' + id, t);
  closeM();
  render(1);
};
ACT.muDel = async id => {
  await MUS.del(id);
  render(1);
};
ACT.muAdd = () =>
  pickF(
    1,
    async fs => {
      const say = h => {
          const e = $('#mur');
          if (e) e.innerHTML = h;
        },
        R = await MUS.add(fs, (a, b) => say(`<p class="b6">Добавляю ${a} из ${b}…</p>`));
      if (R.n && !SET.mus) {
        SET.mus = 1;
        saveSet();
      }
      if (cur().s === 'music') render(1);
      else MUS.sync();
      say(
        (R.full ? '<p class="bad b6">Не хватило места на устройстве.</p>' : '') +
          (R.n ? `<p class="good b6">Добавлено песен: ${R.n}.</p>` : '') +
          (R.dup ? `<p class="sm">Уже были в списке: ${R.dup}.</p>` : '') +
          (R.bad.length ? `<p class="bad sm">Не читаются: ${R.bad.slice(0, 6).map(esc).join(', ')}.</p>` : '')
      );
    },
    'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac'
  );
window.onHide = () => MUS.hide(true);
window.onShow = () => MUS.hide(document.hidden);
document.addEventListener('visibilitychange', () => MUS.hide(document.hidden));
