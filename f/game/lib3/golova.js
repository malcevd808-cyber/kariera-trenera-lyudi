// Новая голова: общая сетка из MakeHuman (CC0), 28 лиц, черты владельца, мимика, кожа и глаза одним проходом.
// Данные готовит art/lyudi (sobrat.py, pech.py). Место точек: сантиметры стоящего человека, начало H.org.
// c: угол вокруг головы θ (0 нос, π затылок) и высота φ на среднем лице. По ним проходят линии волос, бороды и бровей,
// поэтому они садятся на любое лицо одинаково, и рисунок на коже совпадает с прядями.
import * as T from 'three';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  lerp = (a, b, t) => a + (b - a) * t,
  hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const GREY = 0.62,
  LN = 64,
  RAD = 8.6;
// оттенки кожи 1–10. Светлые темнее образцов на странице «Внешность»: на ярком свету стадиона кожа выгорает
export const SKIN = [
  0,
  '#E3AF92',
  '#DCA484',
  '#D29876',
  '#C58A67',
  '#B87F5C',
  '#A06A49',
  '#87563A',
  '#6C4430',
  '#553626',
  '#40281D',
];
// чёрный, тёмный, каштановый, русый, светлый, рыжий, седой, обесцвеченный, тёмно-русый, пепельный
export const HAIR = [
  '#1C1714',
  '#2A1E17',
  '#40291B',
  '#574330',
  '#8C6E4B',
  '#6A351B',
  '#8E8A85',
  '#D9C08C',
  '#4A3626',
  '#786650',
];
export const TIP = [
  '#30271F',
  '#443024',
  '#624229',
  '#7F6549',
  '#BFA078',
  '#97552C',
  '#B4B0AB',
  '#EFDDB2',
  '#6E5338',
  '#9C8A70',
];
export const EYE = ['#3E2412', '#6A4522', '#6F6A35', '#566A78', '#75807F', '#27170D'];
// ломаная по точкам [θ, φ] на LN равных шагов
const line = P => {
  const o = new Float32Array(LN);
  for (let i = 0, k = 0; i < LN; i++) {
    const t = (i / (LN - 1)) * Math.PI;
    while (k < P.length - 2 && t > P[k + 1][0]) k++;
    const [a, y] = P[k],
      [b, z] = P[k + 1],
      u = clamp((t - a) / (b - a), 0, 1);
    o[i] = lerp(y, z, u * u * (3 - 2 * u) * 0.5 + u * 0.5);
  }
  return o;
};
export const at = (L, th) => {
  const x = clamp((th / Math.PI) * (LN - 1), 0, LN - 1.001),
    i = x | 0;
  return lerp(L[i], L[i + 1], x - i);
};
// линия роста. hl ниже или выше (см), rc залысины (см), wp мысок, sb бакенбарды
export function hairline(hl = 0, rc = 0, wp = 0, sb = 0, fem = 0) {
  const h = -(hl + fem * 0.7) / RAD,
    r = (rc - fem * 0.5) / RAD;
  return line([
    [0, 0.4 + h - wp * 0.05],
    [0.14, 0.41 + h + wp * 0.015],
    [0.3, 0.415 + h + r * 0.4],
    [0.46, 0.39 + h + r * 1.1],
    [0.58, 0.32 + h * 0.8 + r * 1.4],
    [0.67, 0.2 + h * 0.5 + r * 0.95],
    [0.75, 0.05 + h * 0.2 + r * 0.45],
    [0.83, -0.1 + r * 0.12],
    [0.91, -0.24],
    [0.99, -0.36 - sb * 0.12],
    [1.09, -0.44 - sb * 0.22],
    [1.2, -0.44 - sb * 0.2],
    [1.32, -0.4],
    [1.5, -0.36],
    [1.72, -0.44],
    [1.9, -0.62],
    [2.1, -0.76],
    [2.35, -0.84],
    [2.75, -0.885],
    [Math.PI, -0.9],
  ]);
}
// борода 1 щетина, 2 усы, 3 эспаньолка, 4 короткая, 5 густая, 6 редкая щетина, 7 длинная: верх, низ, усы
export function beardline(bd, k = 0) {
  const c = k * 0.03,
    full = bd === 1 || bd > 3;
  if (!bd) return null;
  const top = full
      ? [
          [0, -0.765],
          [0.05, -0.772],
          [0.12, -0.782],
          [0.19, -0.79],
          [0.255, -0.75],
          [0.31, -0.72 + c],
          [0.38, -0.7 + c],
          [0.52, -0.68 + c],
          [0.7, -0.6 + c],
          [0.88, -0.47 + c],
          [1.0, -0.3],
          [1.1, -0.2],
          [1.24, -0.24],
          [1.32, -0.5],
          [1.44, -1.1],
          [1.6, -1.6],
          [3.2, -1.6],
        ]
      : [
          [0, -0.775],
          [0.05, -0.785],
          [0.12, -0.8],
          [0.2, -0.81],
          [0.26, -0.76],
          [0.31, -0.75],
          [0.35, -0.9],
          [0.4, -1.6],
          [3.2, -1.6],
        ],
    low = full
      ? [
          [0, -1.24],
          [0.3, -1.22],
          [0.7, -1.17],
          [0.95, -1.12],
          [1.15, -1.02],
          [1.3, -0.9],
          [1.5, -0.9],
          [3.2, -0.9],
        ]
      : [
          [0, -1.17],
          [0.2, -1.12],
          [0.3, -1.02],
          [0.36, -0.9],
          [3.2, -0.9],
        ];
  return {
    top:
      bd === 2
        ? line([
            [0, -1.6],
            [3.2, -1.6],
          ])
        : line(top),
    low: line(low),
    mu: 1,
    jn: bd === 2 ? 0.05 : 0.13,
  };
}
// усы: от носа к углам рта, у бороды сходятся с ней
const must = (th, ph, jn) => {
  const q = 1.6 * Math.pow(th, 2.4),
    e = ss(0.21, 0.3, th);
  return (
    ss(0.37, 0.31, th) *
    ss(-0.592 - q, -0.616 - q, ph) *
    ss(-0.715 - e * jn, -0.695 - e * jn, ph) *
    (0.6 + 0.4 * ss(0, 0.025, th))
  );
};
// сколько бороды в точке: 0–1
export function beardAt(B, th, ph, w = 1) {
  if (!B) return 0;
  const a = ss(-0.12, 0.42, (at(B.top, th) - ph) * RAD) * ss(-0.2, 1.1, (ph - at(B.low, th)) * RAD),
    m = B.mu * must(th, ph, B.jn);
  // к выбритому виску борода сходит на нет вместе с волосами
  const f = B.f
    ? lerp(1, lerp(B.f[0], 1, ss(B.f[1], B.f[2], ph)), ss(-0.62, -0.34, ph) * ss(0.72, 0.9, th))
    : 1;
  return Math.max(a, m) * w * f;
}
// средние черты: глаза крупнее, нос уже, уши прижаты
const EVEN = { es: 0.45, nw: -0.3, er: -0.45 };
export class Golovy {
  constructor(base) {
    this.b = base;
    this.tx = new Map();
  }
  async init() {
    const b = await fetch(this.b + 'golovy.bin').then(r => {
        if (!r.ok) throw new Error('golovy.bin');
        return r.arrayBuffer();
      }),
      n = new DataView(b).getUint32(0, true),
      H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))),
      A = (this.A = {}),
      K = { '<u2': Uint16Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };
    for (const k in H)
      if (Array.isArray(H[k]) && typeof H[k][2] === 'string' && K[H[k][2]])
        A[k] = new K[H[k][2]](b, 4 + n + H[k][0], H[k][1]);
    this.H = H;
    this.n = H.n;
    const m = H.n,
      c = (this.c = new Float32Array(m * 3)),
      uv = (this.uv = new Float32Array(m * 2)),
      si = (this.si = new Uint8Array(m * 4)),
      sw = (this.sw = new Float32Array(m * 4));
    for (let i = 0; i < m; i++) {
      c[i * 3] = A.c[i * 2] / 8000;
      c[i * 3 + 1] = A.c[i * 2 + 1] / 8000;
      c[i * 3 + 2] = A.k[i] || (A.e[i] / 255) * 0.45; // часть лица, у кожи дробь: близость уха
      uv[i * 2] = A.uv[i * 2] / 65535;
      uv[i * 2 + 1] = A.uv[i * 2 + 1] / 65535;
      const t = A.w[i * 3] + A.w[i * 3 + 1] + A.w[i * 3 + 2];
      for (let k = 0; k < 3; k++) {
        si[i * 4 + k] = k;
        sw[i * 4 + k] = A.w[i * 3 + k] / t;
      }
    }
    return this;
  }
  // картинка одна на все сцены: видеокарта у каждой сцены своя, а разбирать webp второй раз не нужно
  img(n) {
    let p = this.tx.get(n);
    if (!p) {
      p = fetch(this.b + n + '.webp')
        .then(r => (r.ok ? r.blob() : Promise.reject(new Error(n))))
        .then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
      p.catch(() => this.tx.delete(n));
      this.tx.set(n, p);
    }
    return p;
  }
  // рисунки кожи для одной сцены (S.kz): живут, пока жива сцена
  async tex(S, n, rep) {
    const M = (S.kz = S.kz || {});
    if (!M[n])
      M[n] = this.img(n).then(b => {
        const t = new T.Texture(b);
        t.flipY = false;
        t.anisotropy = rep ? 2 : 4;
        if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
        t.needsUpdate = true;
        return t;
      });
    return M[n];
  }
  spread(o, k, w) {
    const i = this.A[k + '.i'],
      d = this.A[k + '.d'],
      q = w / 8000;
    for (let j = 0, m = i.length; j < m; j++) {
      const a = i[j] * 3,
        b = j * 3;
      o[a] += d[b] * q;
      o[a + 1] += d[b + 1] * q;
      o[a + 2] += d[b + 2] * q;
    }
  }
  // лицо по облику: основа (или смесь двух), черты владельца, мелкие отличия от номера игрока. md: выражение
  shape(ob, md) {
    const { H, A, n } = this,
      F = H.faces,
      o = new Float32Array(n * 3),
      put = (k, w) => {
        let j = F.indexOf(k);
        if (j < 0) j = F.length - 1;
        j *= n * 3;
        for (let i = 0; i < n * 3; i++) o[i] += (A.p[j + i] / H.fs) * w;
      };
    const mix = ob.tx && ob.tx !== ob.g && F.includes(ob.tx) ? 0.5 : 0;
    put(ob.g, 1 - mix);
    if (mix) put(ob.tx, mix);
    const f = ob.f || {},
      add = (k, v) => Math.abs(v) > 0.02 && this.spread(o, k + (v > 0 ? 'p' : 'm'), Math.abs(v));
    let s = (ob.seed || 7) >>> 0;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    for (const k of H.sl)
      add(
        k,
        k[0] === 'x'
          ? rnd() * (k === 'x7' ? 0.45 : 0.8)
          : clamp((f[k] || 0) + (EVEN[k] || 0), -1, 1) * (k === 'jw' ? 0.55 : k === 'ch' ? 0.7 : 0.9)
      );
    for (const k of H.as) add(k, rnd() * (k === 'a1' ? 0.3 : 0.55));
    // у основы веки прикрыты сильнее, чем у бодрого человека
    this.spread(o, 'u.wide', (ob.fem ? 0.25 : 1.15) + rnd() * 0.12);
    // спокойный рот: уголки не опущены
    if (!ob.fem) this.spread(o, 'u.pull', 0.14 + rnd() * 0.05);
    if (md) for (const k in md) this.spread(o, 'u.' + k, md[k]);
    // свод черепа шире и ниже: у основы он сужается кверху
    const Y = H.org[1];
    for (let i = 0; i < o.length; i += 3) {
      const t = (o[i + 1] + Y - 169) / 11;
      if (t <= 0) continue;
      const a = ss(0, 0.45, t),
        b = ss(0.45, 1, t);
      o[i] *= 1 + 0.045 * a + 0.05 * b;
      o[i + 2] *= 1 + 0.02 * b;
      if (t > 0.45) o[i + 1] -= (t - 0.45) * 11 * 0.1;
    }
    return o;
  }
  normals(p) {
    const { A } = this,
      g = A.g,
      ix = A.ix,
      N = new Float32Array(this.H.nw * 3),
      o = new Float32Array(p.length);
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3,
        b = ix[t + 1] * 3,
        c = ix[t + 2] * 3,
        x1 = p[b] - p[a],
        y1 = p[b + 1] - p[a + 1],
        z1 = p[b + 2] - p[a + 2],
        x2 = p[c] - p[a],
        y2 = p[c + 1] - p[a + 1],
        z2 = p[c + 2] - p[a + 2],
        x = y1 * z2 - z1 * y2,
        y = z1 * x2 - x1 * z2,
        z = x1 * y2 - y1 * x2;
      for (const v of [ix[t], ix[t + 1], ix[t + 2]]) {
        const q = g[v] * 3;
        N[q] += x;
        N[q + 1] += y;
        N[q + 2] += z;
      }
    }
    for (let i = 0; i < g.length; i++) {
      const q = g[i] * 3,
        l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1;
      o[i * 3] = N[q] / l;
      o[i * 3 + 1] = N[q + 1] / l;
      o[i * 3 + 2] = N[q + 2] / l;
    }
    return o;
  }
  // из стоящего человека в кость головы
  bone(p, dir, org) {
    const m = this.H.hb,
      [X, Y, Z] = dir ? [0, 0, 0] : org || this.H.org,
      k = dir ? 0 : 1,
      o = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] + X,
        y = p[i + 1] + Y,
        z = p[i + 2] + Z;
      o[i] = m[0] * x + m[1] * y + m[2] * z + m[3] * k;
      o[i + 1] = m[4] * x + m[5] * y + m[6] * z + m[7] * k;
      o[i + 2] = m[8] * x + m[9] * y + m[10] * z + m[11] * k;
    }
    return o;
  }
}
// ---------- выражения: из них складываются портреты, сцены и радость после гола ----------
export const MOOD = {
  calm: { bdown: 0.05 },
  half: { pull: 0.22, slit: 0.1, comp: 0.05 },
  joy: { pull: 0.95, elev: 0.9, open: 0.24, parl: 0.45, slit: 0.5, bout: 0.25, nel: 0.4 },
  rage: {
    bdown: 1,
    slit: 0.35,
    ncomp: 0.8,
    elev: 0.5,
    open: 0.26,
    parl: 0.7,
    depr: 0.35,
    ndil: 0.8,
    plat: 0.4,
  },
  tired: { close: 0.34, bin: 0.35, part: 0.35, dep: 0.2 },
  sad: { bin: 0.85, dep: 0.65, comp: 0.25, close: 0.14, elev: 0.2 },
};
// движения губ и век для сцен: имена прежние
export const MORPH = {
  aa: { open: 0.55 },
  E: { parl: 0.6, open: 0.14, retr: 0.3 },
  O: { open: 0.36, purs: 0.55 },
  U: { purs: 0.75, prot: 0.35 },
  P: { comp: 0.75 },
  F: { elev: 0.35, part: 0.2 },
  S: { parl: 0.55, retr: 0.2 },
  blink: { close: 1.08, wide: -0.95 },
  smile: { pull: 0.85, slit: 0.3, parl: 0.12, nel: 0.15 },
  sad: { dep: 0.6, bin: 0.5 },
  brow: { bdown: 0.9 },
  up: { bup: 0.7 },
  // сильные чувства: сцена задаёт mood, глаза и рот доделывает gaze в oblik.entry.js
  joy: { elev: 0.75, open: 0.24, parl: 0.35, slit: 0.25, bout: 0.2, nel: 0.25 },
  rage: { ncomp: 0.7, slit: 0.25, elev: 0.3, parl: 0.45, comp: 0.2, ndil: 0.7 },
  tired: { close: 0.34, bin: 0.3, part: 0.3 },
};

// ---------- кожа ----------
const HEAD_FS = `
uniform sampler2D tM,tZ,tP,tB,tG,tV;uniform vec3 uTone,uHair,uBrow,uIris,uRed,uLip;uniform vec4 uL[${LN}];uniform vec4 uBr,uFade,uEy;uniform float uHa,uBa,uMu,uFk,uBs,uSeed,uSw,uBt,uJn;
varying vec3 vC;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec4 ln(float th){float x=clamp(th/3.14159265*${LN - 1}.,0.,${LN - 1}.);int i=int(min(x,${LN - 2}.));return mix(uL[i],uL[i+1],x-float(i));}
vec3 toL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
float gAO=1.,gTh=.12,gR=.6,gEye=0.,gHair=0.,gLid=1.;vec2 gE=vec2(0.);vec3 gNc;float gCat=0.;
`;
// цвет в точке. Та же формула в JS: Paint.low
const COLOR = `
vec3 zz=texture2D(tZ,vMapUv).rgb,mm=texture2D(tM,vMapUv).rgb;gTh=mm.r;gR=mm.g;gAO=mm.b;
float th=vC.x,ph=vC.y;vec3 base=texture2D(map,vMapUv).rgb/${GREY};vec3 col;
if(vC.z<.5){
 vec4 L=ln(th);float nz=vn(vec2(th*sign(vMapUv.x-.5)*9.+uSeed,ph*9.)),nf=vn(vMapUv*vec2(420.,420.));
 base=mix(pow(base,vec3(1.32)),mix(base,vec3(dot(base,vec3(.3333))),.38),zz.r);
 // живая кожа пятнистая: крупные, средние и мелкие пятна, красное и жёлтое порознь
 vec2 sp=vMapUv+uSeed*.017;float s1=vn(sp*34.)-.5,s2=vn(sp*88.+7.)-.5,s3=vn(sp*230.+3.)-.5;
 base*=1.+(s1*.10+s2*.09+s3*.09*clamp(1.6-fwidth(vMapUv.y)*230.,0.,1.))*vec3(.55,1.,1.25)+(vn(sp*47.+19.)-.5)*vec3(.05,-.02,-.06);
 col=uTone*base;
 float red=zz.g*(.08+.42*uBs)+(vn(vMapUv*22.+uSeed)-.5)*.16;col*=mix(vec3(1.),uRed,clamp(red,0.,1.));
 col*=mix(vec3(1.),uLip,zz.r);
 if(uFk>.01){float m=smoothstep(.95,.35,th)*smoothstep(-.8,-.45,ph)*smoothstep(.3,-.12,ph);for(int j=0;j<2;j++){vec2 q=vMapUv*(j==0?vec2(250.,200.):vec2(390.,330.))+uSeed+float(j)*7.3,c=floor(q);float r=h1(c),c2=vn(q*.13);float d=length((fract(q)-.5-(vec2(fract(r*7.),fract(r*13.))-.5)*.85)*vec2(1.,.8+.5*fract(r*3.)));col*=1.-smoothstep(.34,.04,d)*step(1.-uFk*(.25+.6*c2),fract(r*29.))*m*(.10+.22*fract(r*41.));}}
 {vec2 q=vMapUv*vec2(26.,24.)+uSeed*3.1,c=floor(q);float r=h1(c);float d=length(fract(q)-.5-(vec2(fract(r*7.),fract(r*13.))-.5)*.7);col*=1.-smoothstep(.075,.04,d*(1.+fract(r*31.)))*step(.98,fract(r*19.))*.4*step(ph,L.x-.05);}
 // глазница: тень над веком и у переносицы, тонкая линия ресниц держит глаз собранным издалека
 {vec2 es=vec2((th-.30)/.21,(ph+.22)/.105);float ed=length(es*vec2(1.,es.y>0.?.8:1.15)),so=smoothstep(1.9,.75,ed)*(es.y>0.?.52:.30)+smoothstep(.95,.62,length(es*vec2(.92,1.45)))*.34;
 col*=mix(vec3(1.),vec3(.66,.52,.47),clamp(so,0.,.8)*(1.-.35*zz.r));}
 // брови
 vec2 b=vec2((th-uBr.x)/uBr.y,.5-(ph-uBr.z-(th-.36)*uEy.w)/uBr.w);
 // у мужчин бровь почти прямая: дугу листа распрямляем
 b.y-=uEy.z*(1.-1.6*(b.x-.56)*(b.x-.56)/.31);
 if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){float a=smoothstep(.06,.60,texture2D(tB,vec2(b.x,(uBt+clamp(b.y,.02,.98))/6.)).r);a*=mix(.25,1.,smoothstep(.0,.26,b.x+(vn(vec2(b.y*13.,uSeed))-.5)*.2))*smoothstep(0.,.05,b.x);col=mix(col,uBrow*(.8+.5*nf),clamp(a*uFade.w,0.,.94));}
 // тень корней волос и щетина
 float sv=texture2D(tV,vMapUv).r,ea=smoothstep(.35,.27,vC.z);
 float dh=(ph-L.x)*${RAD.toFixed(1)}+(nz-.5)*.45+(sv-.5)*.8,ha=smoothstep(-.12,.85,dh)*uHa*ea*mix(1.,mix(uFade.x,1.,smoothstep(uFade.y,uFade.z,ph)),smoothstep(.55,.85,th));
 float dt=(L.y-ph)*${RAD.toFixed(1)}+(nz-.5)*.3+(sv-.5)*.35,dl=(ph-L.z)*${RAD.toFixed(1)}+(nz-.5)*.5,ba=smoothstep(mix(-.35,-.12,smoothstep(.55,.75,uBa)),mix(1.5,.42,smoothstep(.55,.75,uBa)),dt)*smoothstep(-.2,1.1,dl);
 float mq=1.6*pow(th,2.4),me=smoothstep(.21,.30,th)*uJn;
 ba=max(ba,uMu*mix(.6,1.,smoothstep(.3,.6,uBa))*smoothstep(.37,.31,th)*smoothstep(-.592-mq,-.616-mq,ph)*smoothstep(-.715-me,-.695-me,ph)*(.6+.4*smoothstep(0.,.025,th)))*(1.-smoothstep(.1,.6,zz.r))*uBa*ea*mix(1.,mix(uFade.x,1.,smoothstep(uFade.y,uFade.z,ph)),smoothstep(-.62,-.34,ph)*smoothstep(.72,.9,th));
 gHair=max(ha,ba);
 // волоски: рисунок роста режется порогом, при редких волосах остаётся ровная тень
 float ch=ha*mix(1.,.62+.38*smoothstep(.96-ha*1.15,1.2-ha*1.15,sv),smoothstep(.55,.85,ha)),sb=mix(mix(.5,vn(vMapUv*vec2(980.,900.)),clamp(1.5-fwidth(vMapUv.y)*900.,0.,1.)),sv,smoothstep(.6,.75,uBa)),cb=ba*mix(1.,.55+.55*smoothstep(1.-ba*1.05,1.35-ba*1.05,sb),smoothstep(.0,.25,ba)*mix(.62,1.,smoothstep(.62,.8,uBa)));
 col=mix(col,uHair*(.76+.4*sv),clamp(ch*1.04,0.,.97));col=mix(col,uBrow*(.78+.36*sv),clamp(cb,0.,.95));
 // лоб, нос и подбородок жирнее щёк
 gR=mix(gR,.78,gHair*.8)*(1.-.16*zz.b*(1.-gHair));
}else if(vC.z<1.5){
 // глаз: белок, радужка, зрачок, тень века
 gEye=1.;gE=(vMapUv-vec2(.64,.86))/.28+uEy.xy;vec2 e=gE;float d=length(e),a=atan(e.y,e.x);
 col=mix(vec3(.75,.715,.685),vec3(.64,.47,.42),smoothstep(.20,.46,length(e*vec2(1.,1.15))));
 float v=vn(vec2(a*7.,d*9.+uSeed));col=mix(col,vec3(.74,.36,.32),smoothstep(.62,.9,v)*smoothstep(.24,.44,d)*.45);
 vec3 g=texture2D(tG,e/.41+.5).rgb;float i=smoothstep(.206,.190,d);
 vec3 ir=uIris*(.36+1.25*g.r);ir=mix(ir,uIris*vec3(1.25,1.02,.72),smoothstep(.115,.075,d)*.3);col=mix(col,ir,i);col=mix(col,vec3(.012,.01,.01),smoothstep(.078,.068,d));
 col=mix(col,uIris*.12,smoothstep(.030,.0,abs(d-.196))*.75);
 gLid=gAO;gAO=smoothstep(.0,.62,gAO);col*=mix(.42,1.,gAO)*mix(.55,1.,smoothstep(-.34,-.12,(vMapUv.y-.86)/.28));
}else{col=base*${GREY};if(vC.z>2.5){gAO=min(1.,gAO+.5);col*=vec3(1.18,1.14,1.08);}}
col=toL(clamp(col,0.,1.));diffuseColor.rgb=col;`;
export function skinMat(o) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.62 });
  m.name = 'head';
  const U = (m.userData.U = {
    tM: { value: null },
    tZ: { value: null },
    tP: { value: null },
    tB: { value: null },
    tG: { value: null },
    tV: { value: null },
    uTone: { value: new T.Vector3() },
    uHair: { value: new T.Vector3() },
    uBrow: { value: new T.Vector3() },
    uIris: { value: new T.Vector3() },
    uRed: { value: new T.Vector3() },
    uLip: { value: new T.Vector3() },
    uL: { value: Array.from({ length: LN }, () => new T.Vector4()) },
    uBr: { value: new T.Vector4() },
    uFade: { value: new T.Vector4() },
    uEy: { value: new T.Vector4() },
    uHa: { value: 0 },
    uBa: { value: 0 },
    uMu: { value: 0 },
    uJn: { value: 0.13 },
    uFk: { value: 0 },
    uBs: { value: 0 },
    uSeed: { value: 0 },
    uSw: { value: 0 },
    uBt: { value: 0 },
  });
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aC;varying vec3 vC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;');
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\n' + HEAD_FS)
      .replace('#include <map_fragment>', COLOR)
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=gR;
if(uSw>0.&&gEye<.5){vec2 gq=vMapUv*260.,gi=floor(gq);float hh=h1(gi);float dr=smoothstep(.36,.1,length(fract(gq)-.5-(vec2(fract(hh*7.),fract(hh*13.))-.5)*.5))*step(.72,hh);roughnessFactor=mix(roughnessFactor,mix(.34,.12,dr),uSw*(.35+.5*texture2D(tZ,vMapUv).b+.3));}`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 gN=normal;
#ifdef USE_NORMALMAP_TANGENTSPACE
if(gEye<.5){vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.xy*=normalScale;
#ifdef PORES
vec2 pn=texture2D(tP,vMapUv*vec2(13.,11.)).xy*2.-1.;mapN.xy+=pn*PORES*(1.-gHair*.6)*step(vC.z,.5);
#endif
normal=normalize(tbn*mapN);}
#endif`
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
vec3 gNs;
void RE_Direct_Skin(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial M,inout ReflectedLight R){
 float nl=dot(N,L.direction),ng=dot(gNs,L.direction);
 vec3 LC=mix(L.color,vec3(dot(L.color,vec3(.3333))),.45);
 if(gEye>.5){float k=saturate(nl*.8+.2);R.directDiffuse+=k*L.color*BRDF_Lambert(M.diffuseContribution);
  R.directSpecular+=saturate(nl)*L.color*min(BRDF_GGX(L.direction,V,N,M),vec3(9.))*.4;
  gCat+=smoothstep(.9925,.9975,dot(gNc,normalize(L.direction+V)))*dot(L.color,vec3(.30));return;}
 vec3 n3=vec3(mix(nl,ng,.72),mix(nl,ng,.38),mix(nl,ng,.22));
 vec3 w=vec3(.16,.065,.035)+gTh*vec3(.20,.05,.03);vec3 k=saturate((n3+w)/(1.+w));k*=k*.35+.65;
 float bk=saturate(-ng*.7+.25)*gTh*gTh;k+=vec3(.34,.07,.035)*bk;
 R.directDiffuse+=k*LC*BRDF_Lambert(M.diffuseContribution);
 PhysicalMaterial B=M;B.roughness=min(1.,M.roughness*1.55);
 R.directSpecular+=saturate(nl)*L.color*(min(BRDF_GGX(L.direction,V,N,M),vec3(1.2))*.56+BRDF_GGX(L.direction,V,N,B)*.42)*mix(1.,.45,gHair);}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
gNs=gN;gNc=normal;
{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ex=dFdx(gE),ey=dFdy(gE);float dd=ex.x*ey.y-ex.y*ey.x;
if(gEye>.5&&abs(dd)>1e-12){vec3 A=(px*ey.y-py*ex.y)/dd,B=(py*ex.x-px*ey.x)/dd;float q=smoothstep(.34,.16,length(gE))*1.7;gNc=normalize(normal+(normalize(A)*gE.x+normalize(B)*gE.y)*q);}}`
      )
      .replace(
        '#include <aomap_fragment>',
        `reflectedLight.indirectDiffuse*=mix(vec3(gAO),vec3(1.),vec3(.22,.08,.05));reflectedLight.indirectSpecular*=gAO*gAO*(gEye>.5?1.:mix(1.,.4,gHair));reflectedLight.directDiffuse*=mix(vec3(.46,.38,.35),vec3(1.),smoothstep(.05,.78,gAO));reflectedLight.directSpecular*=smoothstep(.05,.55,gAO);
if(gEye>.5){reflectedLight.directSpecular+=vec3(min(gCat,1.1)*smoothstep(.10,.34,gLid)+.22*smoothstep(.10,.20,gLid)*smoothstep(.40,.24,gLid)*smoothstep(.05,.2,gE.y));}`
      );
  };
  if (o && o.pores) m.defines = { ...m.defines, PORES: '.55' };
  m.customProgramCacheKey = () => 'kozha' + (o && o.pores ? 1 : 0);
  return m;
}
// всё, что в материале зависит от человека. st: причёска для кожи { a, fd, f0, f1, L }
export function skinSet(m, ob, st, gz) {
  const U = m.userData.U,
    sk = ob.sk,
    dark = clamp((sk - 5) / 3, 0, 1),
    v = (u, a) => u.value.set(a[0], a[1], a[2]);
  v(U.uTone, hx(SKIN[sk]));
  const hc = hx(HAIR[ob.hc]),
    bc = hx(HAIR[ob.bc ?? ob.hc]),
    wc = hx(HAIR[ob.wc ?? ob.hc]);
  v(
    U.uHair,
    hc.map(x => x * (0.72 - 0.3 * dark))
  );
  // борода и брови одного тона: борода чуть светлее у светлых
  v(
    U.uBrow,
    (ob.bd ? bc.map((x, i) => (x + wc[i]) / 2) : wc).map(x => x * 0.85)
  );
  v(U.uIris, hx(EYE[ob.ec ?? 0]));
  v(U.uRed, dark > 0.5 ? [0.94, 0.72, 0.66] : [1.02, 0.8, 0.75]);
  v(U.uLip, dark > 0.5 ? [0.86, 0.68, 0.68] : [0.9, 0.82, 0.82]);
  const B = st.B,
    H = st.L;
  for (let i = 0; i < LN; i++) U.uL.value[i].set(H ? H[i] : 3, B ? B.top[i] : -3, B ? B.low[i] : 3, 0);
  U.uHa.value = H ? st.a : 0;
  U.uBa.value = B ? st.ba : 0;
  U.uMu.value = B ? B.mu : 0;
  U.uJn.value = B ? B.jn : 0.13;
  const br = ob.f?.br || 0;
  U.uBt.value = (ob.seed || 0) % 6;
  // место бровей: начало и длина по θ, высота и толщина по φ; w непрозрачность
  U.uBr.value.set(0.085, 0.6, ob.fem ? -0.07 : -0.066, (ob.fem ? 0.155 : 0.22) * (1 + br * 0.16));
  U.uFade.value.set(st.fd ?? 1, st.f0 ?? 0, st.f1 ?? 0.1, (ob.fem ? 0.68 : 0.8) + br * 0.2);
  U.uFk.value = ob.fk || 0;
  U.uBs.value = (ob.bs ?? 0.4) * (1 - dark * 0.5);
  U.uSeed.value = ((ob.seed || 1) % 977) / 7;
  U.uEy.value.set(
    gz ? gz[0] : 0,
    gz ? gz[1] : 0,
    ob.fem ? 0 : 0.11,
    ((((ob.seed || 0) >> 3) % 9) - 4) * 0.012 - (ob.fem ? 0 : 0.07)
  );
}
