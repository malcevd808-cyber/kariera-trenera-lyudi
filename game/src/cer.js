'use strict';
// ---------- award ceremony on the pitch ----------
// heads: skin against the base body, brightness of the face and of the hair
const HEADS = {
  Sports_Male_02: [[1, 1, 1], 181, 42],
  Sports_Male_03: [[0.83, 0.8, 0.68], 142, 11],
  Business_Male_01: [[0.87, 0.89, 0.88], 159, 33],
  Business_Male_02: [[0.96, 1, 0.97], 178, 19],
  Business_Male_03: [[0.99, 1, 1], 183, 19],
  Business_Male_05: [[0.78, 0.77, 0.66], 135, 34],
  Business_Male_06: [[0.87, 0.83, 0.77], 151, 25],
  Male_Adult_02: [[0.9, 0.97, 0.95], 169, 27],
  Male_Adult_04: [[0.69, 0.68, 0.59], 119, 28],
  Male_Adult_06: [[0.93, 0.99, 0.98], 174, 45],
  Male_Adult_07: [[0.92, 0.9, 0.83], 161, 21],
  Male_Adult_08: [[0.92, 0.93, 0.89], 166, 42],
  Male_Adult_10: [[0.94, 0.95, 0.76], 163, 12],
  Male_Adult_12: [[0.49, 0.45, 0.39], 82, 20],
  Male_Adult_16: [[0.94, 1, 1], 178, 123],
  Male_Adult_20: [[0.88, 0.9, 0.96], 164, 41],
  Male_Adult_01: [[0.76, 0.8, 0.8], 142, 23],
  Business_Male_04: [[0.84, 0.81, 0.78], 148, 150],
  Male_Adult_09: [[0.86, 0.91, 0.86], 156, 36],
  Male_Adult_11: [[1, 1, 1], 191, 68],
  Male_Adult_13: [[0.91, 0.87, 0.86], 162, 37],
  Medical_Male_01: [[0.92, 0.94, 0.9], 161, 25],
  Medical_Male_02: [[0.93, 0.97, 0.96], 171, 52],
  Police_Male_06: [[0.87, 0.93, 0.92], 163, 31],
  Police_Male_07: [[0.92, 0.93, 0.94], 171, 21],
  Sports_Male_01: [[1, 1, 1], 186, 62],
  Sports_Male_04: [[0.95, 0.97, 0.96], 175, 48],
};
const imgOf = s =>
  new Promise(r => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = s;
  });
// a photo of the player only helps to choose the closest head: how light the face is and how dark the hair
async function toneOf(p) {
  const u = PH[pkey(p)];
  if (!u) return null;
  const i = await imgOf(u);
  if (!i) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, 0, 0, 48, 48);
  let d;
  try {
    d = x.getImageData(0, 0, 48, 48).data;
  } catch (e) {
    return null;
  }
  const av = (x0, y0, x1, y1) => {
    let s = 0,
      n = 0;
    for (let y = y0; y < y1; y++)
      for (let q = x0; q < x1; q++) {
        const k = (y * 48 + q) * 4;
        if (d[k + 3] > 160) {
          s += d[k] + d[k + 1] + d[k + 2];
          n++;
        }
      }
    return n > 6 ? s / n / 3 : null;
  };
  const f = av(17, 22, 31, 30);
  if (f === null) return null;
  return { f, h: av(16, 4, 32, 10) };
}
async function headsFor(L) {
  const used = {},
    o = [];
  for (const p of L) {
    const t = await toneOf(p),
      h = hash('hd' + (p.k || p.n)),
      // a boy of the academy is known by his portrait
      own = yuIs(p.fc) && !t ? buGet(p.fc).h : '',
      old = p.b != null && G ? ageOf(p, G.d) : 25;
    let b = null,
      bv = 1e9;
    Object.keys(HEADS).forEach((k, i) => {
      const H = HEADS[k];
      let v = (used[k] || 0) * 26 + ((h >> (i % 20)) & 7);
      if (t) {
        v +=
          Math.abs(H[1] - t.f * 1.02) * 1.1 +
          (t.h != null ? Math.abs(Math.min(120, H[2]) - Math.min(120, t.h * 0.8)) * 0.22 : 0);
      } else v += ((h * (i + 3)) % 97) * 0.5 + (k === 'Business_Male_04' ? 20 : 0);
      if (k === own) v -= 200;
      if (k === 'Male_Adult_13' && old < 34) v += 1e4;
      if (v < bv) {
        bv = v;
        b = k;
      }
    });
    used[b] = (used[b] || 0) + 1;
    o.push(b);
  }
  return o;
}
let KBASE = null,
  KSH = null;
// paints the kit of the club, the name, the number and the medal on the football body
async function kitBase() {
  KBASE = KBASE || (await imgOf('img/press/m/p/body_kit.webp'));
  KSH = KSH || (await imgOf('img/press/m/p/body_sh.webp'));
}
async function kitSkin(head, k, o) {
  await kitBase();
  return kitSheet(HEADS[head][0], k, o);
}
function kitSheet(skin, k, o) {
  const c = document.createElement('canvas');
  const z2 = o.z || 1;
  c.width = c.height = 1024 * z2;
  // rd: the sheet will be read back pixel by pixel, not shown
  const x = c.getContext('2d', o.rd ? { willReadFrequently: true } : undefined),
    A = k.c,
    B = k.d,
    P = k.p,
    S = shortsOf(k);
  x.scale(z2, z2);
  x.drawImage(KBASE, 0, 0, 1024, 1024);
  const r = skin.map(v => Math.round(Math.min(1, v) * 255));
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = `rgb(${r})`;
  x.fillRect(0, 205, 292, 112);
  x.fillRect(732, 205, 292, 112);
  x.fillRect(0, 590, 312, 434);
  x.fillRect(716, 590, 308, 434);
  x.globalCompositeOperation = 'source-over';
  // boots stay as they are: put them back, the forearm next to them keeps its tint
  x.save();
  x.beginPath();
  for (const m of [v => v, v => 1024 - v]) {
    [250, 740, 250, 874, 240, 874, 240, 904, 262, 904, 214, 988, 214, 1024, 400, 1024, 400, 740].forEach(
      (v, i, L) => {
        if (i % 2) x[i > 1 ? 'lineTo' : 'moveTo'](m(L[i - 1]), v);
      }
    );
    x.closePath();
  }
  x.clip();
  x.drawImage(KBASE, 0, 0, 1024, 1024);
  x.restore();
  const box = (X, Y, W, H, f) => {
    x.fillStyle = f;
    x.fillRect(X, Y, W, H);
  };
  // body of the shirt; the back is upside down on the sheet
  x.save();
  x.beginPath();
  x.rect(352, 78, 322, 780);
  x.clip();
  box(352, 78, 322, 780, A);
  if (P === 'v') {
    for (let i = 0; i < 9; i += 2) box(512 - 161 + i * 36 - 1, 78, 36, 780, B);
  } else if (P === 'h') {
    for (let y = 86; y < 860; y += 88) box(352, y, 322, 44, B);
  } else if (P === 'b') {
    x.fillStyle = B;
    x.fillRect(512, 490, 170, 380);
    x.fillRect(352, 78, 160, 412);
  } else if (P === 'q') {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 9; j++) if ((i + j) % 2) box(352 + i * 81, 78 + j * 88, 81, 88, B);
  } else if (P === 'c') {
    box(452, 78, 120, 780, B);
  } else if (P === 'd') {
    x.fillStyle = B;
    x.beginPath();
    x.moveTo(400, 520);
    x.lineTo(470, 520);
    x.lineTo(672, 800);
    x.lineTo(672, 860);
    x.lineTo(600, 860);
    x.closePath();
    x.fill();
  }
  x.restore();
  box(290, 8, 72, 304, A);
  box(664, 8, 72, 304, A);
  box(256, 292, 156, 352, A);
  box(612, 292, 164, 352, A);
  if (P === 'h')
    for (const X of [256, 612]) for (let i = 0; i < 4; i++) box(X + i * 42 + 10, 292, 20, 352, B);
  const tr = cdist(A, B) > 45 ? B : '#F2F4F6';
  box(256, 292, 26, 352, tr);
  box(748, 292, 28, 352, tr);
  x.strokeStyle = tr;
  x.lineWidth = 17;
  x.beginPath();
  x.ellipse(512, 489, 42, 29, 0, 0, 7);
  x.stroke();
  box(0, 0, 290, 211, S);
  box(734, 0, 290, 211, S);
  const st = cdist(S, A) > 60 ? A : tr;
  box(0, 196, 290, 12, st);
  box(734, 196, 290, 12, st);
  const sk = P === 's' ? A : S;
  // the hem of a sleeve starts right after the sock
  box(0, 316, 266, 250, sk);
  box(758, 316, 266, 250, sk);
  const s2 = cdist(sk, B) > 60 ? B : '#F2F4F6';
  for (const X of [0, 758]) {
    box(X, 340, 266, 14, s2);
    box(X, 362, 266, 8, s2);
  }
  // soft folds
  const g = (X, Y, W, H, a, b) => {
    const q = x.createLinearGradient(X, 0, X + W, 0);
    q.addColorStop(0, `rgba(0,0,0,${a})`);
    q.addColorStop(0.5, `rgba(0,0,0,${b})`);
    q.addColorStop(1, `rgba(0,0,0,${a})`);
    x.fillStyle = q;
    x.fillRect(X, Y, W, H);
  };
  // the sleeves lie next to the body on the sheet and must not get its shadow
  x.save();
  x.beginPath();
  for (const m of [v => v, v => 1024 - v]) {
    x.moveTo(512, 78);
    for (const [X, Y] of [
      [368, 78],
      [368, 312],
      [395, 345],
      [409, 400],
      [409, 540],
      [395, 585],
      [368, 612],
      [368, 858],
      [512, 858],
    ])
      x.lineTo(m(X), Y);
    x.closePath();
  }
  x.clip();
  g(368, 78, 288, 780, 0.2, 0);
  x.restore();
  const ik = P === 's' ? ink(A) : lum(A) < 0.4 && lum(B) < 0.4 ? '#FFFFFF' : '#FFFFFF',
    ed = ink(ik);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.save();
  x.translate(512, 292);
  x.rotate(Math.PI);
  const tx = (t, f, Y, w) => {
    x.font = f;
    x.lineJoin = 'round';
    if (P !== 's') {
      x.lineWidth = w;
      x.strokeStyle = ed === '#FFFFFF' ? '#F4F6F8' : '#10151D';
      x.strokeText(t, 0, Y);
    }
    x.fillStyle = ik;
    x.fillText(t, 0, Y);
  };
  if (o.no) tx(String(o.no), '800 190px "Sofia Sans Extra Condensed",sans-serif', 8, 12);
  if (o.nm) {
    let z = 54;
    const t = o.nm.toUpperCase();
    x.font = `800 ${z}px "Sofia Sans Extra Condensed",sans-serif`;
    const w = x.measureText(t).width;
    if (w > 190) z = Math.max(26, (z * 190) / w);
    tx(t, `800 ${z}px "Sofia Sans Extra Condensed",sans-serif`, -106, 7);
  }
  x.restore();
  if (o.cr) x.drawImage(o.cr, 545, 592, 46, 46);
  // folds of the cloth
  if (KSH) {
    x.globalCompositeOperation = 'multiply';
    x.drawImage(KSH, 250, 0, 526, 860, 250, 0, 526, 860);
    x.drawImage(KSH, 0, 0, 290, 211, 0, 0, 290, 211);
    x.drawImage(KSH, 734, 0, 290, 211, 734, 0, 290, 211);
    x.drawImage(KSH, 0, 316, 250, 250, 0, 316, 250, 250);
    x.drawImage(KSH, 776, 316, 248, 250, 776, 316, 248, 250);
    x.globalCompositeOperation = 'source-over';
  }
  // medal
  if (o.md) {
    x.strokeStyle = o.md;
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(480, 512);
    x.lineTo(512, 652);
    x.lineTo(544, 512);
    x.stroke();
    const q = x.createRadialGradient(506, 664, 2, 512, 670, 22);
    q.addColorStop(0, '#FFF3C4');
    q.addColorStop(0.5, '#E8B63E');
    q.addColorStop(1, '#8A5E12');
    x.fillStyle = q;
    x.beginPath();
    x.arc(512, 670, 21, 0, 7);
    x.fill();
  }
  return c;
}
// picture behind the podium
async function cerArt(k, c) {
  const t = compTh(k) || TH.LC,
    W = 2048,
    H = 1370,
    v = document.createElement('canvas');
  v.width = W;
  v.height = H;
  const x = v.getContext('2d');
  x.drawImage(wallCv(t, W, H), 0, 0);
  const q = x.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.42, W * 0.62);
  q.addColorStop(0, rgba(t.d, 0.72));
  q.addColorStop(1, rgba(t.d, 0.1));
  x.fillStyle = q;
  x.fillRect(0, 0, W, H);
  const i = await crImg(c);
  if (i) for (const X of [250, W - 250]) x.drawImage(i, X - 140, 120, 280, 280);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#FFFFFF';
  const f = (s, z, m, y) => {
    const F = q => `900 ${q}px "Flex Wide","Golos Text",sans-serif`;
    x.font = F(z);
    const l = x.measureText(s).width;
    if (l > m) x.font = F((z * m) / l);
    x.fillText(s, W / 2, y);
  };
  x.shadowColor = 'rgba(0,0,0,.45)';
  x.shadowBlur = 26;
  f(LG[k] ? 'ЧЕМПИОНЫ' : 'ПОБЕДИТЕЛИ', 190, W * 0.6, 215);
  x.fillStyle = t.b;
  f(kName(k).toUpperCase(), 96, W * 0.56, 365);
  x.shadowBlur = 0;
  x.fillStyle = 'rgba(255,255,255,.88)';
  f(`${G.cy ?? G.y}/${((G.cy ?? G.y) + 1) % 100}`, 72, W * 0.4, 478);
  return v;
}
// frames of the cup: the own trophy of the player or the one of the game
async function cerCup(k) {
  const q = trKey(k),
    m = TRM[q];
  if (!m) return null;
  const my = m.my,
    z = my || !TBL() ? '' : '_l',
    i = await loadImg(`tr/${q}${z}.webp`);
  if (!i) return null;
  return { i, m: z ? { ...m, w: m.W, h: m.H } : m };
}
const CER = Object.assign(Object.create(PRS), {
  S: null,
  k: 0,
  wt: null,
  on() {
    return cur().s === 'cer' && $('#cerr');
  },
  html(k) {
    return `<div class="scr prs" id="cerr"><div class="pr3" id="pr3"></div><div class="prv cev"></div><div class="prt">${badge(uc(), 's')}<b class="wd">${kName(k)}</b><span class="sm">Награждение</span><div class="sp"></div><button class="b" data-a="cerS" id="prsk">Пропустить</button></div><div class="prl" id="prl"></div><div class="cee" id="cee"></div><div class="prw ld" id="prw" style="${LDG.col(uc())}">${LDG.html('cer', 'Команда выходит на поле', 'prp')}</div></div>`;
  },
  team() {
    const c = uc(),
      t = G.u.tac,
      n = TBL() ? 11 : 9;
    let L = t.xi.filter(i => i != null && P(i) && P(i).c === c.i).map(P);
    if (L.length < n)
      L = L.concat(
        c.sq
          .map(P)
          .filter(p => !L.includes(p))
          .sort((a, b) => b.o - a.o)
      ).slice(0, n);
    const cap = P(t.cap) && c.sq.includes(t.cap) ? P(t.cap) : L.slice().sort((a, b) => b.o - a.o)[0];
    L = [cap, ...L.filter(p => p !== cap)].slice(0, n);
    return L;
  },
  async load(k) {
    const c = uc(),
      host = $('#pr3'),
      tk = this.k,
      ok = () => {
        if (tk !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#prp');
        if (e) e.style.width = v + '%';
      };
    await trxLib();
    ok();
    const cv = document.createElement('canvas');
    host.appendChild(cv);
    const S = new TRX.Pitch(cv, 'img/pitch/', 'img/press/m/');
    this.S = S;
    const t = compTh(k) || TH.LC;
    await S.init({
      art: await cerArt(k, c),
      ads: await adSheet(c, kName(k), t),
      clips: 'img/press/clips.bin',
      tint: cl3(t.a),
      col: wallCol(c),
    });
    ok();
    bar(25);
    const cp = await cerCup(k);
    if (cp) S.cup(cp.i, cp.m, 0.68);
    ok();
    const L = this.team(),
      H = await headsFor(L),
      kt = kitOf(c),
      cr = await crImg(c),
      md = t.a;
    ok();
    const spot = [
        [0, -5.34],
        [-1.76, -5.1],
        [1.78, -5.1],
        [-0.9, -5.06],
        [-0.45, -6.0],
        [0.46, -6.0],
        [-1.36, -5.98],
        [1.37, -5.98],
        [-2.24, -5.95],
        [2.26, -5.95],
        [-3.5, -4.75, 0.42, 0],
      ],
      plan = L.map((p, i) => ({
        id: H[i],
        p,
        s: spot[i],
        kt: () => kitSkin(H[i], p.pos[0] === 'GK' ? GKK(c) : kt, { no: p.no, nm: sn(p), cr, md }),
      }));
    plan.push({ id: LOOK(), me: 1, s: [0.9, -5.06] });
    if (TBL())
      plan.push(
        { id: 'Male_Adult_14', ph: 1, s: [-2.75, -3.05, Math.PI + 0.75, 0] },
        {
          id: 'Male_Adult_08' === LOOK() ? 'Business_Male_07' : 'Male_Adult_08',
          ph: 1,
          s: [2.85, -3.0, Math.PI - 0.78, 0],
        }
      );
    this.m = [];
    let n = 0;
    const q = plan.slice(),
      one = async z => {
        let m = null;
        try {
          const kv = z.kt ? await z.kt() : null;
          m = await S.add(z.id, z.me || z.p, z.ph ? 512 : 0, kv ? () => kv : null);
        } catch (e) {
          console.warn('cer', z.id, e.message);
        }
        ok();
        n++;
        bar(25 + (n / plan.length) * 68);
        if (!m) return;
        m.z = z;
        m.ph = Math.random() * 6;
        this.m.push(m);
        S.man(m, z.s[0], z.s[1], z.s[2] || 0, z.s[3] ?? 0.7);
        if (z.me) this.me = m;
        if (m.z.p === L[0]) this.cap = m;
        if (z.ph) {
          m.play('m_crouch_idle', { at: Math.random() * 4, fade: 0 });
          m.upper('m_take_picture', { at: Math.random() * 4 });
        } else
          m.play(
            m === this.cap
              ? 'm_idle_neutral_01'
              : pick(['m_claphands_02', 'm_claphands_02', 'm_idle_neutral_02', 'm_idle_neutral_03']),
            { at: Math.random() * 5, fade: 0, loop: true }
          );
      },
      work = async () => {
        while (q.length) await one(q.shift());
      };
    await Promise.all([work(), work(), work()]);
    if (!this.cap) throw new Error('team');
    for (const m of this.m)
      if (m !== this.cap && !m.z.ph && !m.n.includes('clap'))
        m.upper('m_claphands_01', { at: Math.random() * 4 });
    this.cu = { x: 0, y: 1.62, z: -4.86, a: 0, r: 0, h: null };
    S.paper([c.c1, c.c2, t.a, t.b, '#F4D06F', '#FFFFFF'], TBL() ? 1100 : 650);
    this.q = Math.min(1.5, window.devicePixelRatio || 1);
    this.fit();
    this.place(0);
    S.warm();
    bar(100);
    this.cl = [t.a, t.b, '#FFD98A', lum(c.c1) > 0.03 ? c.c1 : '#FFFFFF'];
    this.last = 0;
    this.ft = this.fn = 0;
    this.T = 0;
    this.joy = 0;
    this.hw = 0;
    requestAnimationFrame(t_ => this.loop(t_, S));
  },
  // the cup and the hands that hold it
  place(dt) {
    const u = this.cu,
      S = this.S;
    this.T += dt;
    const t = this.T,
      h = u.h;
    let y = u.y,
      x = u.x,
      r = u.r;
    if (h && this.joy > 0) {
      const b = Math.abs(Math.sin(t * 4.4)) * this.joy;
      y += 0.055 * b;
      x += 0.05 * Math.sin(t * 2.1) * this.joy;
      r += 0.09 * Math.sin(t * 2.3) * this.joy;
    }
    u.a += dt * 0.5;
    S.setCup(x, y, u.z, u.a, r);
    this.cx = x;
    this.cy = y;
    this.cr = r;
  },
  hold(m) {
    if (this.cu.h && this.cu.h !== m) this.cu.h.reach = null;
    this.cu.h = m;
    if (!m) return;
    const a = this.S.V(0, 0, 0),
      b = this.S.V(0, 0, 0);
    m.reach = () => {
      const S = this.S,
        w = Math.min(0.21, S.tqw * 0.4),
        h = S.tqh,
        c = Math.cos(this.cr),
        s = Math.sin(this.cr),
        g = this.gp ?? 0.34;
      a.set(this.cx + w * c - g * h * s, this.cy + g * h * c + w * s, this.cu.z + 0.02);
      b.set(this.cx - w * c - g * h * s, this.cy + g * h * c - w * s, this.cu.z + 0.02);
      m.hands(a, b, this.hw);
    };
  },
  // moves the cup in d seconds
  go(to, d, e = 1) {
    return new Promise(r => {
      this.mv = { a: { ...this.cu }, b: to, t: 0, d, e, r };
    });
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) {
      this.close();
      return;
    }
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t),
      dt = clamp(raw / 1000, 0, 0.06);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 45) {
        const m = this.ft / 45;
        this.ft = this.fn = 0;
        if (m > 27 && this.q > 0.6) {
          this.q = Math.max(0.6, this.q * 0.84);
          this.fit();
        }
      }
    }
    const v = this.mv;
    if (v) {
      v.t += dt;
      const u = Math.min(1, v.t / v.d),
        k = v.e === 2 ? 1 - Math.pow(1 - u, 3) : u * u * (3 - 2 * u);
      for (const n of ['x', 'y', 'z', 'r'])
        if (v.b[n] !== undefined) this.cu[n] = v.a[n] + (v.b[n] - v.a[n]) * k;
      if (v.b.w !== undefined) this.hw = (v.w0 ?? (v.w0 = this.hw)) + (v.b.w - v.w0) * k;
      if (u >= 1) {
        this.mv = null;
        v.r();
      }
    }
    this.place(dt);
    for (const m of this.m) {
      if (m.z.ph) continue;
      const j = this.joy * (m === this.cu.h ? 0.7 : 1);
      if (m.path) continue;
      m.g.position.y =
        m.fy +
        (j
          ? Math.max(
              0,
              Math.sin(this.T * (m === this.cu.h ? 4.4 : 4.1 + (m.ph % 1)) + (m === this.cu.h ? 0 : m.ph))
            ) *
            0.085 *
            j
          : 0);
    }
    if (this.pf > 0 && Math.random() < dt * this.pf) S.star();
    if (this.jf > 0 && Math.random() < dt * this.jf) S.salute(this.cl);
    if (this.ck > 0 && Math.random() < dt * this.ck) {
      S.flash = 0.5;
      SFX.shut(0.04 + Math.random() * 0.05);
    }
    const c = this.cm;
    if (c) {
      c.t += dt;
      const u = c.d ? Math.min(1, c.t / c.d) : 1,
        e = u * u * (3 - 2 * u);
      S.view(
        c.a[0] + (c.b[0] - c.a[0]) * e,
        c.a[1] + (c.b[1] - c.a[1]) * e,
        c.a[2] + (c.b[2] - c.a[2]) * e,
        c.a[3] + (c.b[3] - c.a[3]) * e
      );
      if (c.z) S.cam.f *= 1 - Math.min(0.1, c.t * c.z);
    }
    S.render(dt);
  },
  // everybody is happy
  party(hd) {
    const L = ['m_cheer_01', 'm_cheer_02', 'm_cheer_03', 'm_cheer_04', 'm_cheer_05'];
    for (const m of this.m) {
      if (m.z.ph) continue;
      m.mood = 1;
      m.lk = null;
      if (m === hd) {
        m.upper(null);
        m.play('m_idle_neutral_01', { fade: 0.3 });
        m.speak('ааааааооаааааа', 5);
        continue;
      }
      m.upper(null);
      m.play(pick(L), { fade: 0.3, at: Math.random() * 1.4, sp: 1.05 + Math.random() * 0.15 });
      m.speak('ааоааа ааааоо аааа '.repeat(3).slice((Math.random() * 9) | 0), 5);
    }
  },
  async lift(m, first) {
    const S = this.S;
    this.cu.h = null;
    this.hold(m);
    this.gp = 0.34;
    await this.go({ x: 0, y: 1.66, z: -5.02, r: 0.03, w: 1 }, first ? 0.8 : 0.5);
    SFX.lvl(0.12);
    await this.wait(first ? 900 : 450);
    this.gp = 0.2;
    const g = this.go(
      { x: 0, y: Math.min(2.8, S.reachY(m) - 0.2 * (S.tqh || 0.68) - 0.04), z: -5.24, r: 0, w: 1 },
      0.36,
      2
    );
    await this.wait(230);
    S.boom();
    SFX.lvl(0.34);
    this.joy = 1;
    this.party(m);
    for (let i = 0; i < (first ? 4 : 2); i++)
      setTimeout(
        () => {
          if (S === this.S) S.salute(this.cl);
        },
        120 + i * 240
      );
    await g;
  },
  async run(k) {
    const tk = ++this.k;
    this.log = [];
    this.m = [];
    this.me = this.cap = null;
    this.cm = null;
    this.mv = null;
    this.pf = this.jf = this.ck = 0;
    this.joy = 0;
    SFX.on();
    SFX.lvl(0.06);
    try {
      await this.load(k);
      const w = $('#prw');
      if (w) {
        w.classList.add('off');
        setTimeout(() => w.remove(), 500);
      }
      await this.show(k);
    } catch (e) {
      if (e === PRS) return;
      console.warn('ceremony', e);
      if (tk === this.k && cur().s === 'cer') {
        this.close();
        if (cur().a.pv) {
          NAV.pop();
          render();
          toast('3D не запустилось. Закройте другие приложения и попробуйте ещё раз.');
        } else {
          cur().a.flat = 1;
          render();
        }
      }
    }
  },
  async show(k) {
    const S = this.S,
      cap = this.cap,
      me = this.me,
      c = uc(),
      sk = $('#prsk');
    if (sk) sk.style.display = '';
    const cupv = S.V(0, 2.1, -4.86);
    for (const m of this.m) if (m !== cap && !m.z.ph) m.lk = cupv;
    cap.lk = S.V(0, 1.9, -4.6);
    this.pf = 2.5;
    cap.g.visible = cap.bl.visible = false;
    this.low(cn(c), LG[k] ? 'чемпион' : 'победитель турнира');
    this.cam([-1.5, 0.17, 56, 0], 0);
    this.cam([0.02, -0.03, 43, 0], 3.4);
    await this.wait(2500);
    cap.lk = null;
    cap.fy = 0;
    cap.walk = 0;
    cap.go(
      [
        [1.5, -1.35],
        [0.75, -2.5],
        [0.28, -3.45],
        [0.1, -4.15],
      ],
      { v: 1.36 }
    );
    this.low(pn(cap.z.p), `капитан, номер ${cap.z.p.no || ''}`);
    await this.wait(2150);
    cap.path = null;
    cap.walk = 0;
    S.man(cap, cap.z.s[0], cap.z.s[1], 0);
    cap.play('m_idle_neutral_01', { fade: 0 });
    cap.lk = S.V(0, 1.9, -4.6);
    this.cam([0, -0.035, 25, 0.35], 0);
    this.cam([0, -0.04, 22, 0.4], 2);
    await this.wait(700);
    this.hw = 0;
    this.gp = 0.34;
    this.hold(cap);
    await this.go({ w: 1 }, 0.7);
    if (S.pl) S.taken = 1;
    const l = this.lift(cap, 1);
    await this.wait(900);
    this.cam([0, 0.03, 21, 0.35], 1.3);
    await l;
    this.cam([0, 0.075, 47, 0], 0.55);
    this.pf = 9;
    this.jf = 1.1;
    this.ck = 3;
    if (sk) sk.style.display = 'none';
    FAN.play(k, 12);
    await this.wait(3000);
    S.pl.visible = S.plb.visible = false;
    this.cam([0.02, 0.085, 17, 0.6], 0, { z: 0.02 });
    await this.wait(2600);
    this.low('', '');
    this.cam([-0.42, 0.02, 21, 0.4], 0);
    this.cam([-0.1, 0.03, 21, 0.4], 3);
    await this.wait(2800);
    this.end(k);
    this.jf = 3.4;
    this.cam([0, 0.24, 62, 0], 0, { z: 0.02 });
    await this.wait(3200);
    this.jf = 1.1;
    // now the coach
    if (me) {
      const mp = me.z.s,
        cp = cap.z.s;
      this.joy = 0.4;
      SFX.lvl(0.25);
      cap.reach = null;
      S.man(cap, mp[0], mp[1], 0);
      S.man(me, cp[0], cp[1], 0);
      this.cu.y = 1.62;
      this.cu.z = -5.0;
      this.hw = 1;
      cap.play('m_claphands_02', { fade: 0 });
      me.upper(null);
      me.play('m_idle_neutral_01', { fade: 0 });
      me.lk = null;
      this.hold(me);
      this.low(G.u.nm, `главный тренер «${cn(c)}»`);
      this.cam([0, 0.0, 21, 0.45], 0, { z: 0.02 });
      await this.wait(500);
      await this.lift(me, 0);
      this.cam([0, 0.06, 26, 0.3], 0.4);
      await this.wait(3200);
    }
    this.low('', '');
    SFX.lvl(0.2);
    for (let i = 0; ; i++) {
      const b = [
        [[0.36, 0.05, 40, 0], [-0.3, 0.05, 40, 0], 6],
        [[0.42, 0.02, 22, 0.4], [0.12, 0.03, 22, 0.4], 4.5],
        [[0, 0.09, 18, 0.6], [0, 0.09, 19, 0.6], 3.5],
        [[-0.7, 0.2, 64, 0], [0.5, 0.14, 60, 0], 7],
      ][i % 4];
      this.cam(b[0], 0);
      this.cam(b[1], b[2]);
      await this.wait(b[2] * 1000);
    }
  },
  end(k) {
    const e = $('#cee');
    if (!e || e.firstChild) return;
    e.innerHTML = `<div><span class="huge">Трофей ваш!</span><p>${kName(k)}, сезон ${G.cy ?? G.y}/${((G.cy ?? G.y) + 1) % 100}</p></div><button class="b p pri" data-a="cerN">Дальше</button>`;
  },
  close() {
    this.k++;
    const s = this.S;
    this.S = null;
    if (s)
      try {
        s.free();
      } catch (e) {}
    SFX.off();
    FAN.stop(0.4);
    if (this.wt) this.wt();
  },
});
const cerFlat = SCR.cer,
  cerFlatA = SCR.cer.after,
  cerKey = a => a.pv || (G && G.cer && G.cer[0]);
SCR.cer = a => {
  const k = cerKey(a);
  return !k || SET.p3 === 0 || a.flat ? cerFlat(a) : CER.html(k);
};
SCR.cer.after = a => {
  if ($('#cerr')) {
    CER.key = cerKey(a);
    CER.run(CER.key);
  } else cerFlatA(a);
};
{
  const n = ACT.cerN;
  ACT.cerN = () => {
    CER.close();
    if (cur().a.pv) {
      NAV.pop();
      return render();
    }
    n();
  };
}
ACT.cerS = () => {
  const p = CER;
  if (p.S) p.end(p.key);
  if (p.wt) p.wt();
};
document.addEventListener('pointerdown', e => {
  if (cur().s === 'cer' && CER.S && !e.target.closest('button')) CER.end(CER.key);
});
// a look at the ceremony without winning the cup
ACT.trShow = async k => {
  if (SET.p3 === 0) return toast('Включите 3D-сцены в настройках.');
  if (!G) {
    const m = Object.values(METAS).sort((a, b) => b.at - a.at)[0];
    if (!m || !(await loadGame(m.slot)))
      return toast('Сначала начните карьеру: на поле выйдет ваша команда.');
  }
  closeM();
  NAV.push({ s: 'cer', a: { pv: k } });
  render();
};
window.addEventListener('resize', () => {
  if (CER.S) CER.fit();
});
