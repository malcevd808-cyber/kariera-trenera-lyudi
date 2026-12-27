'use strict';
// Look of every competition: own colours, own picture on the studio wall, own scoreboard, own fanfare.
// All patterns are drawn here for this game; a real badge appears only if the player loads one.
const TH = {
  UCL: { a: '#1D17D6', b: '#8FDCFF', d: '#04032E', w: 'beams', f: 'night', sb: 'cut' },
  UEL: { a: '#E8590C', b: '#FFC24B', d: '#0B0604', w: 'flame', f: 'drive', sb: 'slant' },
  UECL: { a: '#0FA958', b: '#C6F7D8', d: '#04120B', w: 'shards', f: 'drive', sb: 'slant' },
  ACL: { a: '#0A86B8', b: '#F2C75C', d: '#031820', w: 'dunes', f: 'night', sb: 'cut' },
  ENG: { a: '#6A11A8', b: '#FF3D8B', c: '#37E6E0', d: '#1B0330', w: 'pills', f: 'bright', sb: 'round' },
  ESP: { a: '#E0342B', b: '#FFC94D', d: '#2A0508', w: 'rays', f: 'latin', sb: 'cut' },
  ITA: { a: '#0A6FD6', b: '#E9F4FF', d: '#02142E', w: 'columns', f: 'bright', sb: 'square' },
  GER: { a: '#C4101E', b: '#FFFFFF', d: '#160205', w: 'speed', f: 'drive', sb: 'square' },
  FRA: { a: '#0E4C92', b: '#D3F25A', d: '#04122B', w: 'hexa', f: 'bright', sb: 'slant' },
  NED: { a: '#F26A1B', b: '#FFFFFF', c: '#12327A', d: '#0A1740', w: 'dots', f: 'bright', sb: 'round' },
  POR: { a: '#0B7A43', b: '#E4312B', c: '#F6D04D', d: '#031C10', w: 'waves', f: 'latin', sb: 'round' },
  TUR: { a: '#C8102E', b: '#39D0C8', d: '#22040A', w: 'tiles', f: 'drive', sb: 'cut' },
  BEL: { a: '#C9A227', b: '#D7263D', d: '#0C0A06', w: 'slats', f: 'bright', sb: 'slant' },
  KSA: { a: '#0B7A4B', b: '#E7C66B', d: '#02180F', w: 'tiles', f: 'night', sb: 'cut' },
  BRA: { a: '#0E9B4A', b: '#FFDD33', c: '#1746A2', d: '#02210F', w: 'rhomb', f: 'latin', sb: 'round' },
  ARG: { a: '#4DA8E6', b: '#FFD166', c: '#FFFFFF', d: '#06243D', w: 'sun', f: 'latin', sb: 'square' },
  USA: { a: '#1B3C8C', b: '#E63946', c: '#FFFFFF', d: '#060F2B', w: 'bars', f: 'drive', sb: 'slant' },
  MEX: { a: '#C2187A', b: '#1FC8A9', c: '#FFB52E', d: '#26041A', w: 'steps', f: 'latin', sb: 'round' },
  // the summer tournament: every one gets its own two colours from PSL
  PST: { a: '#0B63B8', b: '#FFB347', d: '#04162E', w: 'sun', f: 'latin', sb: 'round' },
  LC: { a: '#0F8F6E', b: '#D9F5EC', d: '#031D17', w: 'ribbon', f: 'bright', sb: 'round' },
};
const TH_ = {};
// theme of a competition key: league, cup, super cup, european cup
function compTh(k) {
  if (!k || k === 'FR') return null;
  if (TH_[k]) return TH_[k];
  if (isPst(k)) return (TH_[k] = { ...TH.PST, ...(PSL[k.slice(4)] || {}).t, k });
  let t = TH[k];
  const cc = LG[k] ? LG[k].c : k === 'LC_ENG' ? 'LC' : k.includes('_') ? k.split('_')[1] : null;
  if (!t && LG[k])
    t =
      LG[k].t === 2
        ? { ...TH[cc], a: mixc(TH[cc].a, '#3A4656', 0.38), d: mixc(TH[cc].d, '#0A0D12', 0.4), w: 'facets' }
        : TH[cc];
  if (!t && k === 'LC_ENG') t = TH.LC;
  if (!t && cc)
    t = {
      ...TH[cc],
      b: k.startsWith('SC_') ? '#FFFFFF' : '#F1C75B',
      d: mixc(TH[cc].d, '#05070C', 0.3),
      w: k.startsWith('SC_') ? 'confet' : 'ribbon',
    };
  return (TH_[k] = { ...(t || TH.LC), k });
}
const rgba = (h, a) => {
  const [r, g, b] = hx(h);
  return `rgba(${r},${g},${b},${a})`;
};
// ---------- wall pictures ----------
const WL = {
  base(x, W, H, t, k = 0.62) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixc(t.a, t.d, 0.18));
    g.addColorStop(k, mixc(t.a, t.d, 0.42));
    g.addColorStop(1, mixc(t.a, t.d, 0.72));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  },
  vig(x, W, H, a = 0.55, c = '#000000') {
    const g = x.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, W * 0.62);
    g.addColorStop(0, rgba(c, 0));
    g.addColorStop(1, rgba(c, a));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  },
  glow(x, X, Y, R, c, a) {
    const g = x.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g;
    x.fillRect(X - R, Y - R, 2 * R, 2 * R);
  },
  tris(x, W, H, r, nx, ny, fn) {
    const P = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++)
        P.push([
          ((i + (i && i < nx ? (r() - 0.5) * 0.8 : 0)) * W) / nx,
          ((j + (j && j < ny ? (r() - 0.5) * 0.8 : 0)) * H) / ny,
        ]);
    const at = (i, j) => P[j * (nx + 1) + i];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
          s =
            r() < 0.5
              ? [
                  [0, 1, 2],
                  [0, 2, 3],
                ]
              : [
                  [0, 1, 3],
                  [1, 2, 3],
                ];
        for (const z of s) {
          fn(x);
          x.beginPath();
          z.forEach((n, m) => (m ? x.lineTo(q[n][0], q[n][1]) : x.moveTo(q[n][0], q[n][1])));
          x.closePath();
          x.fill();
        }
      }
  },
  line(x, a, b, c, w, al) {
    const g = x.createLinearGradient(a[0], a[1], b[0], b[1]);
    g.addColorStop(0, rgba(c, 0));
    g.addColorStop(0.5, rgba(c, al));
    g.addColorStop(1, rgba(c, 0));
    x.strokeStyle = g;
    for (const [q, m] of [
      [w * 7, 0.1],
      [w * 3, 0.22],
      [w, 1],
    ]) {
      x.globalAlpha = m;
      x.lineWidth = q;
      x.beginPath();
      x.moveTo(a[0], a[1]);
      x.lineTo(b[0], b[1]);
      x.stroke();
    }
    x.globalAlpha = 1;
  },
  star(x, X, Y, s, n, q) {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n,
        R = i & 1 ? s * q : s;
      x.lineTo(X + R * Math.cos(a), Y + R * Math.sin(a));
    }
    x.closePath();
  },
  beams(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#2A20F2');
    g.addColorStop(0.3, '#1610B4');
    g.addColorStop(0.5, '#0C0878');
    g.addColorStop(0.7, '#1610B4');
    g.addColorStop(1, '#2A20F2');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    this.tris(x, W, H, r, 9, 3, x => {
      const v = r();
      x.fillStyle = v < 0.5 ? rgba('#05023E', v * 0.7) : rgba('#4A3CFF', (v - 0.5) * 0.55);
    });
    for (let i = 0; i < 26; i++) {
      const X = r() * W,
        a = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.75),
        L = H * (0.9 + r() * 1.9),
        Y = r() * H,
        c = r();
      this.line(
        x,
        [X - L * Math.cos(a), Y - L * Math.sin(a)],
        [X + L * Math.cos(a), Y + L * Math.sin(a)],
        c < 0.62 ? '#BFE6FF' : c < 0.82 ? '#7C8BFF' : '#FF6F9C',
        c < 0.62 ? 1.7 : 1.3,
        c < 0.62 ? 0.85 : 0.7
      );
    }
    for (let i = 0; i < 70; i++) {
      const X = r() * W,
        Y = r() * H * 0.9,
        s = 1.5 + r() * r() * 6;
      x.fillStyle = rgba('#FFFFFF', 0.35 + r() * 0.6);
      this.star(x, X, Y, s, 4, 0.18);
      x.fill();
      if (s > 5) this.glow(x, X, Y, s * 5, '#9FD8FF', 0.35);
    }
  },
  flame(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120704');
    g.addColorStop(0.55, '#4A1604');
    g.addColorStop(1, '#C94A08');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 54; i++) {
      const X = r() * W * 1.2 - W * 0.1,
        w = 6 + r() * r() * 60,
        s = H * 0.85,
        k = r();
      x.fillStyle =
        k < 0.5
          ? rgba('#FF7A1A', 0.05 + r() * 0.22)
          : k < 0.8
            ? rgba('#FFC24B', 0.05 + r() * 0.2)
            : rgba('#050302', 0.4);
      x.beginPath();
      x.moveTo(X, H);
      x.lineTo(X + w, H);
      x.lineTo(X + w * 0.5 + s, 0);
      x.lineTo(X + s, 0);
      x.fill();
    }
    for (let i = 0; i < 9; i++) {
      const X = r() * W - H * 0.4;
      this.line(x, [X, H * 1.1], [X + H * 1.05, -H * 0.1], '#FFD98A', 1.6, 0.9);
    }
    this.glow(x, W * 0.5, H * 1.1, H * 1.1, '#FFB14A', 0.45);
  },
  shards(x, W, H, t, r) {
    x.fillStyle = '#04110B';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const X = r() * W,
        Y = r() * H,
        s = 40 + r() * 170,
        a = r() * 6.3;
      x.fillStyle = r() < 0.6 ? rgba('#12C167', 0.06 + r() * 0.3) : rgba('#C9FFE0', 0.03 + r() * 0.12);
      x.beginPath();
      x.moveTo(X + Math.cos(a) * s, Y + Math.sin(a) * s);
      x.lineTo(X + Math.cos(a + 2.5) * s * 0.35, Y + Math.sin(a + 2.5) * s * 0.35);
      x.lineTo(X + Math.cos(a + 3.6) * s * 0.8, Y + Math.sin(a + 3.6) * s * 0.8);
      x.fill();
    }
    for (let i = 0; i < 14; i++) {
      const X = r() * W,
        Y = r() * H,
        a = r() * 3.1,
        L = H * (0.4 + r() * 0.7);
      this.line(
        x,
        [X - L * Math.cos(a), Y - L * Math.sin(a)],
        [X + L * Math.cos(a), Y + L * Math.sin(a)],
        '#5CFFA8',
        1.5,
        0.85
      );
    }
  },
  dunes(x, W, H, t, r) {
    this.base(x, W, H, t);
    for (let j = 0; j < 7; j++) {
      const y = H * (0.25 + j * 0.13),
        q = r() * 6;
      x.fillStyle = rgba(j & 1 ? '#063A52' : '#14A6DE', 0.28);
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= 60; i++)
        x.lineTo((i * W) / 60, y + Math.sin(i * 0.16 + q) * H * 0.09 + Math.sin(i * 0.05 + q * 2) * H * 0.08);
      x.lineTo(W, H);
      x.fill();
      x.strokeStyle = rgba('#F2C75C', 0.5);
      x.lineWidth = 1.6;
      x.beginPath();
      for (let i = 0; i <= 60; i++)
        x.lineTo((i * W) / 60, y + Math.sin(i * 0.16 + q) * H * 0.09 + Math.sin(i * 0.05 + q * 2) * H * 0.08);
      x.stroke();
    }
  },
  pills(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#4B0A86');
    g.addColorStop(0.5, '#2A0450');
    g.addColorStop(1, '#6E12B4');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.save();
    x.translate(W / 2, H / 2);
    x.rotate(-0.62);
    const C = [
      ['#FF2E87', '#8A1FD6'],
      ['#8A1FD6', '#3A0A78'],
      ['#37E6E0', '#5B2BE0'],
      ['#5A12A0', '#360765'],
      ['#46108A', '#2B0552'],
    ];
    for (let j = -9; j < 10; j++) {
      let X = -W * 0.75 + r() * 120;
      const h = 62;
      while (X < W * 0.75) {
        const L = 110 + r() * 330,
          v = r(),
          c = C[v < 0.13 ? 0 : v < 0.24 ? 2 : v < 0.55 ? 1 : v < 0.8 ? 3 : 4],
          q = x.createLinearGradient(X, 0, X + L, 0);
        q.addColorStop(0, c[0]);
        q.addColorStop(1, c[1]);
        x.fillStyle = q;
        x.globalAlpha = v < 0.24 ? 0.95 : 0.8;
        const y = j * (h + 14);
        x.beginPath();
        x.roundRect ? x.roundRect(X, y, L, h, h / 2) : x.rect(X, y, L, h);
        x.fill();
        X += L + 16 + r() * 90;
      }
    }
    x.restore();
    x.globalAlpha = 1;
  },
  rays(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8E1019');
    g.addColorStop(1, '#E8452C');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const cx = W * 0.5,
      cy = H * 1.25,
      n = 46;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i * Math.PI) / n,
        b = a + (Math.PI / n) * (0.35 + r() * 0.35);
      x.fillStyle =
        i % 5 === 0 ? rgba('#FFC94D', 0.62) : i & 1 ? rgba('#FF7B4A', 0.38) : rgba('#5E0710', 0.42);
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + W * Math.cos(a), cy + W * Math.sin(a));
      x.lineTo(cx + W * Math.cos(b), cy + W * Math.sin(b));
      x.fill();
    }
    for (let i = 1; i < 6; i++) {
      x.strokeStyle = rgba('#FFE7B0', 0.36 - 0.04 * i);
      x.lineWidth = i === 2 ? 7 : 2.4;
      x.beginPath();
      x.arc(cx, cy, H * (0.45 + i * 0.2), Math.PI, 0);
      x.stroke();
    }
    this.glow(x, cx, cy, H * 1.1, '#FFE08A', 0.8);
  },
  columns(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#0B86F0');
    g.addColorStop(0.5, '#033A7E');
    g.addColorStop(1, '#0B86F0');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    let X = 0;
    while (X < W) {
      const w = 16 + r() * 78,
        v = r(),
        q = x.createLinearGradient(X, 0, X + w, 0);
      q.addColorStop(0, rgba(v < 0.5 ? '#02224F' : '#5CC0FF', 0.55));
      q.addColorStop(1, rgba(v < 0.5 ? '#02224F' : '#5CC0FF', 0.03));
      x.fillStyle = q;
      x.fillRect(X, 0, w, H);
      if (v > 0.76) {
        x.fillStyle = rgba('#F2FAFF', 0.85);
        x.fillRect(X, 0, 2.4, H);
        this.glow(x, X, H * 0.5, 60, '#BFE4FF', 0.18);
      }
      X += w;
    }
    for (let i = 0; i < 3; i++) {
      x.fillStyle = rgba('#FFFFFF', 0.1);
      x.beginPath();
      const a = W * (0.12 + i * 0.32);
      x.moveTo(a, H);
      x.lineTo(a + W * 0.05, H);
      x.lineTo(a + W * 0.23, 0);
      x.lineTo(a + W * 0.18, 0);
      x.fill();
    }
  },
  speed(x, W, H, t, r) {
    x.fillStyle = '#A30C18';
    x.fillRect(0, 0, W, H);
    const s = H * 0.55;
    for (let i = 0; i < 30; i++) {
      const X = r() * W * 1.3 - W * 0.2,
        w = 20 + r() * 150,
        v = r();
      x.fillStyle = v < 0.42 ? rgba('#1A0306', 0.72) : v < 0.8 ? rgba('#E8202F', 0.7) : rgba('#FF5A60', 0.45);
      x.beginPath();
      x.moveTo(X, H);
      x.lineTo(X + w, H);
      x.lineTo(X + w + s, 0);
      x.lineTo(X + s, 0);
      x.fill();
    }
    for (let i = 0; i < 16; i++) {
      const X = r() * W * 1.2 - W * 0.2;
      x.fillStyle = rgba('#FFFFFF', 0.5 + r() * 0.45);
      const w = 1.4 + r() * 5;
      x.beginPath();
      x.moveTo(X, H);
      x.lineTo(X + w, H);
      x.lineTo(X + w + s, 0);
      x.lineTo(X + s, 0);
      x.fill();
    }
  },
  hexa(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0D5BB5');
    g.addColorStop(0.5, '#06234F');
    g.addColorStop(1, '#0B4E9C');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const s = 44,
      h = s * Math.sqrt(3);
    for (let i = -1; i < W / (s * 1.5) + 1; i++)
      for (let j = -1; j < H / h + 1; j++) {
        const X = i * s * 1.5,
          Y = j * h + (i & 1 ? h / 2 : 0),
          v = r();
        x.beginPath();
        for (let k = 0; k < 6; k++)
          x.lineTo(X + (s - 3) * Math.cos((k * Math.PI) / 3), Y + (s - 3) * Math.sin((k * Math.PI) / 3));
        x.closePath();
        x.fillStyle =
          v < 0.05
            ? rgba('#D3F25A', 0.9)
            : v < 0.13
              ? rgba('#2FB6FF', 0.55)
              : rgba(v < 0.55 ? '#02102A' : '#1767C4', 0.34);
        x.fill();
        if (v > 0.9) {
          x.strokeStyle = rgba('#D3F25A', 0.8);
          x.lineWidth = 2;
          x.stroke();
        }
      }
  },
  dots(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#FF7A1F');
    g.addColorStop(0.5, '#C74A0A');
    g.addColorStop(1, '#FF7A1F');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const s = 19;
    for (let i = 0; i < W / s; i++)
      for (let j = 0; j < H / s + 1; j++) {
        const X = i * s + (j & 1 ? s / 2 : 0),
          Y = j * s,
          q = Math.abs(X / W - 0.5) * 2,
          R = s * 0.56 * clamp(1.12 - q * 1.05 + Math.sin(X * 0.008 + Y * 0.01) * 0.22, 0, 1);
        x.fillStyle = '#10286A';
        x.beginPath();
        x.arc(X, Y, R, 0, 7);
        x.fill();
      }
    for (let i = 0; i < 4; i++) {
      x.strokeStyle = rgba('#FFFFFF', 0.6);
      x.lineWidth = 3;
      x.beginPath();
      x.arc(W * (0.08 + i * 0.28), H * (i & 1 ? 0.1 : 1), H * (0.5 + r() * 0.3), 0, 7);
      x.stroke();
    }
  },
  waves(x, W, H, t, r) {
    this.base(x, W, H, t);
    const q = (y, a, c, o, f) => {
      x.fillStyle = rgba(c, o);
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= 80; i++)
        x.lineTo((i * W) / 80, y + Math.sin(i * 0.09 + f) * a + Math.sin(i * 0.031 + f * 1.7) * a * 0.8);
      x.lineTo(W, H);
      x.fill();
    };
    q(H * 0.18, H * 0.1, '#12A85C', 0.55, 0);
    q(H * 0.34, H * 0.12, '#056034', 0.7, 1.2);
    q(H * 0.55, H * 0.13, '#E4312B', 0.85, 2.3);
    q(H * 0.62, H * 0.13, '#8E1016', 0.8, 2.5);
    q(H * 0.8, H * 0.09, '#F6D04D', 0.9, 3.6);
    q(H * 0.84, H * 0.09, '#5A0A10', 0.95, 3.7);
  },
  tiles(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, mixc(t.a, '#FFFFFF', 0.06));
    g.addColorStop(0.5, mixc(t.a, t.d, 0.55));
    g.addColorStop(1, t.a);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const s = 128;
    for (let j = 0; j < H / s + 1; j++)
      for (let i = 0; i < W / s + 1; i++) {
        const X = i * s,
          Y = j * s,
          v = r();
        x.fillStyle = rgba(v < 0.3 ? t.b : mixc(t.a, '#000000', 0.45), v < 0.3 ? 0.5 : 0.5);
        for (const a of [0, Math.PI / 4]) {
          x.save();
          x.translate(X, Y);
          x.rotate(a);
          x.fillRect(-s * 0.27, -s * 0.27, s * 0.54, s * 0.54);
          x.restore();
        }
        x.strokeStyle = rgba(t.b, 0.72);
        x.lineWidth = 2;
        for (const a of [0, Math.PI / 4]) {
          x.save();
          x.translate(X, Y);
          x.rotate(a);
          x.strokeRect(-s * 0.32, -s * 0.32, s * 0.64, s * 0.64);
          x.restore();
        }
        x.fillStyle = rgba(mixc(t.b, '#FFFFFF', 0.35), 0.85);
        this.star(x, X, Y, s * 0.11, 8, 0.45);
        x.fill();
        x.strokeStyle = rgba(t.b, 0.4);
        x.beginPath();
        x.moveTo(X + s / 2, Y);
        x.lineTo(X, Y + s / 2);
        x.lineTo(X - s / 2, Y);
        x.lineTo(X, Y - s / 2);
        x.closePath();
        x.stroke();
      }
  },
  slats(x, W, H, t, r) {
    x.fillStyle = '#0C0A06';
    x.fillRect(0, 0, W, H);
    const n = 34,
      w = W / n;
    for (let i = 0; i < n; i++) {
      const v = r(),
        c = v < 0.34 ? '#17130B' : v < 0.66 ? '#D9AE2B' : '#B71F33',
        h = H * (0.35 + r() * 0.65),
        y = r() < 0.5 ? 0 : H - h,
        g = x.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, mixc(c, '#FFFFFF', 0.1));
      g.addColorStop(1, mixc(c, '#000000', 0.62));
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(i * w, y + h);
      x.lineTo(i * w + w * 0.82, y + h);
      x.lineTo(i * w + w * 0.82 + w * 0.7, y);
      x.lineTo(i * w + w * 0.7, y);
      x.fill();
    }
  },
  rhomb(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#14B85A');
    g.addColorStop(0.5, '#056A30');
    g.addColorStop(1, '#12A552');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 13; i++) {
      const X = (i * W) / 12,
        Y = H * (0.5 + Math.sin(i * 1.7) * 0.28),
        s = H * (0.16 + r() * 0.42);
      x.fillStyle = i % 3 === 0 ? rgba('#FFDD33', 0.92) : rgba(i % 3 === 1 ? '#034A20' : '#27D873', 0.5);
      x.beginPath();
      x.moveTo(X - s * 1.25, Y);
      x.lineTo(X, Y - s * 0.8);
      x.lineTo(X + s * 1.25, Y);
      x.lineTo(X, Y + s * 0.8);
      x.fill();
      if (i % 3 === 0) {
        x.fillStyle = '#1746A2';
        x.beginPath();
        x.arc(X, Y, s * 0.42, 0, 7);
        x.fill();
      }
    }
    for (let i = 0; i < 5; i++) {
      x.strokeStyle = rgba('#FFF2A0', 0.55);
      x.lineWidth = 2.4;
      x.beginPath();
      x.arc(W * r(), H * 1.4, H * (0.8 + i * 0.16), Math.PI, 0);
      x.stroke();
    }
  },
  sun(x, W, H, t, r) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      x.fillStyle = i & 1 ? '#DCEFFB' : '#4DA8E6';
      x.fillRect((i * W) / n, 0, W / n + 1, H);
    }
    x.fillStyle = rgba('#0A3558', 0.34);
    x.fillRect(0, 0, W, H);
    const cx = W / 2,
      cy = H * 0.52;
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        R = H * (i & 1 ? 0.72 : 0.98);
      x.fillStyle = rgba(i & 1 ? '#FFB52E' : '#FFD166', 0.9);
      x.beginPath();
      x.moveTo(cx + Math.cos(a - 0.07) * H * 0.25, cy + Math.sin(a - 0.07) * H * 0.25);
      x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      x.lineTo(cx + Math.cos(a + 0.07) * H * 0.25, cy + Math.sin(a + 0.07) * H * 0.25);
      x.fill();
    }
    this.glow(x, cx, cy, H * 0.6, '#FFF1C4', 0.95);
  },
  bars(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#24499F');
    g.addColorStop(0.5, '#0A1638');
    g.addColorStop(1, '#24499F');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const X = W * (0.42 + i * 0.075),
        w = W * 0.032;
      x.fillStyle = i & 1 ? rgba('#F4F6FA', 0.88) : rgba('#E63946', 0.95);
      x.beginPath();
      x.moveTo(X, H);
      x.lineTo(X + w, H);
      x.lineTo(X + w + H * 0.7, 0);
      x.lineTo(X + H * 0.7, 0);
      x.fill();
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 10; i++) {
        x.fillStyle = rgba('#FFFFFF', 0.9 - i * 0.075);
        this.star(x, W * 0.045 + i * W * 0.043 + (j & 1 ? W * 0.021 : 0), H * (0.14 + j * 0.18), 11, 5, 0.42);
        x.fill();
      }
  },
  steps(x, W, H, t, r) {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#D61F86');
    g.addColorStop(0.5, '#6A0A44');
    g.addColorStop(1, '#C2187A');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const u = 16,
      B = (y, c, f) => {
        x.fillStyle = c;
        for (let X = 0; X < W; X += u * 12)
          for (let k = 0; k < 6; k++) {
            const h = (k + 1) * u;
            x.fillRect(X + k * u, f ? y : y - h, u, h);
            x.fillRect(X + (11 - k) * u, f ? y : y - h, u, h);
          }
      };
    B(H, rgba('#1FC8A9', 0.95));
    B(0, rgba('#FFB52E', 0.92), 1);
    for (let X = u * 6; X < W; X += u * 12) {
      x.strokeStyle = rgba('#FFE3A8', 0.75);
      x.lineWidth = 5;
      x.strokeRect(X - u * 2, H / 2 - u * 2, u * 4, u * 4);
      x.fillStyle = rgba('#1FC8A9', 0.85);
      x.fillRect(X - u * 0.8, H / 2 - u * 0.8, u * 1.6, u * 1.6);
    }
  },
  ribbon(x, W, H, t, r) {
    this.base(x, W, H, t);
    for (let j = 0; j < 9; j++) {
      const y = H * (0.05 + j * 0.12),
        f = r() * 6,
        a = H * (0.08 + r() * 0.12),
        h = 6 + r() * 30,
        c = r() < 0.45 ? t.b : mixc(t.a, '#FFFFFF', 0.25);
      const g = x.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, rgba(c, 0.05));
      g.addColorStop(0.3, rgba(c, 0.75));
      g.addColorStop(0.6, rgba(c, 0.2));
      g.addColorStop(1, rgba(c, 0.8));
      x.fillStyle = g;
      x.beginPath();
      for (let i = 0; i <= 60; i++) x.lineTo((i * W) / 60, y + Math.sin(i * 0.11 + f) * a);
      for (let i = 60; i >= 0; i--) x.lineTo((i * W) / 60, y + h + Math.sin(i * 0.11 + f + 0.25) * a);
      x.fill();
    }
  },
  confet(x, W, H, t, r) {
    this.base(x, W, H, t);
    for (let i = 0; i < 260; i++) {
      x.save();
      x.translate(r() * W, r() * H);
      x.rotate(r() * 6);
      x.fillStyle = rgba([t.b, t.a, '#F1C75B', '#FFFFFF'][i & 3], 0.35 + r() * 0.6);
      x.fillRect(-9, -4, 18 * r() + 4, 8);
      x.restore();
    }
  },
  facets(x, W, H, t, r) {
    this.base(x, W, H, t);
    this.tris(x, W, H, r, 12, 4, x => {
      const v = r();
      x.fillStyle = v < 0.5 ? rgba('#000000', v * 0.55) : rgba(mixc(t.a, '#FFFFFF', 0.35), (v - 0.5) * 0.5);
    });
    for (let i = 0; i < 14; i++) {
      const X = r() * W,
        a = r() * 3.1,
        Y = r() * H,
        L = H * 0.45;
      this.line(
        x,
        [X - L * Math.cos(a), Y - L * Math.sin(a)],
        [X + L * Math.cos(a), Y + L * Math.sin(a)],
        mixc(t.b, '#FFFFFF', 0.2),
        1.4,
        0.7
      );
    }
  },
};
function wallCv(t, W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.save();
  x.scale(W / 1536, W / 1536);
  WL[t.w](x, 1536, Math.ceil((H * 1536) / W), t, seeded(hash(t.k || t.w)));
  WL.vig(x, 1536, Math.ceil((H * 1536) / W), 0.42);
  x.restore();
  return c;
}
// ---------- studio with the picture on its curved LED wall ----------
// The camera and the wall are the same as in the 3D scene, so the picture is placed by ray casting.
async function wallScene(t, W, ok) {
  const key = 'w:' + t.k + W;
  if (SC_[key]) return SC_[key];
  const [d, l, m] = await Promise.all(
    ['studio_d', 'studion_l', 'studio_w'].map(n => loadImg(`sc/${n}.webp`))
  );
  if (!d || !l || !m || (ok && !ok())) return null;
  if (SC_[key]) return SC_[key];
  for (const n of ['studio_d', 'studion_l', 'studio_w']) delete IMGS[`sc/${n}.webp`];
  const w = W,
    h = Math.round((W * d.height) / d.width),
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(d, 0, 0, w, h);
  const o = x.getImageData(0, 0, w, h),
    O = o.data,
    L = px(l, w, h),
    K = px(m, w, h),
    TW = 1536,
    THh = 508,
    tc = wallCv(t, TW, THh),
    T = tc.getContext('2d').getImageData(0, 0, TW, THh).data;
  const RW = 192,
    RH = 64,
    rc = document.createElement('canvas');
  rc.width = RW;
  rc.height = RH;
  const rx = rc.getContext('2d', { willReadFrequently: true });
  rx.filter = 'blur(1.6px)';
  rx.drawImage(tc, 0, 0, RW, RH);
  const R = rx.getImageData(0, 0, RW, RH).data;
  const A = hx(t.a).map(v => GAM[v] * 1.35),
    B = hx(t.b).map(v => GAM[v] * 1.25),
    M = 4095 / 2,
    f = 0.4 / Math.hypot(9.6, 0.4),
    g = 9.6 / Math.hypot(9.6, 0.4),
    q = 18 / 21,
    A0 = (38 * Math.PI) / 180,
    A1 = (142 * Math.PI) / 180,
    GL = t.gl || 1.05;
  for (let y = 0, i = 0; y < h; y++) {
    const sy = ((0.5 - (y + 0.5) / h) * 2 * q * h) / w,
      dy = g - f * sy,
      dz = f + g * sy;
    for (let X = 0; X < w; X++, i += 4) {
      let r = 0,
        G_ = 0,
        b = 0;
      const k = K[i],
        s = K[i + 1];
      if (k > 2 || s > 6) {
        const dx = ((X + 0.5) / w - 0.5) * 2 * q,
          a = dx * dx + dy * dy,
          bb = -3 * dy,
          t0 = (-bb + Math.sqrt(bb * bb + 72 * a)) / a,
          z = 1.62 + t0 * dz,
          an = Math.atan2(-3 + t0 * dy, t0 * dx),
          u = 1 - (an - A0) / (A1 - A0);
        if (k > 2) {
          const v = 1 - (z - 0.42) / 5.4,
            U = clamp(u * TW - 0.5, 0, TW - 1.01),
            V = clamp(v * THh - 0.5, 0, THh - 1.01),
            x0 = U | 0,
            y0 = V | 0,
            fx = U - x0,
            fy = V - y0,
            p = (y0 * TW + x0) * 4,
            w0 = (1 - fx) * (1 - fy),
            w1 = fx * (1 - fy),
            w2 = (1 - fx) * fy,
            w3 = fx * fy,
            e = (k / 255) * GL;
          r =
            (GAM[T[p]] * w0 + GAM[T[p + 4]] * w1 + GAM[T[p + TW * 4]] * w2 + GAM[T[p + TW * 4 + 4]] * w3) * e;
          G_ =
            (GAM[T[p + 1]] * w0 +
              GAM[T[p + 5]] * w1 +
              GAM[T[p + TW * 4 + 1]] * w2 +
              GAM[T[p + TW * 4 + 5]] * w3) *
            e;
          b =
            (GAM[T[p + 2]] * w0 +
              GAM[T[p + 6]] * w1 +
              GAM[T[p + TW * 4 + 2]] * w2 +
              GAM[T[p + TW * 4 + 6]] * w3) *
            e;
        } else {
          const fl = z < 0.42,
            v = fl ? 1 - (-z - 0.42) / 5.4 : 0.06,
            p = (clamp((v * RH) | 0, 0, RH - 1) * RW + clamp((u * RW) | 0, 0, RW - 1)) * 4,
            e = SQ2[s] * (fl ? 1.05 : 0.8);
          r = GAM[R[p]] * e;
          G_ = GAM[R[p + 1]] * e;
          b = GAM[R[p + 2]] * e;
        }
      }
      const a = SQ2[L[i]],
        c = SQ2[L[i + 1]];
      r = (SQ2[O[i]] + a * A[0] + c * B[0] + r) * M;
      G_ = (SQ2[O[i + 1]] + a * A[1] + c * B[1] + G_) * M;
      b = (SQ2[O[i + 2]] + a * A[2] + c * B[2] + b) * M;
      O[i] = TONE[r > 4095 ? 4095 : r | 0];
      O[i + 1] = TONE[G_ > 4095 ? 4095 : G_ | 0];
      O[i + 2] = TONE[b > 4095 ? 4095 : b | 0];
      O[i + 3] = 255;
    }
  }
  x.putImageData(o, 0, 0);
  x.globalCompositeOperation = 'lighter';
  x.globalAlpha = 0.2;
  x.filter = `blur(${Math.round(w / 70)}px)`;
  x.drawImage(cv, 0, 0);
  x.filter = 'none';
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  const ks = Object.keys(SC_).filter(q => !(MV.v && MV.v.stc === SC_[q]));
  if (ks.length > 5) {
    SC_[ks[0]].width = 0;
    delete SC_[ks[0]];
  }
  SC_[key] = cv;
  return cv;
}
async function stageC(k, dim) {
  const t = compTh(k);
  if (!t) return false;
  const n = ++scTok,
    s = $('#stage'),
    key = 'w:' + t.k;
  s.style.setProperty('--dim', dim ?? 0.05);
  if (s.dataset.k === key) return true;
  await new Promise(r => setTimeout(r, s.dataset.k ? 30 : 0));
  if (n !== scTok) return true;
  const cv = await wallScene(t, TBL() ? 1920 : 1280, () => n === scTok);
  if (!cv || n !== scTok) return true;
  stageCv(cv, key);
  return true;
}
// panel and accent colours of a competition
function compVars(k) {
  const r = document.documentElement.style,
    t = k && compTh(k);
  if (!t) {
    for (const v of ['--ca', '--cb', '--ck']) r.removeProperty(v);
    return;
  }
  r.setProperty('--ca', t.a);
  r.setProperty('--cb', t.b);
  r.setProperty('--ck', t.d);
  const p = mixc(mixc(t.a, t.d, 0.55), '#04050A', 0.45);
  r.setProperty('--pan', p + 'E0');
  r.setProperty('--panS', p);
}
