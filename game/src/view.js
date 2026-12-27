'use strict';
// ---------- colours, kits, badges ----------
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  lum = c => {
    const [r, g, b] = hx(c).map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
const ink = c => (lum(c) > 0.42 ? '#10211F' : '#FFFFFF'),
  cdist = (a, b) => {
    const x = hx(a),
      y = hx(b);
    return Math.hypot((x[0] - y[0]) * 0.8, x[1] - y[1], (x[2] - y[2]) * 0.7);
  };
const mixc = (a, b, t) =>
  '#' +
  hx(a)
    .map((v, i) =>
      Math.round(lerp(v, hx(b)[i], t))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
let kits = (h, a) => {
  const H = { c: h.c1, d: h.c2, p: h.pat };
  const opts = [
    { c: a.c1, d: a.c2, p: a.pat },
    { c: a.c2, d: a.c1, p: 's' },
    { c: '#F4F6F1', d: a.c1, p: 's' },
    { c: '#20262E', d: a.c2, p: 's' },
    { c: '#F2C230', d: '#20262E', p: 's' },
  ];
  let A = opts.find(o => cdist(o.c, H.c) > 150 && cdist(o.c, '#3E8E4A') > 60) || opts[2];
  return [H, A];
};
const GKC = ['#E9C21A', '#F07F2E', '#8C5BD6', '#23B5C7'];
function patDefs(id, k) {
  const c = k.c || k.c1,
    d = k.d || k.c2,
    p = k.p || k.pat;
  if (p === 'v')
    return `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${c}"/><rect x="4" width="4" height="8" fill="${d}"/></pattern>`;
  if (p === 'h')
    return `<pattern id="${id}" width="8" height="10" patternUnits="userSpaceOnUse"><rect width="8" height="10" fill="${c}"/><rect y="5" width="8" height="5" fill="${d}"/></pattern>`;
  if (p === 'b')
    return `<linearGradient id="${id}"><stop offset=".5" stop-color="${c}"/><stop offset=".5" stop-color="${d}"/></linearGradient>`;
  if (p === 'd')
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset=".42" stop-color="${c}"/><stop offset=".42" stop-color="${d}"/><stop offset=".6" stop-color="${d}"/><stop offset=".6" stop-color="${c}"/></linearGradient>`;
  if (p === 'c')
    return `<linearGradient id="${id}"><stop offset=".3" stop-color="${c}"/><stop offset=".3" stop-color="${d}"/><stop offset=".7" stop-color="${d}"/><stop offset=".7" stop-color="${c}"/></linearGradient>`;
  if (p === 'q')
    return `<pattern id="${id}" width="20" height="24" patternUnits="userSpaceOnUse"><rect width="20" height="24" fill="${c}"/><rect width="10" height="12" fill="${d}"/><rect x="10" y="12" width="10" height="12" fill="${d}"/></pattern>`;
  return `<linearGradient id="${id}"><stop stop-color="${c}"/></linearGradient>`;
}
let SID = 0;
const SHP = [
  'M20 2 L36 7 V21 C36 31 28 36 20 39 C12 36 4 31 4 21 V7 Z',
  'M20 2 A18.5 18.5 0 1 1 19.99 2 Z',
  'M5 4 H35 V22 C35 32 27 37 20 39 C13 37 5 32 5 22 Z',
  'M20 1 L38 20 L20 39 L2 20 Z',
  'M8 3 H32 L37 14 L20 39 L3 14 Z',
];
function badge(c, cl) {
  const q = CR[crKey(c)];
  if (q) return `<img class="bdg ${cl || ''}" src="${q}" alt="">`;
  const s = hash(c.k0 || c.n) % 5,
    id = 'b' + ++SID,
    tx = (c.ab || '').slice(0, 3),
    dk = lum(c.c1) > 0.42 ? c.c1 : c.c1;
  const band = `<rect x="0" y="14" width="40" height="12.5" fill="${c.c2}"/>`;
  return `<svg class="bdg ${cl || ''}" viewBox="0 0 40 40" aria-hidden="true"><defs>${patDefs(id, c)}<clipPath id="c${id}"><path d="${SHP[s]}"/></clipPath></defs><g clip-path="url(#c${id})"><rect width="40" height="40" fill="url(#${id})"/>${band}<text x="20" y="24" text-anchor="middle" font-size="${tx.length > 2 ? 11.5 : 13}" font-weight="800" fill="${ink(c.c2)}" font-family="Sofia Sans Extra Condensed,sans-serif">${esc(tx)}</text></g><path d="${SHP[s]}" fill="none" stroke="${mixc(dk, '#000000', 0.35)}" stroke-width="1.6"/></svg>`;
}
function shirt(k, no, cl) {
  const id = 's' + ++SID;
  return `<svg class="${cl || 'sh'}" viewBox="0 0 40 38" aria-hidden="true"><defs>${patDefs(id, k)}</defs><path d="M13 2 L4 6 L1 16 L8 18 L9 14 V36 H31 V14 L32 18 L39 16 L36 6 L27 2 C25 6 15 6 13 2Z" fill="url(#${id})" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"/>${no != null ? `<text x="20" y="27" text-anchor="middle" font-size="16" font-weight="800" fill="${ink(k.c || k.c1)}" ${(k.p || k.pat) !== 's' ? `stroke="${ink(k.c || k.c1) === '#FFFFFF' ? '#10211F' : '#FFFFFF'}" stroke-width="2.6" paint-order="stroke"` : ''} font-family="Sofia Sans Extra Condensed,sans-serif">${no}</text>` : ''}</svg>`;
}
// ---------- portraits ----------
let PH = {},
  DUPN = new Set();
const pkey = p => {
  const k = p.k || p.n;
  return DUPN.has(k) ? k + '|' + p.b : k;
};
function face(p, cl, w, raw) {
  const ph = PH[pkey(p)];
  if (ph && !raw) return `<img class="fc ${cl || ''}" src="${ph}" alt="">`;
  const c =
      p.c != null
        ? G
          ? C(p.c)
          : edClubs()[p.c]
        : { n: 'fa', ab: '', c1: '#59636F', c2: '#C9D2DC', pat: 's' },
    o = { c, kw: w || (cl === 'l' ? 440 : 220), gk: p.pos && p.pos[0] === 'GK' };
  if (raw) return bust(p, 'm', { ...o, w });
  return `<img class="fc ${cl || ''}" ${bustLazy(p, 's', { ...o, w: cl === 'l' ? 210 : cl === 'm' ? 120 : 76 })} alt="">`;
}
// ---------- audio ----------
// a tick under every button, the pitch and the sliders are silent
document.addEventListener(
  'click',
  e => {
    const b = e.isTrusted && e.target.closest && e.target.closest('button,[data-a]');
    if (b && !b.disabled) SFX.tick();
  },
  true
);
const SFX = {
  x: null,
  g: null,
  // recorded sounds, game/snd: gul (the stands, goes round), krik, svist, oh, gol, svistok. While they are not read, the whistle is synthesized
  b: {},
  async read() {
    for (const n of ['gul', 'svistok', 'gol', 'krik', 'oh', 'svist'])
      try {
        const q = await (await fetch(`snd/${n}.mp3`)).arrayBuffer();
        this.b[n] = await new Promise((r, j) => this.x.decodeAudioData(q, r, j));
        if (n === 'gul') this.bed();
      } catch (e) {
        console.warn('sound', n, e && e.message);
      }
  },
  // at: when to start, len: how much of the record to play, seconds
  rec(n, v, at = 0, len = 9) {
    const b = this.b[n];
    if (!b || !this.x || !SET.snd) return null;
    const t = this.x.currentTime + at,
      s = this.x.createBufferSource(),
      g = this.x.createGain(),
      l = Math.min(len, b.duration);
    s.buffer = b;
    g.gain.setValueAtTime(v, t);
    if (l < b.duration) {
      g.gain.setValueAtTime(v, t + l - 0.06);
      g.gain.linearRampToValueAtTime(0, t + l);
    }
    s.connect(g);
    g.connect(this.x.destination);
    s.start(t);
    s.stop(t + l);
    return { s, g };
  },
  // our goal: the stands roar. The next goal at a high speed does not lie over the last one
  goal() {
    if (!this.x || !SET.snd) return;
    const o = this.gl;
    if (o)
      try {
        o.g.gain.cancelScheduledValues(this.x.currentTime);
        o.g.gain.setTargetAtTime(0, this.x.currentTime, 0.08);
      } catch (e) {}
    this.gl = this.rec('gol', 0.8);
    this.vo = this.rec('krik', 0.55, 0.25);
    if (!this.gl) this.whistle(1);
  },
  ctx() {
    if (!this.x) this.x = new (window.AudioContext || window.webkitAudioContext)();
    if (this.x.state !== 'running') this.x.resume();
    return this.x;
  },
  on() {
    if (!SET.snd) return;
    try {
      const x = this.ctx();
      if (!this.g) {
        const f = (this.f = x.createBiquadFilter());
        f.type = 'lowpass';
        f.frequency.value = 900;
        this.g = x.createGain();
        this.g.gain.value = 0;
        f.connect(this.g);
        this.g.connect(x.destination);
        this.read();
      }
      this.lvl(0.05);
    } catch (e) {}
  },
  // the stands go round: the file repeats itself after 16 seconds
  bed() {
    const s = this.x.createBufferSource();
    s.buffer = this.b.gul;
    s.loop = true;
    s.loopStart = 0.4;
    s.loopEnd = 16.4;
    s.connect(this.f);
    s.start(0, 0.4 + Math.random() * 15);
  },
  // v: how hot the stands are. Up to 0.03 it is a room, there are no stands. Quiet stands sound far away, loud ones near
  lvl(v) {
    if (!this.g || !SET.snd) return;
    const t = this.x.currentTime;
    this.g.gain.setTargetAtTime(v < 0.031 ? 0 : 0.9 * Math.pow(v, 0.62), t, 0.45);
    this.f.frequency.setTargetAtTime(700 + Math.min(1, v / 0.4) * 9000, t, 0.5);
  },
  // one short voice of the stands over the hum: krik joy, oh a miss or a goal to us, svist a bad evening
  say(n, v, len) {
    const t = performance.now();
    if (t - (this.st || 0) < 2500) return;
    this.st = t;
    this.vo = this.rec(n, v, 0, len);
  },
  off() {
    if (this.g) this.g.gain.setTargetAtTime(0, this.x.currentTime, 0.2);
    for (const k of ['gl', 'vo'])
      if (this[k]) {
        this[k].g.gain.cancelScheduledValues(this.x.currentTime);
        this[k].g.gain.setTargetAtTime(0, this.x.currentTime, 0.25);
        this[k] = null;
      }
  },
  // a button: a very short soft tick
  tick() {
    if (SET.clk === 0) return;
    try {
      const x = this.ctx(),
        t = x.currentTime + 0.002,
        o = x.createOscillator(),
        g = x.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1250, t);
      o.frequency.exponentialRampToValueAtTime(620, t + 0.03);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      o.connect(g);
      g.connect(x.destination);
      o.start(t);
      o.stop(t + 0.05);
    } catch (e) {}
  },
  // 0: a short one, a free kick. 1: long, the start. 2: short and long, the break. 3: the end of the match
  whistle(n) {
    if (!this.x || !SET.snd) return;
    if (this.b.svistok) {
      const v = 0.2;
      for (let i = 0; i < Math.max(0, n - 1); i++) this.rec('svistok', v, i * 0.5, 0.42);
      this.rec('svistok', v, Math.max(0, n - 1) * 0.5, n ? 1.75 : 0.45);
      return;
    }
    for (let i = 0; i < (n || 1); i++) {
      const t = this.x.currentTime + i * 0.38,
        o = this.x.createOscillator(),
        g = this.x.createGain(),
        l = this.x.createOscillator(),
        lg = this.x.createGain();
      o.type = 'square';
      o.frequency.value = 2350;
      l.frequency.value = 38;
      lg.gain.value = 120;
      l.connect(lg);
      lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.035, t + 0.02);
      g.gain.setValueAtTime(0.035, t + (i === (n || 1) - 1 ? 0.42 : 0.2));
      g.gain.linearRampToValueAtTime(0, t + (i === (n || 1) - 1 ? 0.5 : 0.26));
      o.connect(g);
      g.connect(this.x.destination);
      o.start(t);
      l.start(t);
      o.stop(t + 0.55);
      l.stop(t + 0.55);
    }
  },
  // the foot on the ball: a deep thump and a short slap of the leather
  kick(v = 1) {
    if (!this.x || !SET.snd) return;
    const x = this.x,
      t = x.currentTime,
      o = x.createOscillator(),
      g = x.createGain();
    o.frequency.setValueAtTime(128 + Math.random() * 22, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.075);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3 * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.13);
    o.connect(g);
    g.connect(x.destination);
    o.start(t);
    o.stop(t + 0.14);
    if (!this.nb) {
      const d = (this.nb = x.createBuffer(1, x.sampleRate * 0.05, x.sampleRate)).getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / d.length) * 7);
    }
    const s = x.createBufferSource(),
      f = x.createBiquadFilter(),
      q = x.createGain();
    s.buffer = this.nb;
    f.type = 'bandpass';
    f.frequency.value = 1100 + Math.random() * 500;
    f.Q.value = 0.8;
    q.gain.value = 0.2 * v;
    s.connect(f);
    f.connect(q);
    q.connect(x.destination);
    s.start(t);
  },
};
// ---------- match renderer ----------
class View {
  constructor(cv, m) {
    this.cv = cv;
    this.m = m;
    this.x = cv.getContext('2d');
    this.camx = 52.5;
    this.wx = wxOf(m.f);
    this.th = compTh(m.f.k);
    this.fl = [];
    this.h = C(m.f.h);
    this.a = C(m.f.a);
    this.k = kits(this.h, this.a);
    this.gk = fmGks(this.h, this.a, this.k);
    this.tr = [];
    this.size();
    this.ads();
    this.crowd();
    this.grass();
    this.kit3();
  }
  size() {
    const d = Math.min(window.devicePixelRatio || 1, 2) * (this.ql || 1),
      r = this.cv.getBoundingClientRect();
    this.W = r.width || 800;
    this.H = r.height || 360;
    this.cv.width = this.W * d;
    this.cv.height = this.H * d;
    this.d = d;
    const H = this.H;
    const B = 52,
      far = B + PW,
      y1 = H * 0.965,
      y0 = H * 0.235;
    const hf = (y1 - y0) / (1 / B - 1 / far);
    this.B = B;
    this.hf = hf;
    this.hz = y1 - hf / B;
    this.F = H * 3.05 * clamp(this.W / H / 2.1, 0.74, 1);
    this.Hc = hf / this.F;
  }
  // boards behind the far line: sponsors between the names of the tournament and of the club
  ads() {
    const th = this.th,
      k = this.m.f.k;
    adStrip(
      this.h,
      th
        ? [
            { t: kName(k), c: th.a, w: 5.6 },
            { t: cn(this.h), c: this.h.c1, w: 5.6 },
            { t: kName(k), c: th.d, w: 5.6 },
          ]
        : [
            { t: cn(this.h), c: this.h.c1, w: 5.6 },
            { t: kName(k), c: '#0D131B', w: 5.6 },
          ]
    ).then(c => {
      this.adc = c;
    });
  }
  crowd() {
    sceneCanvas('strip', this.h).then(c => {
      this.stc = c;
    });
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 90;
    const x = c.getContext('2d'),
      cl = [this.h.c1, this.h.c1, this.h.c2, '#2B3A44', '#41525C', '#66757C', '#8A979A', this.a.c1];
    x.fillStyle = '#16262E';
    x.fillRect(0, 0, 1200, 90);
    const r = seeded(hash(this.h.n));
    for (let y = 0; y < 14; y++)
      for (let i = 0; i < 200; i++) {
        if (r() < 0.1) continue;
        x.fillStyle = cl[Math.floor(r() * cl.length)];
        x.globalAlpha = 0.55 + r() * 0.4;
        x.fillRect(i * 6 + (y % 2) * 3 + r(), y * 6.4 + 3 + r(), 3.6, 4.4);
      }
    x.globalAlpha = 1;
    for (let i = 0; i < 1200; i += 200) {
      x.fillStyle = 'rgba(12,22,28,.75)';
      x.fillRect(i, 0, 7, 90);
    }
    this.cr = c;
  }
  // grass seen from above, 14 px per metre: mowing bands, blades, wear and floodlight pools
  grass() {
    const q = 14,
      mx = 17,
      my0 = 8,
      my1 = 12,
      w = ((PL + 2 * mx) * q) | 0,
      h = ((PW + my0 + my1) * q) | 0,
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d'),
      im = x.createImageData(w, h),
      D = im.data,
      r = seeded(hash(this.h.n) + 7),
      L = 64,
      N = [];
    for (let i = 0; i < L * L; i++) N.push(r());
    const low = (a, b) => {
      const i = Math.floor(a),
        j = Math.floor(b),
        f = a - i,
        g = b - j,
        s = f * f * (3 - 2 * f),
        t = g * g * (3 - 2 * g),
        n = (p, o) => N[((o & 63) << 6) | (p & 63)];
      return (
        (n(i, j) * (1 - s) + n(i + 1, j) * s) * (1 - t) + (n(i, j + 1) * (1 - s) + n(i + 1, j + 1) * s) * t
      );
    };
    const W_ = this.wx,
      sn = W_.w === 'snow',
      F = { day: [1.24, 1.16, 1.02], dusk: [1.26, 1.0, 0.86], night: [1, 1, 1.04] }[W_.t].map(
        v => v * (W_.w === 'rain' ? 0.84 : W_.w === 'cloud' ? 0.93 : 1)
      ),
      bw = PL / 16;
    for (let j = 0, o = 0; j < h; j++) {
      const Y = j / q - my0;
      for (let i = 0; i < w; i++, o += 4) {
        const X = i / q - mx,
          in_ = X >= 0 && X <= PL && Y >= 0 && Y <= PW,
          b = Math.floor(X / bw) & 1;
        let l = in_ ? (b ? 1.0 : 0.83) : 0.76;
        l *= 0.92 + 0.16 * low(X * 0.16 + 3, Y * 0.16 + 9) + 0.1 * (low(X * 0.9, Y * 0.55) - 0.5);
        l *= 0.91 + 0.18 * (r() * 0.55 + N[(((j >> 1) & 63) << 6) | (i & 63)] * 0.45);
        const ln = 1 - 0.2 * Math.min(1, Math.hypot((X - PL / 2) / 70, (Y - PW / 2) / 46) ** 2);
        l *= ln;
        const gx = Math.min(Math.abs(X - 3.5), Math.abs(PL - 3.5 - X)),
          we = in_ ? Math.max(0, 1 - Math.hypot(gx / 5, (Y - PW / 2) / 7)) : 0,
          m = we * (0.35 + 0.5 * low(X * 1.3, Y * 1.3));
        let R = (46 + m * 26) * l * F[0],
          Q = (116 - m * 20) * l * F[1],
          B = (47 - m * 4) * l * F[2];
        if (sn) {
          const q = clamp(
            0.2 +
              (low(X * 0.95 + 7, Y * 1.1) - 0.5) * 0.34 +
              (low(X * 0.2, Y * 0.27 + 5) - 0.5) * 0.42 +
              (r() - 0.5) * 0.16,
            0,
            0.62
          );
          R += (214 - R) * q;
          Q += (222 - Q) * q;
          B += (230 - B) * q;
        }
        D[o] = clamp(R, 0, 255);
        D[o + 1] = clamp(Q, 0, 255);
        D[o + 2] = clamp(B, 0, 255);
        D[o + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    this.gr = { c, q, mx, my0, w, h };
  }
  async kit3() {
    if (!KV.spr) await kitView('spr');
    if (!KV.spr) return;
    const S = [];
    const ko = KV.spr;
    for (let i = 0; i < 2; i++)
      for (const g of [0, 1]) {
        const k = g ? this.gk[i] : this.k[i];
        if (!KV.spr) return;
        S[i * 2 + g] = composeKit('spr', kitAtlas(k, null), KV.spr.w);
        await new Promise(r => setTimeout(r));
      }
    ko.s = {};
    if (MV.v && MV.v !== this) return;
    this.sp = S;
  }
  p(x, y, z) {
    if (SET.cam === 'top') {
      const s = Math.min(this.W / (PL + 9), (this.H * 0.93) / (PW + 6));
      this.ts = s;
      return [this.W / 2 + (x - PL / 2) * s, this.H * 0.535 + (y - PW / 2) * s - (z || 0) * s * 0.7, s];
    }
    const dz = this.B + (PW - y),
      k = this.F / dz;
    return [this.W / 2 + (x - this.camx) * k, this.hz + this.hf / dz - (z || 0) * k, k];
  }
  path(pts, cl) {
    const x = this.x;
    x.beginPath();
    pts.forEach((q, i) => {
      const [a, b] = this.p(q[0], q[1]);
      i ? x.lineTo(a, b) : x.moveTo(a, b);
    });
    if (cl) x.closePath();
  }
  arc(cx, cy, r, a0, a1) {
    const o = [];
    for (let i = 0; i <= 28; i++) {
      const t = lerp(a0, a1, i / 28);
      o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
    return o;
  }
  draw(dt) {
    const x = this.x,
      m = this.m,
      b = m.b,
      W = this.W,
      H = this.H;
    {
      const n = performance.now();
      if (this.ln && dt > 0) {
        this.fa = (this.fa || 16) * 0.96 + Math.min(80, n - this.ln) * 0.04;
        this.fn = (this.fn || 0) + 1;
        if (this.fn > 90 && this.fa > 25 && (this.ql || 1) > 0.55) {
          this.ql = (this.ql || 1) * 0.75;
          this.fn = 0;
          this.fa = 16;
          this.size();
        }
      }
      this.ln = n;
    }
    if (this.pm !== b.m) {
      if ((b.m === 'shot' || b.m === 'pass') && this.lo) this.kk = { a: this.lo, t: 0.26 };
      this.pm = b.m;
    }
    if (b.own) this.lo = b.own;
    if (this.kk) this.kk.t -= dt;
    x.setTransform(this.d, 0, 0, this.d, 0, 0);
    const hw = this.W / 2 / (this.F / (this.B + 34));
    const tg = clamp(b.x + (b.own ? b.own.vx * 0.8 : 0), Math.min(hw - 6, 52.5), Math.max(PL - hw + 6, 52.5));
    this.camx += (tg - this.camx) * Math.min(1, dt * 2.6);
    const top = SET.cam === 'top';
    if (m.shake > 0.3)
      x.translate((Math.random() - 0.5) * m.shake * 0.5, (Math.random() - 0.5) * m.shake * 0.4);
    x.fillStyle = '#0C1512';
    x.fillRect(-10, -10, W + 20, H + 20);
    const G_ = this.gr;
    x.imageSmoothingEnabled = true;
    if (top) {
      x.fillStyle = '#16401C';
      x.fillRect(-10, -10, W + 20, H + 20);
      const s = (this.p(0, 0), this.ts);
      x.drawImage(
        G_.c,
        W / 2 - (PL / 2 + G_.mx) * s,
        H * 0.535 - (PW / 2 + G_.my0) * s,
        (G_.w / G_.q) * s,
        (G_.h / G_.q) * s
      );
    } else {
      const y0 = Math.floor(this.p(0, -6.5)[1]),
        st = 1.5;
      for (let y = y0; y < H + 2; y += st) {
        const dz = this.hf / (y + st / 2 - this.hz),
          yw = this.B + PW - dz,
          k = this.F / dz,
          sy = (yw + G_.my0) * G_.q;
        if (sy < 0 || sy >= G_.h - 1) continue;
        const sw = (W / k) * G_.q,
          sx = (this.camx + G_.mx) * G_.q - sw / 2;
        x.drawImage(G_.c, sx, sy, sw, 1, 0, y, W, st + 0.6);
      }
      const yb = this.p(0, -5)[1],
        ch = yb - H * 0.055,
        km = this.F / (this.B + PW + 11);
      const I = this.stc && this.stc.width ? this.stc : null;
      if (I) {
        const w = (I.width / I.height) * (11 * km),
          h = 11 * km,
          off = ((this.camx - 52.5) * km) % (2 * w);
        const j0 = m.cel > 0 ? Math.abs(Math.sin(performance.now() / 110)) * 2.2 : 0;
        for (let i = -3; i < 4; i++) {
          const X = W / 2 - w / 2 - off + i * w;
          if (X > W || X + w < 0) continue;
          x.save();
          if (i & 1) {
            x.translate(X + w, 0);
            x.scale(-1, 1);
          } else x.translate(X, 0);
          x.drawImage(I, 0, ch - h - j0, w + 1, h + j0);
          x.restore();
        }
      } else {
        const sh = (this.camx - 52.5) * 5.2;
        for (let i = -1; i < 2; i++)
          x.drawImage(this.cr, W / 2 - W * 0.75 - sh + i * W * 1.5, -H * 0.02, W * 1.5 + 1, ch + H * 0.02);
      }
      const g = x.createLinearGradient(0, 0, 0, ch);
      const tw = this.wx.t,
        sk =
          tw === 'day'
            ? ['rgba(150,190,220,.34)', 'rgba(150,190,220,.05)', 'rgba(5,9,12,.12)']
            : tw === 'dusk'
              ? ['rgba(120,48,18,.62)', 'rgba(200,104,44,.16)', 'rgba(40,14,6,.28)']
              : ['rgba(5,9,12,.72)', 'rgba(5,9,12,.12)', 'rgba(5,9,12,.30)'];
      sk.forEach((c, i) => g.addColorStop([0, 0.7, 1][i], c));
      x.fillStyle = g;
      x.fillRect(0, 0, W, ch);
      if (this.th && tw === 'night' && (EUR[m.f.k] || m.f.r === 'F')) {
        if (dt > 0 && Math.random() < 0.34)
          this.fl.push([Math.random() * W, ch * (0.25 + Math.random() * 0.68), 1]);
        x.fillStyle = '#fff';
        for (const q of this.fl) {
          x.globalAlpha = q[2];
          const s = 2.2 + 2 * q[2];
          x.fillRect(q[0] - s, q[1] - 0.6, 2 * s, 1.2);
          x.fillRect(q[0] - 0.6, q[1] - s, 1.2, 2 * s);
          q[2] -= dt * 5;
        }
        x.globalAlpha = 1;
        this.fl = this.fl.filter(q => q[2] > 0);
      }
      const y1 = yb,
        bh = y1 - ch;
      x.save();
      x.beginPath();
      x.rect(0, ch, W, bh);
      x.clip();
      x.fillStyle = this.h.c1;
      x.fillRect(0, ch, W, bh);
      if (this.adc) {
        const w = (this.adc.width / this.adc.height) * bh,
          o = (this.camx - 52.5) * km + w * 0.09;
        for (let X = W / 2 - o - Math.ceil((W / 2 - o) / w) * w; X < W; X += w)
          x.drawImage(this.adc, X, ch, w + 0.5, bh);
      }
      x.restore();
      x.fillStyle = 'rgba(0,0,0,.35)';
      x.fillRect(0, y1 - 1, W, 3);
    }
    x.strokeStyle = 'rgba(255,255,255,.82)';
    x.lineWidth = top ? 1.3 : 1.5;
    const L = (p, c) => {
      x.strokeStyle = 'rgba(255,255,255,.82)';
      x.lineWidth = top ? 1.3 : 1.5;
      this.path(p, c);
      x.stroke();
    };
    L(
      [
        [0, 0],
        [PL, 0],
        [PL, PW],
        [0, PW],
      ],
      1
    );
    L([
      [PL / 2, 0],
      [PL / 2, PW],
    ]);
    L(this.arc(PL / 2, 34, 9.15, 0, 6.2832));
    for (const s of [0, 1]) {
      const X = v => (s ? PL - v : v);
      L([
        [X(0), 13.85],
        [X(16.5), 13.85],
        [X(16.5), 54.15],
        [X(0), 54.15],
      ]);
      L([
        [X(0), 24.85],
        [X(5.5), 24.85],
        [X(5.5), 43.15],
        [X(0), 43.15],
      ]);
      L(this.arc(X(11), 34, 9.15, s ? Math.PI - 0.93 : -0.93, s ? Math.PI + 0.93 : 0.93));
      const q = this.p(X(11), 34);
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(q[0], q[1], 1.6, 0, 7);
      x.fill();
      this.goal(X(0), s);
    }
    // tokens
    const L2 = m.ag.filter(a => a.on).sort((p, q) => p.y - q.y);
    const own = b.own || (b.m === 'pass' ? b.to : null);
    let bd = false;
    for (const a of L2) {
      if (!bd && b.y < a.y && !top) {
        this.bal(b);
        bd = true;
      }
      top ? this.tok(a, own) : this.man(a, own);
    }
    if (!bd) this.bal(b);
    if (m.dead && m.dead.k !== 'KO' && m.dead.tk) {
      const q = this.p(b.x, b.y);
      x.strokeStyle = 'rgba(255,255,255,.8)';
      x.lineWidth = 1.5;
      x.beginPath();
      x.ellipse(q[0], q[1], 9, top ? 9 : 4, 0, 0, 7);
      x.stroke();
    }
    if (own && SET.nm) {
      const q = this.p(own.x, own.y, top ? 0 : 2.95);
      this.lab(own.nm, q[0], q[1] - (top ? 13 : 3), own.i);
    }
    if (this.wx.w === 'rain' || this.wx.w === 'snow') {
      const sn = this.wx.w === 'snow',
        n = sn ? 90 : 110;
      if (!this.dr)
        this.dr = Array.from({ length: n }, () => [
          Math.random() * W,
          Math.random() * H,
          0.5 + Math.random(),
        ]);
      x.strokeStyle = 'rgba(205,222,240,.34)';
      x.fillStyle = 'rgba(255,255,255,.75)';
      x.lineWidth = 1;
      if (!sn) x.beginPath();
      for (const q of this.dr) {
        q[1] += dt * (sn ? 46 : 620) * q[2];
        q[0] -= dt * (sn ? 14 * Math.sin(q[1] * 0.03 + q[2] * 9) : 70 * q[2]);
        if (q[1] > H) {
          q[1] = -10;
          q[0] = Math.random() * W * 1.1;
        }
        if (q[0] < -10) q[0] += W + 10;
        if (sn) {
          const s = 1 + q[2] * 1.4;
          x.fillRect(q[0], q[1], s, s);
        } else {
          x.moveTo(q[0], q[1]);
          x.lineTo(q[0] - 1.6 * q[2], q[1] + 13 * q[2]);
        }
      }
      if (!sn) x.stroke();
    }
    if (m.flash > 0) {
      x.fillStyle = `rgba(255,255,255,${m.flash * 0.45})`;
      x.fillRect(0, 0, W, H);
      m.flash -= dt * 2.2;
    }
  }
  lab(t, x0, y0, i) {
    const x = this.x;
    x.font = '600 11px "Golos Text",sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    const w = x.measureText(t).width + 10;
    x.fillStyle = 'rgba(12,24,28,.78)';
    x.beginPath();
    x.roundRect ? x.roundRect(x0 - w / 2, y0 - 13, w, 16, 3) : x.rect(x0 - w / 2, y0 - 13, w, 16);
    x.fill();
    x.fillStyle = this.k[i].c;
    x.fillRect(x0 - w / 2, y0 - 13, 3, 16);
    x.fillStyle = '#fff';
    x.fillText(t, x0 + 1, y0 - 1);
  }
  goal(X, s) {
    const x = this.x,
      o = s ? 2.2 : -2.2,
      h = 2.44,
      P = (a, b, c) => this.p(a, b, c);
    const a = P(X, 30.34),
      b = P(X, 37.66),
      at = P(X, 30.34, h),
      bt = P(X, 37.66, h),
      c = P(X + o, 30.34),
      d = P(X + o, 37.66),
      ct = P(X + o * 0.6, 30.34, h * 0.9),
      dt = P(X + o * 0.6, 37.66, h * 0.9);
    if (SET.cam === 'top') {
      x.fillStyle = 'rgba(255,255,255,.3)';
      x.fillRect(Math.min(a[0], c[0]), a[1], Math.abs(c[0] - a[0]), b[1] - a[1]);
      x.strokeStyle = '#fff';
      x.lineWidth = 2;
      x.strokeRect(Math.min(a[0], c[0]), a[1], Math.abs(c[0] - a[0]), b[1] - a[1]);
      return;
    }
    x.strokeStyle = 'rgba(255,255,255,.28)';
    x.lineWidth = 0.8;
    const ln = (p, q) => {
      x.beginPath();
      x.moveTo(p[0], p[1]);
      x.lineTo(q[0], q[1]);
      x.stroke();
    };
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        p = [lerp(ct[0], dt[0], t), lerp(ct[1], dt[1], t)],
        q = [lerp(c[0], d[0], t), lerp(c[1], d[1], t)],
        r = [lerp(at[0], bt[0], t), lerp(at[1], bt[1], t)];
      ln(p, q);
      ln(r, p);
    }
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      ln([lerp(c[0], ct[0], t), lerp(c[1], ct[1], t)], [lerp(d[0], dt[0], t), lerp(d[1], dt[1], t)]);
    }
    x.strokeStyle = '#fff';
    x.lineWidth = 2.6;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(a[0], a[1]);
    x.lineTo(at[0], at[1]);
    x.lineTo(bt[0], bt[1]);
    x.lineTo(b[0], b[1]);
    x.stroke();
  }
  tok(a, own) {
    const x = this.x,
      q = this.p(a.x, a.y),
      r = clamp(this.H / 46, 6.5, 13),
      k = this.k[a.i],
      c = a.pos === 'GK' ? this.gk[a.i].c : k.c;
    x.fillStyle = 'rgba(0,0,0,.28)';
    x.beginPath();
    x.ellipse(q[0] + 1.2, q[1] + 2.2, r, r * 0.9, 0, 0, 7);
    x.fill();
    x.fillStyle = c;
    x.beginPath();
    x.arc(q[0], q[1], r, 0, 7);
    x.fill();
    x.strokeStyle = own === a ? '#fff' : a.pos === 'GK' ? '#10211F' : k.d;
    x.lineWidth = own === a ? 2.6 : 1.8;
    x.stroke();
    x.fillStyle = ink(c);
    x.font = `800 ${r * 1.25}px "Sofia Sans Extra Condensed",sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(a.no || '', q[0], q[1] + 0.8);
  }
  man(a, own) {
    if (this.sp && this.sp[3]) return this.man3(a, own);
    const [SKIN, HAIR, HV] = obFlat(a.p);
    const x = this.x,
      q = this.p(a.x, a.y),
      s = q[2] * 1.5,
      X = q[0],
      Y = q[1];
    if (X < -30 || X > this.W + 30) return;
    const k = this.k[a.i],
      gk = a.pos === 'GK',
      c = gk ? this.gk[a.i].c : k.c,
      v = Math.hypot(a.vx, a.vy),
      f = clamp(v / 6, 0, 1),
      ph = a.ph,
      dir = a.vx >= 0 ? 1 : -1;
    x.fillStyle = 'rgba(0,0,0,.3)';
    x.beginPath();
    x.ellipse(X + s * 0.12, Y, s * 0.48, s * 0.17, 0, 0, 7);
    x.fill();
    if (own === a) {
      x.strokeStyle = 'rgba(255,255,255,.95)';
      x.lineWidth = 1.8;
      x.beginPath();
      x.ellipse(X, Y, s * 0.62, s * 0.24, 0, 0, 7);
      x.stroke();
    }
    if (a.st > 0.3 && f < 0.3) {
    }
    const bob = Math.abs(Math.sin(ph)) * 0.05 * s * f,
      hip = Y - s * 0.82 - bob,
      sh = Y - s * 1.42 - bob,
      lean = clamp(a.vx * 0.022, -0.16, 0.16) * s;
    x.lineCap = 'round';
    // legs
    for (const g of [0, 1]) {
      const t = Math.sin(ph + g * Math.PI) * f,
        kx = X + (g ? 0.09 : -0.09) * s + t * 0.26 * s * dir,
        fx = X + (g ? 0.1 : -0.1) * s + t * 0.46 * s * dir,
        lift = Math.max(0, Math.cos(ph + g * Math.PI)) * 0.16 * s * f;
      x.strokeStyle = SKIN;
      x.lineWidth = s * 0.13;
      x.beginPath();
      x.moveTo(X + (g ? 0.08 : -0.08) * s, hip);
      x.lineTo(kx, Y - s * 0.44 - lift * 0.4);
      x.stroke();
      x.strokeStyle = gk ? c : k.p === 's' ? k.c : k.d;
      x.lineWidth = s * 0.14;
      x.beginPath();
      x.moveTo(kx, Y - s * 0.42 - lift * 0.4);
      x.lineTo(fx, Y - s * 0.06 - lift);
      x.stroke();
      x.strokeStyle = '#14181C';
      x.lineWidth = s * 0.1;
      x.beginPath();
      x.moveTo(fx - 0.02 * s, Y - s * 0.03 - lift);
      x.lineTo(fx + 0.13 * s * dir, Y - s * 0.03 - lift);
      x.stroke();
    }
    x.fillStyle = gk ? '#1C2226' : k.p === 's' ? (lum(k.d) > 0.8 && lum(k.c) > 0.8 ? '#1C2226' : k.d) : k.c;
    x.beginPath();
    x.moveTo(X - s * 0.2, hip - s * 0.1);
    x.lineTo(X + s * 0.2, hip - s * 0.1);
    x.lineTo(X + s * 0.22, hip + s * 0.16);
    x.lineTo(X - s * 0.22, hip + s * 0.16);
    x.fill();
    // arms
    const at = Math.sin(ph) * f * 0.22 * s;
    x.strokeStyle = c;
    x.lineWidth = s * 0.13;
    for (const g of [-1, 1]) {
      x.strokeStyle = c;
      x.beginPath();
      x.moveTo(X + lean + g * s * 0.23, sh + s * 0.06);
      x.lineTo(X + lean + g * s * 0.31 + at * g * 0.5, sh + s * 0.28);
      x.stroke();
      x.strokeStyle = gk ? '#EDEFEA' : SKIN;
      x.lineWidth = s * 0.1;
      x.beginPath();
      x.moveTo(X + lean + g * s * 0.31 + at * g * 0.5, sh + s * 0.28);
      x.lineTo(X + lean + g * s * 0.29 + at * g, sh + s * 0.48);
      x.stroke();
      x.lineWidth = s * 0.13;
    }
    // torso
    x.beginPath();
    x.moveTo(X + lean - s * 0.25, sh);
    x.quadraticCurveTo(X + lean, sh - s * 0.09, X + lean + s * 0.25, sh);
    x.lineTo(X + s * 0.2, hip);
    x.lineTo(X - s * 0.2, hip);
    x.closePath();
    x.fillStyle = c;
    x.fill();
    if (!gk && k.p !== 's') {
      x.save();
      x.clip();
      x.fillStyle = k.d;
      if (k.p === 'v') {
        for (const g of [-0.16, 0.06]) x.fillRect(X + lean * 0.5 + g * s, sh - s * 0.1, s * 0.1, s);
      } else if (k.p === 'h') {
        for (const g of [0.1, 0.34]) x.fillRect(X - s * 0.4, sh + g * s, s * 0.8, s * 0.12);
      } else if (k.p === 'b' || k.p === 'q') x.fillRect(X + lean * 0.5, sh - s * 0.1, s * 0.4, s);
      else if (k.p === 'c') x.fillRect(X + lean * 0.5 - s * 0.1, sh - s * 0.1, s * 0.2, s);
      else if (k.p === 'd') {
        x.translate(X, sh + s * 0.3);
        x.rotate(0.7);
        x.fillRect(-s * 0.5, -s * 0.07, s, s * 0.14);
      }
      x.restore();
    }
    // head
    x.fillStyle = SKIN;
    x.beginPath();
    x.arc(X + lean * 1.35, sh - s * 0.2, s * 0.155, 0, 7);
    x.fill();
    x.fillStyle = HAIR;
    x.beginPath();
    x.arc(X + lean * 1.35 - dir * s * 0.02, sh - s * 0.235, s * 0.155 * HV, Math.PI * 1.02, Math.PI * 2.02);
    x.fill();
  }
  man3(a, own) {
    const x = this.x,
      m = this.m,
      q = this.p(a.x, a.y),
      k = q[2] * 1.45,
      X = q[0],
      Y = q[1];
    if (X < -60 || X > this.W + 60) return;
    const v = Math.hypot(a.vx, a.vy),
      gk = a.pos === 'GK' ? 1 : 0,
      cel = m.cel > 0 && a.i === m.celI,
      kk = this.kk && this.kk.a === a && this.kk.t > 0;
    let vx = a.vx,
      vy = a.vy;
    if (v < 0.7 || kk) {
      vx = m.b.x - a.x;
      vy = m.b.y - a.y;
    }
    const an = Math.atan2(vy, Math.abs(vx) + 1e-3) * 57.3,
      di = an > 67 ? 2 : an > 22 ? 1 : an > -22 ? 0 : an > -67 ? 3 : 4,
      mir = vx < 0;
    let ps = v < 0.7 ? 8 : ((Math.floor((a.ph / 6.2832) * 8) % 8) + 8) % 8;
    if (kk) ps = 9;
    else if (cel && a === m.celA && m.cel < 2.2) ps = 10;
    else if (gk && v < 0.9 && Math.hypot(m.b.x - a.x, m.b.y - a.y) < 32) ps = 11;
    x.fillStyle = 'rgba(0,0,0,.17)';
    for (const [dx, dy] of [
      [0.5, 0.1],
      [-0.5, 0.1],
      [0.42, -0.12],
      [-0.42, -0.12],
    ]) {
      x.beginPath();
      x.ellipse(X + dx * k * 0.75, Y + dy * k * 0.5, k * 0.66, k * 0.105, dx * dy > 0 ? 0.1 : -0.1, 0, 7);
      x.fill();
    }
    x.beginPath();
    x.ellipse(X, Y, k * 0.36, k * 0.12, 0, 0, 7);
    x.fill();
    if (own === a) {
      x.strokeStyle = 'rgba(255,255,255,.95)';
      x.lineWidth = 1.7;
      x.beginPath();
      x.ellipse(X, Y, k * 0.52, k * 0.19, 0, 0, 7);
      x.stroke();
    }
    const S = this.sp[a.i * 2 + gk],
      i = ps * 5 + di,
      h = k * 2.25,
      w = h * 0.8,
      cw = S.width / 10,
      chh = S.height / 6;
    x.save();
    x.translate(X, Y - h * 0.938);
    if (mir) x.scale(-1, 1);
    if (S.width) x.drawImage(S, (i % 10) * cw, Math.floor(i / 10) * chh, cw, chh, -w / 2, 0, w, h);
    obCell(x, a.p, i, w, h);
    x.restore();
  }
  bal(b) {
    const x = this.x,
      top = SET.cam === 'top',
      g = this.p(b.x, b.y),
      q = this.p(b.x, b.y, (b.z || 0) + (top ? 0 : 0.18)),
      r = top ? 3.4 : Math.max(2.6, g[2] * 0.2);
    if (b.m === 'shot' || (b.m === 'pass' && b.h > 1)) {
      this.tr.push([q[0], q[1]]);
      if (this.tr.length > 9) this.tr.shift();
      x.lineCap = 'round';
      for (let i = 1; i < this.tr.length; i++) {
        x.strokeStyle = `rgba(255,255,255,${(i / this.tr.length) * 0.42})`;
        x.lineWidth = (r * 1.3 * i) / this.tr.length;
        x.beginPath();
        x.moveTo(...this.tr[i - 1]);
        x.lineTo(...this.tr[i]);
        x.stroke();
      }
    } else this.tr.length = 0;
    x.fillStyle = 'rgba(0,0,0,.35)';
    x.beginPath();
    x.ellipse(g[0], g[1] + (top ? 1.5 : 0), r, r * (top ? 0.9 : 0.4), 0, 0, 7);
    x.fill();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(q[0], q[1], r, 0, 7);
    x.fill();
    x.strokeStyle = '#1A2326';
    x.lineWidth = 0.9;
    x.stroke();
  }
}
