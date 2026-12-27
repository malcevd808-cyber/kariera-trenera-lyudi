'use strict';
const DBX = {
  d: null,
  open() {
    return new Promise(r => {
      try {
        const q = indexedDB.open('career', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('kv');
        q.onsuccess = () => {
          this.d = q.result;
          r(1);
        };
        q.onerror = () => r(0);
      } catch (e) {
        r(0);
      }
    });
  },
  tx(m, f) {
    return new Promise((r, j) => {
      if (!this.d) return r(undefined);
      const t = this.d.transaction('kv', m),
        q = f(t.objectStore('kv'));
      t.oncomplete = () => r(q && q.result);
      t.onerror = t.onabort = () => j(t.error);
    });
  },
  get(k) {
    return this.tx('readonly', s => s.get(k));
  },
  set(k, v) {
    return this.tx('readwrite', s => s.put(v, k));
  },
  del(k) {
    return this.tx('readwrite', s => s.delete(k));
  },
  keys(p) {
    return this.tx('readonly', s => s.getAllKeys(IDBKeyRange.bound(p, p + '\uffff')));
  },
  all(p) {
    return this.tx('readonly', s => s.getAll(IDBKeyRange.bound(p, p + '\uffff')));
  },
};
let CDB = { p: {}, c: {} };
const customDB = () => CDB;
let METAS = {};
async function saveGame(slot) {
  if (!G) return;
  slot = slot || G.slot || 1;
  G.slot = slot;
  G.rs = RS;
  const m = {
    slot,
    club: uc().n,
    ru: uc().ru,
    k0: uc().k0,
    ab: uc().ab,
    c1: uc().c1,
    c2: uc().c2,
    pat: uc().pat,
    nm: G.u.nm,
    d: G.d,
    y: G.y,
    at: Date.now(),
    pos: G.tb[uc().lg]?.[G.u.club]?.[0] ? posIn(uc().lg, G.u.club) : 0,
    lg: uc().lg,
    nx: typeof cHook === 'function' ? cHook() : '',
  };
  try {
    await DBX.set('save:' + slot, G);
    METAS[slot] = m;
    await DBX.set('metas', METAS);
    return true;
  } catch (e) {
    toast('Не удалось сохранить игру. Проверьте свободное место на устройстве.');
    return false;
  }
}
async function loadGame(slot) {
  const g = await DBX.get('save:' + slot);
  if (!g) return false;
  G = g;
  RS = g.rs || RS;
  buildNames();
  idx();
  factsToCareer();
  if (leaguesToCareer()) setTimeout(() => toast('В карьеру добавлены новые лиги и клубы'), 700);
  mgInit();
  if (!G.ms && LG[uc().lg]) awSnap();
  yuAll();
  applyTheme();
  return true;
}
async function saveSet() {
  await DBX.set('set', SET);
}
const normN = s =>
  s
    .toLowerCase()
    .replace(/[øœ]/g, 'o')
    .replace(/ł/g, 'l')
    .replace(/đ/g, 'd')
    .replace(/ı/g, 'i')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[^a-zа-яё]/g, '');
function readImg(file, s = 256) {
  return new Promise(r => {
    const u = URL.createObjectURL(file),
      i = new Image();
    i.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d'),
        k = Math.min(i.width, i.height),
        sx = (i.width - k) / 2,
        sy = Math.max(0, (i.height - k) * 0.18);
      x.imageSmoothingQuality = 'high';
      x.drawImage(i, sx, sy, k, k, 0, 0, s, s);
      URL.revokeObjectURL(u);
      r(c.toDataURL('image/webp', 0.88));
    };
    i.onerror = () => {
      URL.revokeObjectURL(u);
      r(null);
    };
    i.src = u;
  });
}
const d2b = d => {
  const [h, b] = d.split(','),
    s = atob(b),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return new Blob([a], { type: (h.match(/:(.*?);/) || [0, 'image/webp'])[1] });
};
// photos live on disk as blobs, memory only holds short links to them
const showPhoto = (k, d) => {
  if (PH[k] && PH[k].startsWith('blob:')) URL.revokeObjectURL(PH[k]);
  PH[k] = typeof d === 'string' ? d : URL.createObjectURL(d);
};
async function setPhoto(key, data) {
  if (data) {
    const b = typeof data === 'string' ? d2b(data) : data;
    await DBX.set('ph:' + key, { k: key, d: b });
    showPhoto(key, b);
  } else {
    if (PH[key] && PH[key].startsWith('blob:')) URL.revokeObjectURL(PH[key]);
    delete PH[key];
    await DBX.del('ph:' + key);
  }
}
async function setPhotos(L) {
  if (DBX.d)
    await new Promise((r, j) => {
      const t = DBX.d.transaction('kv', 'readwrite'),
        o = t.objectStore('kv');
      for (const [k, b] of L) o.put({ k, d: b }, 'ph:' + k);
      t.oncomplete = r;
      t.onerror = t.onabort = () => j(t.error);
    });
  for (const [k, b] of L) showPhoto(k, b);
}
async function faceBlob(file) {
  let i;
  try {
    i = await createImageBitmap(file);
  } catch (e) {
    return null;
  }
  const s = 256,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d'),
    k = Math.min(i.width, i.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(i, (i.width - k) / 2, Math.max(0, (i.height - k) * 0.18), k, k, 0, 0, s, s);
  i.close && i.close();
  return new Promise(r => c.toBlob(r, 'image/webp', 0.86));
}

// ---------- picture import ----------
async function setCrest(k, d) {
  if (d) {
    crLoad(k, d);
    await DBX.set('cr:' + k, { k, d });
  } else {
    delete CR[k];
    delete CRI[k];
    KC.clear();
    await DBX.del('cr:' + k);
  }
}
function readPng(file, s = 256) {
  return new Promise(r => {
    const u = URL.createObjectURL(file),
      i = new Image();
    i.onload = () => {
      const w = i.width || s,
        h = i.height || s,
        k = Math.min(s / w, s / h, 4),
        c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(i, (s - w * k) / 2, (s - h * k) / 2, w * k, h * k);
      URL.revokeObjectURL(u);
      r(c.toDataURL('image/webp', 0.92));
    };
    i.onerror = () => {
      URL.revokeObjectURL(u);
      r(null);
    };
    i.src = u;
  });
}
const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  gif: 'image/gif',
  avif: 'image/avif',
};
const extOf = n => (n.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
// reads the list of files without unpacking; understands archives over 4 GB, over 65535 files and split into parts (.001 .002 or .z01 .z02 .zip)
async function unzip(file, want) {
  want = want || (n => MIME[extOf(n)] && !n.includes('__MACOSX'));
  const st0 = file.parts || [0],
    len = file.size,
    tl = Math.max(0, len - 66000),
    tail = new DataView(await file.slice(tl).arrayBuffer());
  let e = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--)
    if (tail.getUint32(i, true) === 0x06054b50) {
      e = i;
      break;
    }
  if (e < 0) throw new Error('zip');
  const U = (v, p) => Number(v.getBigUint64(p, true));
  if (!file.parts && tail.getUint16(e + 4, true) > 0 && tail.getUint16(e + 4, true) !== 65535)
    throw new Error('part');
  let n = tail.getUint16(e + 10, true),
    cs = tail.getUint32(e + 12, true),
    co = tail.getUint32(e + 16, true),
    cd0 = tail.getUint16(e + 6, true);
  if (
    (n === 65535 || cs === 0xffffffff || co === 0xffffffff || cd0 === 65535) &&
    e >= 20 &&
    tail.getUint32(e - 20, true) === 0x07064b50
  ) {
    const dk = tail.getUint32(e - 16, true),
      at = U(tail, e - 12) + (st0[dk] || 0),
      z = new DataView(await file.slice(at, at + 56).arrayBuffer());
    if (z.getUint32(0, true) === 0x06064b50) {
      n = U(z, 32);
      cs = U(z, 40);
      co = U(z, 48);
      cd0 = z.getUint32(20, true);
    }
  }
  co += st0[cd0] || 0;
  const cb = await file.slice(co, co + cs).arrayBuffer(),
    cd = new DataView(cb),
    td = new TextDecoder(),
    out = [];
  let p = 0;
  for (let i = 0; i < n && p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50; i++) {
    const m = cd.getUint16(p + 10, true),
      nl = cd.getUint16(p + 28, true),
      xl = cd.getUint16(p + 30, true),
      kl = cd.getUint16(p + 32, true),
      nm = td.decode(new Uint8Array(cb, p + 46, nl));
    let z = cd.getUint32(p + 20, true),
      us = cd.getUint32(p + 24, true),
      dk = cd.getUint16(p + 34, true),
      lo = cd.getUint32(p + 42, true);
    const q0 = p + 46 + nl;
    p = q0 + xl + kl;
    if (!want(nm)) continue;
    if (z === 0xffffffff || us === 0xffffffff || lo === 0xffffffff || dk === 65535)
      for (let q = q0; q + 4 <= q0 + xl;) {
        const id = cd.getUint16(q, true),
          l = cd.getUint16(q + 2, true);
        if (id === 1) {
          let a = q + 4;
          if (us === 0xffffffff) a += 8;
          if (z === 0xffffffff) {
            z = U(cd, a);
            a += 8;
          }
          if (lo === 0xffffffff) {
            lo = U(cd, a);
            a += 8;
          }
          if (dk === 65535) dk = cd.getUint32(a, true);
          break;
        }
        q += 4 + l;
      }
    lo += st0[dk] || 0;
    out.push({
      name: nm,
      size: z,
      async blob() {
        const h = new DataView(await file.slice(lo, lo + 30).arrayBuffer());
        if (h.getUint32(0, true) !== 0x04034b50) return null;
        const st = lo + 30 + h.getUint16(26, true) + h.getUint16(28, true),
          raw = file.slice(st, st + z);
        let b = raw;
        if (m === 8)
          b = await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
        else if (m !== 0) return null;
        return new Blob([b], { type: MIME[extOf(nm)] });
      },
    });
  }
  return out;
}
const pad3 = n => String(n).padStart(3, '0');
// puts parts of one archive together: x.zip.001+x.zip.002 or x.z01+x.zip
function joinParts(fs) {
  const G_ = {},
    out = [];
  for (const f of fs) {
    let m = f.name.match(/^(.*)\.(\d{3})$/);
    if (m) {
      (G_['n' + m[1]] = G_['n' + m[1]] || []).push([+m[2], f]);
      continue;
    }
    m = f.name.match(/^(.*?)\.z(\d{2})(?:\s?\(\d+\))?(?:\.bin)?$/i);
    if (m) {
      (G_['z' + m[1]] = G_['z' + m[1]] || []).push([+m[2], f]);
      continue;
    }
    out.push(f);
  }
  for (const k in G_) {
    const L = G_[k].sort((a, b) => a[0] - b[0]).map(x => x[1]),
      nm = k.slice(1);
    let P0 = null;
    if (k[0] === 'z') {
      const zs = out.filter(f => /\.zip$/i.test(f.name));
      let i = out.findIndex(f => f.name.toLowerCase() === nm.toLowerCase() + '.zip');
      if (i < 0 && zs.length === 1) i = out.indexOf(zs[0]);
      if (i >= 0) L.push(out.splice(i, 1)[0]);
      else L.lone = 1;
      let a = 0;
      P0 = L.map(f => {
        const o = a;
        a += f.size;
        return o;
      });
    }
    const b = new Blob(L);
    Object.defineProperty(b, 'name', { value: /\.zip$/i.test(nm) ? nm : nm + '.zip' });
    b.parts = P0;
    b.lone = L.lone;
    out.push(b);
  }
  return out;
}
const normC = s =>
  normN(
    ' ' +
      s
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[._\-]+/g, ' ') +
      ' '
  ).length
    ? normN(
        (' ' + s.toLowerCase().replace(/[._\-]+/g, ' ') + ' ')
          .replace(/ (fc|cf|afc|sc|ac|as|ssc|rc|cd|ud|sd|фк|logo|crest|badge|эмблема|лого) /g, ' ')
          .replace(/ (fc|cf|afc|sc|ac|as|logo|crest|badge) /g, ' ')
      )
    : '';
const normW = s =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim();
function impIndex() {
  const c = {},
    p = {},
    l = {},
    short = {};
  DB.clubs.forEach(x => {
    const e = CDB.c[x[0]] || {};
    for (const n of [x[0], x[1], e.n, e.ru])
      if (n) {
        const k = normC(n);
        if (k) c[k] = x[0];
      }
  });
  const sc = {};
  DB.players.forEach(x => {
    const K = phk(x),
      pt = k => {
        if (k && !(sc[k] >= x[7])) {
          sc[k] = x[7];
          p[k] = K;
        }
      };
    pt(normN(x[1]));
    pt(normN(pk(x)));
    if (x[2]) pt(normN(x[2]));
    const a = x[1].split(' ');
    if (a.length > 1) {
      const q = normN(a.slice(1).join(' '));
      short[q] = short[q] === undefined ? K : null;
    }
  });
  if (G)
    G.pl.forEach(x => {
      if (x && !x.k) p[normN(x.n)] = x.n;
    });
  const al = {
    UCL: ['Champions League', 'UEFA Champions League'],
    UEL: ['Europa League', 'UEFA Europa League'],
    UECL: ['Conference League', 'UEFA Conference League', 'Europa Conference League'],
    FRA1: ['Ligue 1', 'Ligue 1 McDonalds'],
    FRA2: ['Ligue 2', 'Ligue 2 BKT'],
    POR1: ['Primeira Liga', 'Liga Portugal'],
    TUR1: ['Super Lig', 'Trendyol Super Lig'],
    BEL1: ['Belgian Pro League', 'Jupiler Pro League'],
    BRA1: ['Brasileirao', 'Brasileirao Serie A', 'Campeonato Brasileiro Serie A', 'Brasileiro Serie A'],
    ARG1: ['Liga Profesional Argentina', 'Argentina Primera Division'],
    USA1: ['MLS', 'Major League Soccer'],
    MEX1: ['Liga MX'],
    CUP_FRA: ['Coupe de France'],
    CUP_POR: ['Taca de Portugal'],
    CUP_TUR: ['Turkish Cup'],
    CUP_BEL: ['Belgian Cup'],
    CUP_BRA: ['Copa do Brasil'],
    CUP_ARG: ['Copa Argentina'],
    CUP_USA: ['US Open Cup'],
    ACL: ['AFC Champions League', 'AFC Champions League Elite'],
    ENG1: ['Premier League'],
    ENG2: ['Championship', 'EFL Championship'],
    ESP1: ['La Liga', 'LaLiga'],
    ESP2: ['La Liga 2', 'Segunda'],
    ITA1: ['Serie A'],
    ITA2: ['Serie B'],
    GER1: ['Bundesliga'],
    GER2: ['2 Bundesliga', 'Bundesliga 2'],
    NED1: ['Eredivisie'],
    NED2: ['Eerste Divisie'],
    KSA1: ['Saudi Pro League'],
    KSA2: ['Saudi First Division'],
    CUP_ENG: ['FA Cup'],
    LC_ENG: ['EFL Cup', 'Carabao Cup', 'League Cup'],
    CUP_ESP: ['Copa del Rey'],
    CUP_ITA: ['Coppa Italia'],
    CUP_GER: ['DFB Pokal'],
    CUP_NED: ['KNVB Beker', 'KNVB Cup'],
    CUP_KSA: ['Kings Cup', "King's Cup"],
  };
  const l2 = {};
  for (const k of Object.keys(al).sort((a, b) => (LG[b]?.t || 1) - (LG[a]?.t || 1)))
    for (const n of [...al[k], kName(k)]) {
      l[normN(n)] = k;
      l2[hn(n)] = k;
    } // a player's full name somewhere inside a long file name: "Erling Haaland 2025 (cropped)"
  const find = b => {
    const w = b
      .split(/[\s._,()\[\]–—-]+/)
      .map(normN)
      .filter(Boolean);
    for (let n = Math.min(5, w.length); n > 1; n--)
      for (let i = 0; i + n <= w.length; i++) {
        const k = w.slice(i, i + n).join('');
        if (k.length > 6 && p[k]) return p[k];
      }
    return null;
  };
  const fm = {};
  (DB.fm || []).forEach((u, i) => {
    const x = u && DB0[i];
    if (x) fm[u] = phk(x);
  });
  return { c, p, l, l2, short, find, fm };
}
// Football Manager packs name faces by number: 12345.png or face_12345.png
const fmNo = n => {
  const m = n.replace(/^.*\//, '').match(/^(?:face_|f_|p)?(\d{4,12})\.(png|jpe?g|webp)$/i);
  return m ? +m[1] : 0;
};
async function impFiles(fs, on) {
  let L = [],
    skip = 0;
  const FI = impIndex().fm,
    rar = [],
    part = [],
    ok = n => {
      if (!MIME[extOf(n)] || n.includes('__MACOSX')) return false;
      const u = fmNo(n);
      if (u && !FI[u]) {
        skip++;
        return false;
      }
      return true;
    };
  for (const f of joinParts([...fs])) {
    if (/^(rar|7z)$/.test(extOf(f.name))) {
      rar.push(f.name);
      continue;
    }
    if (extOf(f.name) === 'zip' || (f.type || '').includes('zip')) {
      if (f.lone) {
        part.push(f.name);
        continue;
      }
      try {
        if (on) on(0, 0);
        L.push(...(await unzip(f, ok)));
      } catch (e) {
        if (e.message === 'part') {
          part.push(f.name);
          continue;
        }
        L.push({ name: f.name, bad: 1 });
      }
    } else if (ok(f.name) || !MIME[extOf(f.name)])
      L.push({ name: f.name, size: f.size, blob: async () => f });
  }
  // names like "512x512/club.site.cc.png": drop the site tail and the size, keep the largest picture of each target
  const X = impIndex(),
    R = { c: 0, p: 0, l: 0, miss: [] },
    T = new Map(),
    miss = new Set();
  for (const f of L) {
    const path = f.name.split('/'),
      raw = path.pop().replace(/\.[a-z0-9]+$/i, ''),
      px = +((path.join('/') + ' ' + raw).match(/(\d{2,4})\s?[xх×]\s?\d{2,4}/) || [0, 0])[1],
      b =
        raw
          .replace(/[._ -]*\d{2,4}\s?[xх×]\s?\d{2,4}(px)?/gi, '')
          .replace(/(\.[a-z0-9-]{3,})?\.(cc|com|net|org|io|info)$/i, '')
          .replace(/\.[0-9a-f]{8}$/i, '') || raw,
      dir = path.join('/').toLowerCase(),
      pl = /player|игрок|photo|фото|face|лица/.test(dir),
      k = normN(b),
      kc = normC(b);
    const u = fmNo(f.name);
    let t = null,
      w = 2;
    if (!f.bad) {
      if (u && X.fm[u]) t = 'p:' + X.fm[u];
      else if (!pl && (X.l2[hn(b)] || X.l[k])) t = 'l:' + (X.l2[hn(b)] || X.l[k]);
      else if (!pl && CLA[normW(b)]) t = 'c:' + CLA[normW(b)];
      else if (!pl && X.c[kc]) t = 'c:' + X.c[kc];
      else if (X.p[k]) t = 'p:' + X.p[k];
      else if (X.short[k]) t = 'p:' + X.short[k];
      else if (X.c[kc]) t = 'c:' + X.c[kc];
      else if (X.find(b)) t = 'p:' + X.find(b);
      else if (!pl && !/(^|\D)20[0-3]\d(\D|$)/.test(b)) {
        const i = clubOf(b.replace(/[._-]+/g, ' '));
        if (i != null && i >= 0) {
          t = 'c:' + DB.clubs[i][0];
          w = 1;
        }
      }
    }
    if (!t) {
      miss.add(b);
      continue;
    }
    const q = { f, b, k, px, w, yr: +(b.match(/(?:^|\D)(20[0-3]\d)(?!\d)/) || [0, 0])[1], sz: f.size || 0 };
    (T.get(t) || T.set(t, []).get(t)).push(q);
  }
  // "deportivo" next to "deportivo la coruna" in one set is Alaves
  const dl = 'c:Deportivo La Coruña',
    da = 'c:Alavés',
    DL = T.get(dl);
  if (DL && !T.has(da)) {
    const a = DL.filter(q => q.k === 'deportivo'),
      o = DL.filter(q => q.k !== 'deportivo');
    if (a.length && o.length) {
      T.set(da, a);
      T.set(dl, o);
    }
  }
  let i = 0,
    buf = [];
  const flush = async () => {
      if (!buf.length) return;
      const B = buf;
      buf = [];
      await setPhotos(B);
      R.p += B.length;
    },
    J = [...T],
    W = async () => {
      while (J.length) {
        const [t, Q] = J.shift(),
          m = Q.sort((a, b) => b.w - a.w || b.yr - a.yr || b.px - a.px || b.sz - a.sz),
          z = t[0];
        let d = null;
        for (const q of m.slice(0, 3)) {
          try {
            const bl = await q.f.blob();
            d = bl && (z === 'p' ? await faceBlob(bl) : await readPng(bl));
          } catch (e) {}
          if (d) break;
        }
        if (d) {
          if (z === 'p') {
            buf.push([t.slice(2), d]);
            if (buf.length >= 40) await flush();
          } else {
            await setCrest(t, d);
            R[z]++;
          }
        } else miss.add(m[0].b);
        i++;
        if (on && i % 10 === 0) {
          on(i, T.size);
          await new Promise(r => setTimeout(r));
        }
      }
    };
  await Promise.all([W(), W(), W()]);
  await flush();
  R.skip = skip;
  R.rar = rar;
  R.part = part;
  R.miss = [...miss];
  return R;
}
